import { describe, expect, it } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';
import { bootstrapCircle, resetCircle } from '../lib/bootstrap';
import { buildSeedData } from '../seed/seedData';

function createInMemoryFirestore() {
  const store = new Map<string, Record<string, unknown>>();
  let lock: Promise<void> = Promise.resolve();

  const makeDocRef = (path: string) => ({
    id: path.split('/').pop()!,
    path,
    collection: (sub: string) => makeCollectionRef(`${path}/${sub}`),
  });

  const makeCollectionRef = (colPath: string) => ({
    doc: (id: string) => makeDocRef(`${colPath}/${id}`),
    get: async () => {
      const prefix = `${colPath}/`;
      const docs = Array.from(store.entries())
        .filter(([k]) => k.startsWith(prefix) && !k.slice(prefix.length).includes('/'))
        .map(([k, v]) => ({ id: k.slice(prefix.length), data: () => v }));
      return { docs };
    },
  });

  const db = {
    collection: (name: string) => makeCollectionRef(name),
    batch: () => {
      const ops: Array<() => void> = [];
      return {
        delete: (ref: { path: string }) => ops.push(() => store.delete(ref.path)),
        commit: async () => {
          for (const op of ops) op();
        },
      };
    },
    recursiveDelete: async (ref: { path: string }) => {
      const prefix = `${ref.path}/`;
      for (const k of Array.from(store.keys())) {
        if (k === ref.path || k.startsWith(prefix)) {
          store.delete(k);
        }
      }
    },
    runTransaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      const run = async () => {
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
          set: (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
            pending.push(() => {
              const prev = opts?.merge ? store.get(ref.path) ?? {} : {};
              store.set(ref.path, { ...prev, ...data });
            });
          },
        };
        const result = await fn(tx);
        for (const op of pending) op();
        return result;
      };
      const prevLock = lock;
      let release!: () => void;
      lock = new Promise<void>((r) => {
        release = r;
      });
      await prevLock;
      try {
        return await run();
      } finally {
        release();
      }
    },
  };

  return { db: db as unknown as Firestore, store };
}

describe('seed/seedData & lib/bootstrap', () => {
  it('builds 3 patients, 2 alerts, 3 devices, and 3 deviceIndex entries with relative timestamps', () => {
    const now = new Date('2026-12-12T10:00:00Z');
    const seed = buildSeedData('circle-u1', now);
    expect(seed.patients).toHaveLength(3);
    expect(seed.alerts).toHaveLength(2);
    expect(seed.devices).toHaveLength(3);
    expect(Object.keys(seed.deviceIndex)).toHaveLength(3);
    expect(seed.patients.every((p) => p.circleId === 'circle-u1' && p.safeZones.length >= 1)).toBe(true);
  });

  it('bootstraps idempotently across 5 parallel calls', async () => {
    const { db, store } = createInMemoryFirestore();
    const results = await Promise.all([
      bootstrapCircle('u1', db),
      bootstrapCircle('u1', db),
      bootstrapCircle('u1', db),
      bootstrapCircle('u1', db),
      bootstrapCircle('u1', db),
    ]);

    expect(results.filter((r) => r.created)).toHaveLength(1);
    expect(results.filter((r) => !r.created)).toHaveLength(4);
    expect(results.every((r) => r.circleId === 'circle-u1')).toBe(true);

    const keys = Array.from(store.keys());
    expect(keys.filter((k) => k.startsWith('circles/circle-u1/patients/'))).toHaveLength(3);
    expect(keys.filter((k) => k.startsWith('circles/circle-u1/alerts/'))).toHaveLength(2);
    expect(keys.filter((k) => k.startsWith('circles/circle-u1/devices/'))).toHaveLength(3);
    expect(keys.filter((k) => k.startsWith('deviceIndex/'))).toHaveLength(3);
    expect(store.get('users/u1')).toMatchObject({
      defaultCircleId: 'circle-u1',
      isSeeded: true,
      seedVersion: 1,
    });
  });

  it('resetCircle restores exact seed twice in a row without touching other users', async () => {
    const { db, store } = createInMemoryFirestore();
    await bootstrapCircle('u1', db);
    await bootstrapCircle('u2', db);

    // Mutate u1 patient
    store.set('circles/circle-u1/patients/p1', { id: 'p1', notes: 'edited' });

    await resetCircle('u1', db);
    await resetCircle('u1', db);

    expect((store.get('circles/circle-u1/patients/p1') as { notes: string }).notes).toBe(
      'Tendency to wander in late afternoons.'
    );
    expect(store.has('circles/circle-u2')).toBe(true);
  });
});
