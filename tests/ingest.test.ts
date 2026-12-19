import { describe, expect, it, vi } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';
import type { VercelRequest } from '@vercel/node';
import { deriveDeviceKey } from '../lib/deviceAuth';
import { parseJsonBody } from '../lib/http';
import { ingestBodySchema, processIngest } from '../lib/ingest';
import { buildSeedData } from '../seed/seedData';

const SECRET = 'test-device-secret';
const CIRCLE_ID = 'circle-u1';

function createIngestStore() {
  const store = new Map<string, Record<string, unknown>>();
  const seed = buildSeedData(CIRCLE_ID, new Date('2026-12-13T09:00:00Z'));

  for (const p of seed.patients) {
    store.set(`circles/${CIRCLE_ID}/patients/${p.id}`, p as unknown as Record<string, unknown>);
  }
  for (const d of seed.devices) {
    store.set(
      `circles/${CIRCLE_ID}/devices/${d.deviceId}`,
      { ...d, lastSeenAt: new Date('2026-12-13T09:00:00Z') } as unknown as Record<string, unknown>
    );
  }
  for (const [id, idx] of Object.entries(seed.deviceIndex)) {
    store.set(`deviceIndex/${id}`, idx as unknown as Record<string, unknown>);
  }

  const makeDocRef = (path: string) => ({
    id: path.split('/').pop()!,
    path,
    get: async () => {
      const val = store.get(path);
      return { exists: val !== undefined, data: () => val };
    },
    collection: (sub: string) => makeCollectionRef(`${path}/${sub}`),
  });

  const makeCollectionRef = (colPath: string) => ({
    doc: (id: string) => makeDocRef(`${colPath}/${id}`),
  });

  const db = {
    collection: (name: string) => makeCollectionRef(name),
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const pending: Array<() => void> = [];
      const tx = {
        get: async (ref: { path: string }) => {
          const val = store.get(ref.path);
          return { exists: val !== undefined, data: () => val };
        },
        create: (ref: { path: string }, data: Record<string, unknown>) => {
          if (store.has(ref.path)) throw new Error('ALREADY_EXISTS');
          pending.push(() => store.set(ref.path, data));
        },
        set: (ref: { path: string }, data: Record<string, unknown>) => {
          pending.push(() => store.set(ref.path, data));
        },
        update: (ref: { path: string }, data: Record<string, unknown>) => {
          pending.push(() => {
            const prev = store.get(ref.path) ?? {};
            store.set(ref.path, { ...prev, ...data });
          });
        },
      };
      const result = await fn(tx);
      for (const op of pending) op();
      return result;
    },
  };

  return { db: db as unknown as Firestore, store };
}

describe('/api/ingest logic', () => {
  it('rejects missing or bad device key with 401', async () => {
    const { db } = createIngestStore();
    await expect(
      processIngest(undefined, undefined, { batteryLevel: 50 }, { db, deviceKeySecret: SECRET })
    ).rejects.toMatchObject({ status: 401, code: 'unauthorized' });

    await expect(
      processIngest('GH-X1-8839', 'wrong-key', { batteryLevel: 50 }, { db, deviceKeySecret: SECRET })
    ).rejects.toMatchObject({ status: 401, code: 'unauthorized' });
  });

  it('rejects unknown device with 404 and revoked device with 403', async () => {
    const { db, store } = createIngestStore();
    const key = deriveDeviceKey('UNKNOWN-1', 1, SECRET);

    await expect(
      processIngest('UNKNOWN-1', key, { batteryLevel: 50 }, { db, deviceKeySecret: SECRET })
    ).rejects.toMatchObject({ status: 404, code: 'not_found' });

    const dev = store.get(`circles/${CIRCLE_ID}/devices/GH-X1-8839`)!;
    store.set(`circles/${CIRCLE_ID}/devices/GH-X1-8839`, { ...dev, revoked: true });
    const validKey = deriveDeviceKey('GH-X1-8839', 1, SECRET);

    await expect(
      processIngest('GH-X1-8839', validKey, { batteryLevel: 50 }, { db, deviceKeySecret: SECRET })
    ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
  });

  it('rejects malformed, unknown-field, and oversized bodies with 400', () => {
    expect(() =>
      parseJsonBody(
        { body: {}, headers: {} } as Pick<VercelRequest, 'body' | 'headers'>,
        ingestBodySchema,
        4096
      )
    ).toThrow();

    expect(() =>
      parseJsonBody(
        { body: { batteryLevel: 50, extraField: true }, headers: {} } as Pick<
          VercelRequest,
          'body' | 'headers'
        >,
        ingestBodySchema,
        4096
      )
    ).toThrow();

    expect(() =>
      parseJsonBody(
        {
          body: { batteryLevel: 50, ts: 'x'.repeat(5000) },
          headers: {},
        } as Pick<VercelRequest, 'body' | 'headers'>,
        ingestBodySchema,
        4096
      )
    ).toThrow();
  });

  it('processes valid reading, updates patient + readings, calls notifyCircle once per created alert, and dedupes retries', async () => {
    const { db, store } = createIngestStore();
    const key = deriveDeviceKey('GH-X1-8839', 1, SECRET);
    const notifyFn = vi.fn(async () => {});
    const nowMs = Date.parse('2026-12-13T10:00:00Z');

    // Outside p1 safe zone -> creates 1 GEOFENCE alert
    const body = {
      ts: '2026-12-13T10:00:00Z',
      location: { lat: 34.065, lng: -118.2437 },
      vitals: { heartRate: 85, oxygenLevel: 97, stressLevel: 30 },
      batteryLevel: 64,
    };

    const res1 = await processIngest('GH-X1-8839', key, body, {
      db,
      deviceKeySecret: SECRET,
      nowMs,
      notifyFn,
    });

    expect(res1.status).toBe('DANGER');
    expect(res1.alertsCreated).toHaveLength(1);
    expect(res1.deduped).toBe(0);
    expect(notifyFn).toHaveBeenCalledTimes(1);

    // Patient snapshot & reading updated
    const patient = store.get(`circles/${CIRCLE_ID}/patients/p1`) as {
      status: string;
      geofenceState: string;
      vitals: { batteryLevel: number };
    };
    expect(patient.status).toBe('DANGER');
    expect(patient.geofenceState).toBe('OUTSIDE');
    expect(patient.vitals.batteryLevel).toBe(64);
    expect(store.has(`circles/${CIRCLE_ID}/patients/p1/readings/${nowMs}`)).toBe(true);

    // Re-send exact same reading after rate limit window -> 0 new alerts, notifyFn not called again
    const res2 = await processIngest('GH-X1-8839', key, body, {
      db,
      deviceKeySecret: SECRET,
      nowMs: nowMs + 1000,
      notifyFn,
    });
    expect(res2.alertsCreated).toHaveLength(0);
    expect(notifyFn).toHaveBeenCalledTimes(1);
  });
});
