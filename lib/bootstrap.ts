import type { Firestore } from 'firebase-admin/firestore';
import { getAdminDb } from './firebaseAdmin.js';
import { buildSeedData } from '../seed/seedData.js';

export interface BootstrapResult {
  circleId: string;
  created: boolean;
}

export async function bootstrapCircle(
  uid: string,
  db: Firestore = getAdminDb(),
  now: Date = new Date()
): Promise<BootstrapResult> {
  const circleId = `circle-${uid}`;
  const circleRef = db.collection('circles').doc(circleId);
  const userRef = db.collection('users').doc(uid);

  const created = await db.runTransaction(async (tx) => {
    const circleSnap = await tx.get(circleRef);
    if (circleSnap.exists) {
      return false;
    }

    const seed = buildSeedData(circleId, now);

    tx.create(circleRef, {
      ownerUid: uid,
      memberUids: [uid],
      name: 'My Care Circle',
      createdAt: now,
    });

    for (const patient of seed.patients) {
      tx.set(circleRef.collection('patients').doc(patient.id), patient);
    }

    for (const alert of seed.alerts) {
      tx.set(circleRef.collection('alerts').doc(alert.id), alert);
    }

    for (const device of seed.devices) {
      tx.set(circleRef.collection('devices').doc(device.deviceId), device);
    }

    for (const [deviceId, indexDoc] of Object.entries(seed.deviceIndex)) {
      tx.set(db.collection('deviceIndex').doc(deviceId), indexDoc);
    }

    tx.set(
      userRef,
      {
        defaultCircleId: circleId,
        isSeeded: true,
        seedVersion: 1,
      },
      { merge: true }
    );

    return true;
  });

  return { circleId, created };
}

export async function resetCircle(
  uid: string,
  db: Firestore = getAdminDb(),
  now: Date = new Date()
): Promise<{ circleId: string; reset: true }> {
  const circleId = `circle-${uid}`;
  const circleRef = db.collection('circles').doc(circleId);

  const devicesSnap = await circleRef.collection('devices').get();
  const deviceIds = devicesSnap.docs.map((d) => d.id);

  // Delete deviceIndex entries belonging to this circle's devices
  if (deviceIds.length > 0) {
    const batch = db.batch();
    for (const deviceId of deviceIds) {
      batch.delete(db.collection('deviceIndex').doc(deviceId));
    }
    await batch.commit();
  }

  // Recursively delete the caller's circle subtree (patients, readings, alerts, devices, circle doc)
  await db.recursiveDelete(circleRef);

  await bootstrapCircle(uid, db, now);
  return { circleId, reset: true };
}
