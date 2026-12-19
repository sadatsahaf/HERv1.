import { describe, expect, it } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';
import {
  analyzePatient,
  buildMinimalPayload,
  FALLBACK_INSIGHT,
  loadCirclePatient,
} from '../lib/analyze';
import { MonitoredIndividual, ThreatLevel } from '../types';

function makePatient(): MonitoredIndividual {
  return {
    id: 'p1',
    circleId: 'circle-u1',
    name: 'Grandma Jo',
    age: 78,
    condition: "Alzheimer's",
    photoUrl: 'https://example.com/private-photo.jpg',
    location: { lat: 34.0522, lng: -118.2437 },
    locationHistory: [],
    safeZones: [],
    vitals: {
      heartRate: 72,
      oxygenLevel: 96,
      stressLevel: 25,
      batteryLevel: 45,
      lastSync: new Date(),
    },
    status: ThreatLevel.SAFE,
    geofenceState: 'INSIDE',
    notes: 'A'.repeat(600),
    noteHistory: [],
    device: {
      deviceId: 'GH-X1-8839',
      modelName: 'Guardian Halo',
      firmwareVersion: 'v2.4.1',
      connectionStatus: 'CONNECTED',
      signalStrength: 'STRONG',
      lastPairDate: new Date(),
    },
  };
}

describe('lib/analyze', () => {
  it('sends only minimal fields and strips coordinates, photoUrl, ids, and truncates notes to 500 chars', () => {
    const payload = buildMinimalPayload(makePatient());
    expect(Object.keys(payload).sort()).toEqual([
      'age',
      'condition',
      'geofenceState',
      'name',
      'notes',
      'status',
      'vitals',
    ]);
    expect(payload.notes).toHaveLength(500);
    expect(JSON.stringify(payload)).not.toContain('34.0522');
    expect(JSON.stringify(payload)).not.toContain('private-photo');
    expect(JSON.stringify(payload)).not.toContain('GH-X1-8839');
  });

  it('returns source:"gemini" when Gemini returns valid schema JSON', async () => {
    const res = await analyzePatient(makePatient(), {
      apiKey: 'fake-key',
      model: 'gemini-2.5-flash',
      generateFn: async () =>
        JSON.stringify({
          summary: 'Stable vitals. Informational only.',
          threatAnalysis: 'Low immediate risk.',
          recommendations: ['Keep routine.', 'Check battery.', 'Log next check-in.'],
        }),
    });

    expect(res.source).toBe('gemini');
    expect(res.recommendations).toHaveLength(3);
  });

  it('returns labelled fallback on Gemini error, invalid JSON, or timeout', async () => {
    const errRes = await analyzePatient(makePatient(), {
      apiKey: 'fake-key',
      generateFn: async () => {
        throw new Error('Upstream 503');
      },
    });
    expect(errRes).toEqual(FALLBACK_INSIGHT);
    expect(errRes.source).toBe('fallback');

    const badJsonRes = await analyzePatient(makePatient(), {
      apiKey: 'fake-key',
      generateFn: async () => '{"summary":"only one field"}',
    });
    expect(badJsonRes).toEqual(FALLBACK_INSIGHT);

    const timeoutRes = await analyzePatient(makePatient(), {
      apiKey: 'fake-key',
      timeoutMs: 20,
      generateFn: () => new Promise(() => {}),
    });
    expect(timeoutRes).toEqual(FALLBACK_INSIGHT);
  });

  it('loadCirclePatient throws 404 when patient is missing', async () => {
    const fakeDb = {
      collection: () => ({
        doc: () => ({
          collection: () => ({
            doc: () => ({
              get: async () => ({ exists: false }),
            }),
          }),
        }),
      }),
    } as unknown as Firestore;

    await expect(loadCirclePatient('circle-u1', 'missing', fakeDb)).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
    });
  });
});
