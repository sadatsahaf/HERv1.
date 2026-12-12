import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'hercules-rules-test';
const MEMBER_UID = 'user-a';
const OTHER_UID = 'user-b';
const CIRCLE_ID = `circle-${MEMBER_UID}`;

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: '127.0.0.1',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users', MEMBER_UID), {
      id: MEMBER_UID,
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: 'https://example.com/a.png',
      plan: 'FREE',
      joinedDate: new Date(),
      defaultCircleId: CIRCLE_ID,
      isSeeded: true,
      seedVersion: 1,
    });
    await setDoc(doc(db, 'circles', CIRCLE_ID), {
      ownerUid: MEMBER_UID,
      memberUids: [MEMBER_UID],
      name: 'Alice Circle',
      createdAt: new Date(),
    });
    await setDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), {
      id: 'p1',
      circleId: CIRCLE_ID,
      name: 'Grandma Jo',
      status: 'SAFE',
      geofenceState: 'INSIDE',
      vitals: { heartRate: 72, oxygenLevel: 96, stressLevel: 25, batteryLevel: 80, lastSync: new Date() },
      location: { lat: 34.0522, lng: -118.2437 },
      safeZones: [],
      notes: 'Initial note',
      noteHistory: [],
    });
    await setDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1', 'readings', '1700000000000'), {
      ts: new Date(),
      batteryLevel: 80,
      receivedAt: new Date(),
    });
    await setDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1'), {
      id: 'a1',
      patientId: 'p1',
      type: 'VITALS',
      message: 'Test alert',
      timestamp: new Date(),
      severity: 'WARNING',
      read: false,
    });
    await setDoc(doc(db, 'circles', CIRCLE_ID, 'devices', 'GH-X1-8839'), {
      deviceId: 'GH-X1-8839',
      patientId: 'p1',
      batteryLevel: 80,
      revoked: false,
    });
    await setDoc(doc(db, 'deviceIndex', 'GH-X1-8839'), {
      circleId: CIRCLE_ID,
      patientId: 'p1',
    });
  });
});

describe('Firestore Security Rules', () => {
  it('denies unauthenticated access everywhere', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'users', MEMBER_UID)));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID)));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1', 'readings', '1700000000000')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'devices', 'GH-X1-8839')));
    await assertFails(getDoc(doc(db, 'deviceIndex', 'GH-X1-8839')));
    await assertFails(setDoc(doc(db, 'users', 'anon'), { id: 'anon' }));
  });

  it('denies non-members from reading or writing any circle data', async () => {
    const db = testEnv.authenticatedContext(OTHER_UID).firestore();
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID)));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1', 'readings', '1700000000000')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1')));
    await assertFails(getDoc(doc(db, 'circles', CIRCLE_ID, 'devices', 'GH-X1-8839')));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), { notes: 'hacked' }));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1'), { read: true }));
  });

  it('allows members to read circle, patients, readings, alerts, devices', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore();
    await assertSucceeds(getDoc(doc(db, 'circles', CIRCLE_ID)));
    await assertSucceeds(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1')));
    await assertSucceeds(getDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1', 'readings', '1700000000000')));
    await assertSucceeds(getDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1')));
    await assertSucceeds(getDoc(doc(db, 'circles', CIRCLE_ID, 'devices', 'GH-X1-8839')));
  });

  it('allows members to update only safeZones, notes, noteHistory on patients and read on alerts', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore();
    await assertSucceeds(
      updateDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), {
        safeZones: [{ id: 'z1', type: 'CIRCLE', points: [{ lat: 34.05, lng: -118.24 }], radius: 300 }],
        notes: 'Updated note',
        noteHistory: [{ id: 'n1', content: 'Updated', author: 'Alice', timestamp: new Date() }],
      })
    );
    await assertSucceeds(updateDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1'), { read: true }));
  });

  it('denies members from writing telemetry, status, alerts, readings, devices, or circles', async () => {
    const db = testEnv.authenticatedContext(MEMBER_UID).firestore();
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), { status: 'DANGER' }));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), { 'vitals.heartRate': 180 }));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1'), { location: { lat: 0, lng: 0 } }));
    await assertFails(setDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p-new'), { id: 'p-new' }));
    await assertFails(deleteDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1')));
    await assertFails(setDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a-new'), { id: 'a-new', read: false }));
    await assertFails(deleteDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1')));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'alerts', 'a1'), { message: 'forged' }));
    await assertFails(setDoc(doc(db, 'circles', CIRCLE_ID, 'patients', 'p1', 'readings', '1700000000001'), { ts: new Date() }));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID, 'devices', 'GH-X1-8839'), { revoked: true }));
    await assertFails(updateDoc(doc(db, 'circles', CIRCLE_ID), { name: 'Renamed' }));
  });

  it('denies deviceIndex reads and writes for everyone', async () => {
    const memberDb = testEnv.authenticatedContext(MEMBER_UID).firestore();
    await assertFails(getDoc(doc(memberDb, 'deviceIndex', 'GH-X1-8839')));
    await assertFails(setDoc(doc(memberDb, 'deviceIndex', 'GH-X1-8839'), { circleId: CIRCLE_ID, patientId: 'p1' }));
  });

  it('enforces user profile and pushToken ownership and field restrictions', async () => {
    const dbA = testEnv.authenticatedContext(MEMBER_UID).firestore();
    const dbB = testEnv.authenticatedContext(OTHER_UID).firestore();

    await assertSucceeds(getDoc(doc(dbA, 'users', MEMBER_UID)));
    await assertFails(getDoc(doc(dbB, 'users', MEMBER_UID)));

    // User A can edit name/avatarUrl/settings
    await assertSucceeds(
      updateDoc(doc(dbA, 'users', MEMBER_UID), {
        name: 'Alice Updated',
        settings: { notifications: false, emailReports: true, locationHistory: true, darkMode: true, units: 'metric' },
      })
    );
    // User A cannot edit server-only fields
    await assertFails(updateDoc(doc(dbA, 'users', MEMBER_UID), { defaultCircleId: 'circle-other' }));
    await assertFails(updateDoc(doc(dbA, 'users', MEMBER_UID), { isSeeded: false }));

    // User B creating own profile cannot set server-only fields
    await assertFails(
      setDoc(doc(dbB, 'users', OTHER_UID), {
        id: OTHER_UID,
        name: 'Bob',
        email: 'bob@example.com',
        avatarUrl: 'https://example.com/b.png',
        plan: 'FREE',
        joinedDate: new Date(),
        defaultCircleId: CIRCLE_ID,
      })
    );
    await assertSucceeds(
      setDoc(doc(dbB, 'users', OTHER_UID), {
        id: OTHER_UID,
        name: 'Bob',
        email: 'bob@example.com',
        avatarUrl: 'https://example.com/b.png',
        plan: 'FREE',
        joinedDate: new Date(),
      })
    );

    // Push tokens: owner only
    await assertSucceeds(setDoc(doc(dbA, 'users', MEMBER_UID, 'pushTokens', 'tok1'), { token: 'tok1' }));
    await assertFails(getDoc(doc(dbB, 'users', MEMBER_UID, 'pushTokens', 'tok1')));
  });
});
