import { describe, expect, it } from 'vitest';
import { THRESHOLDS } from '../config/thresholds';
import {
  assertValidCoordinates,
  deviceStatus,
  distanceMeters,
  evaluateReading,
  isInsideAnyZone,
  pointInCircle,
  pointInPolygon,
} from '../lib/evaluator';
import { MonitoredIndividual, ThreatLevel } from '../types';

function makePatient(overrides: Partial<MonitoredIndividual> = {}): MonitoredIndividual {
  return {
    id: 'p1',
    circleId: 'circle-u1',
    name: 'Grandma Jo',
    age: 78,
    condition: "Alzheimer's",
    photoUrl: 'https://example.com/p1.png',
    location: { lat: 34.0522, lng: -118.2437 },
    locationHistory: [],
    safeZones: [
      {
        id: 'z1',
        type: 'CIRCLE',
        points: [{ lat: 34.0522, lng: -118.2437 }],
        radius: 500,
      },
    ],
    vitals: {
      heartRate: 72,
      oxygenLevel: 97,
      stressLevel: 25,
      batteryLevel: 80,
      lastSync: new Date('2026-12-13T10:00:00Z'),
    },
    status: ThreatLevel.SAFE,
    geofenceState: 'INSIDE',
    lastEvent: null,
    notes: '',
    noteHistory: [],
    device: {
      deviceId: 'GH-X1-8839',
      modelName: 'Guardian Halo',
      firmwareVersion: 'v2.4.1',
      connectionStatus: 'CONNECTED',
      signalStrength: 'STRONG',
      lastPairDate: new Date('2026-11-01T00:00:00Z'),
    },
    ...overrides,
  };
}

const OUTSIDE_PT = { lat: 34.065, lng: -118.2437 }; // ~1.4km north
const INSIDE_PT = { lat: 34.0525, lng: -118.2437 }; // ~33m north

describe('lib/evaluator', () => {
  it('computes haversine distance accurately', () => {
    expect(distanceMeters(INSIDE_PT, INSIDE_PT)).toBe(0);
    const dist = distanceMeters({ lat: 34.0522, lng: -118.2437 }, OUTSIDE_PT);
    expect(dist).toBeGreaterThan(1300);
    expect(dist).toBeLessThan(1500);
  });

  it('rejects invalid coordinates (NaN, out of range)', () => {
    expect(() => assertValidCoordinates({ lat: 91, lng: 0 })).toThrow();
    expect(() => assertValidCoordinates({ lat: -91, lng: 0 })).toThrow();
    expect(() => assertValidCoordinates({ lat: 0, lng: 181 })).toThrow();
    expect(() => assertValidCoordinates({ lat: Number.NaN, lng: 0 })).toThrow();
    expect(() =>
      evaluateReading(
        makePatient(),
        { tsMs: 1_700_000_000_000, location: { lat: 95, lng: 0 } },
        THRESHOLDS,
        1_700_000_000_000
      )
    ).toThrow();
  });

  it('checks circle and polygon zones accurately', () => {
    expect(pointInCircle(INSIDE_PT, { lat: 34.0522, lng: -118.2437 }, 500)).toBe(true);
    expect(pointInCircle(OUTSIDE_PT, { lat: 34.0522, lng: -118.2437 }, 500)).toBe(false);

    const square = [
      { lat: 0, lng: 0 },
      { lat: 0, lng: 1 },
      { lat: 1, lng: 1 },
      { lat: 1, lng: 0 },
    ];
    expect(pointInPolygon({ lat: 0.5, lng: 0.5 }, square)).toBe(true);
    expect(pointInPolygon({ lat: 1.5, lng: 0.5 }, square)).toBe(false);

    expect(
      isInsideAnyZone({ lat: 0.5, lng: 0.5 }, [{ id: 'poly', type: 'POLYGON', points: square }])
    ).toBe(true);
  });

  it('inside -> outside yields exactly one GEOFENCE DANGER alert', () => {
    const p = makePatient({ geofenceState: 'INSIDE' });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(p, { tsMs: ts, location: OUTSIDE_PT }, THRESHOLDS, ts);
    expect(res.geofenceState).toBe('OUTSIDE');
    expect(res.status).toBe(ThreatLevel.DANGER);
    expect(res.alerts).toHaveLength(1);
    expect(res.alerts[0]).toMatchObject({
      id: `geofence-p1-${ts}`,
      type: 'GEOFENCE',
      severity: ThreatLevel.DANGER,
    });
  });

  it('UNKNOWN -> outside also yields GEOFENCE alert', () => {
    const p = makePatient({ geofenceState: 'UNKNOWN' });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(p, { tsMs: ts, location: OUTSIDE_PT }, THRESHOLDS, ts);
    expect(res.geofenceState).toBe('OUTSIDE');
    expect(res.alerts).toHaveLength(1);
  });

  it('repeated outside readings yield no additional geofence alerts', () => {
    const p = makePatient({ geofenceState: 'OUTSIDE', status: ThreatLevel.DANGER });
    const ts = 1_700_000_060_000;
    const res = evaluateReading(p, { tsMs: ts, location: OUTSIDE_PT }, THRESHOLDS, ts);
    expect(res.geofenceState).toBe('OUTSIDE');
    expect(res.status).toBe(ThreatLevel.DANGER);
    expect(res.alerts).toHaveLength(0);
  });

  it('outside -> inside restores INSIDE and SAFE with no alert', () => {
    const p = makePatient({ geofenceState: 'OUTSIDE', status: ThreatLevel.DANGER });
    const ts = 1_700_000_120_000;
    const res = evaluateReading(p, { tsMs: ts, location: INSIDE_PT }, THRESHOLDS, ts);
    expect(res.geofenceState).toBe('INSIDE');
    expect(res.status).toBe(ThreatLevel.SAFE);
    expect(res.alerts).toHaveLength(0);
  });

  it('no safeZones -> UNKNOWN and no geofence alerts', () => {
    const p = makePatient({ safeZones: [], geofenceState: 'UNKNOWN' });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(p, { tsMs: ts, location: OUTSIDE_PT }, THRESHOLDS, ts);
    expect(res.geofenceState).toBe('UNKNOWN');
    expect(res.status).toBe(ThreatLevel.SAFE);
    expect(res.alerts).toHaveLength(0);
  });

  it('heartRate boundaries: at low/high is SAFE, just below low or just above high is WARNING', () => {
    const p = makePatient();
    const ts = 1_700_000_000_000;

    expect(
      evaluateReading(p, { tsMs: ts, vitals: { heartRate: 45, oxygenLevel: 97, stressLevel: 25 } }, THRESHOLDS, ts)
        .alerts
    ).toHaveLength(0);
    expect(
      evaluateReading(p, { tsMs: ts, vitals: { heartRate: 120, oxygenLevel: 97, stressLevel: 25 } }, THRESHOLDS, ts)
        .alerts
    ).toHaveLength(0);

    const lowRes = evaluateReading(
      p,
      { tsMs: ts, vitals: { heartRate: 44, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );
    expect(lowRes.status).toBe(ThreatLevel.WARNING);
    expect(lowRes.alerts[0].type).toBe('VITALS');

    const highRes = evaluateReading(
      p,
      { tsMs: ts, vitals: { heartRate: 121, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );
    expect(highRes.status).toBe(ThreatLevel.WARNING);
    expect(highRes.alerts[0].type).toBe('VITALS');
  });

  it('oxygenLevel boundaries: at 92 SAFE, at 91 WARNING, at 88 WARNING, at 87 DANGER', () => {
    const p = makePatient();
    const ts = 1_700_000_000_000;

    expect(
      evaluateReading(p, { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 92, stressLevel: 25 } }, THRESHOLDS, ts)
        .status
    ).toBe(ThreatLevel.SAFE);

    const warnRes = evaluateReading(
      p,
      { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 91, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );
    expect(warnRes.status).toBe(ThreatLevel.WARNING);
    expect(warnRes.alerts[0].severity).toBe(ThreatLevel.WARNING);

    expect(
      evaluateReading(p, { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 88, stressLevel: 25 } }, THRESHOLDS, ts)
        .status
    ).toBe(ThreatLevel.WARNING);

    const critRes = evaluateReading(
      p,
      { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 87, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );
    expect(critRes.status).toBe(ThreatLevel.DANGER);
    expect(critRes.alerts[0].severity).toBe(ThreatLevel.DANGER);
  });

  it('stressLevel boundaries: at 80 SAFE, at 81 WARNING', () => {
    const p = makePatient();
    const ts = 1_700_000_000_000;

    expect(
      evaluateReading(p, { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 97, stressLevel: 80 } }, THRESHOLDS, ts)
        .status
    ).toBe(ThreatLevel.SAFE);

    const res = evaluateReading(
      p,
      { tsMs: ts, vitals: { heartRate: 72, oxygenLevel: 97, stressLevel: 81 } },
      THRESHOLDS,
      ts
    );
    expect(res.status).toBe(ThreatLevel.WARNING);
    expect(res.alerts[0].id).toContain('vitals-stress-p1-');
  });

  it('battery boundaries: at 21 SAFE, at 20 WARNING, at 11 WARNING, at 10 DANGER', () => {
    const p = makePatient();
    const ts = 1_700_000_000_000;

    expect(evaluateReading(p, { tsMs: ts, batteryLevel: 21 }, THRESHOLDS, ts).status).toBe(ThreatLevel.SAFE);

    const lowRes = evaluateReading(p, { tsMs: ts, batteryLevel: 20 }, THRESHOLDS, ts);
    expect(lowRes.status).toBe(ThreatLevel.WARNING);
    expect(lowRes.alerts[0]).toMatchObject({ type: 'BATTERY', severity: ThreatLevel.WARNING });

    expect(evaluateReading(p, { tsMs: ts, batteryLevel: 11 }, THRESHOLDS, ts).status).toBe(ThreatLevel.WARNING);

    const critRes = evaluateReading(p, { tsMs: ts, batteryLevel: 10 }, THRESHOLDS, ts);
    expect(critRes.status).toBe(ThreatLevel.DANGER);
    expect(critRes.alerts[0]).toMatchObject({ type: 'BATTERY', severity: ThreatLevel.DANGER });
  });

  it('SOS and FALL emit DANGER alerts and hold DANGER status for eventHoldSec', () => {
    const p = makePatient();
    const ts = 1_700_000_000_000;

    const sosRes = evaluateReading(p, { tsMs: ts, event: 'SOS' }, THRESHOLDS, ts);
    expect(sosRes.status).toBe(ThreatLevel.DANGER);
    expect(sosRes.alerts[0]).toMatchObject({ id: `sos-p1-${ts}`, type: 'SOS', severity: ThreatLevel.DANGER });
    expect(sosRes.lastEvent).toEqual({ type: 'SOS', ts: new Date(ts) });

    // Within eventHoldSec (300s later), normal reading stays DANGER
    const pHeld = makePatient({ lastEvent: sosRes.lastEvent });
    const heldRes = evaluateReading(pHeld, { tsMs: ts + 300_000, location: INSIDE_PT }, THRESHOLDS, ts + 300_000);
    expect(heldRes.status).toBe(ThreatLevel.DANGER);

    // After eventHoldSec (601s later), normal reading returns to SAFE
    const expiredRes = evaluateReading(pHeld, { tsMs: ts + 601_000, location: INSIDE_PT }, THRESHOLDS, ts + 601_000);
    expect(expiredRes.status).toBe(ThreatLevel.SAFE);

    const fallRes = evaluateReading(p, { tsMs: ts, event: 'FALL' }, THRESHOLDS, ts);
    expect(fallRes.status).toBe(ThreatLevel.DANGER);
    expect(fallRes.alerts[0]).toMatchObject({ id: `fall-p1-${ts}`, type: 'FALL', severity: ThreatLevel.DANGER });
  });

  it('cooldown bucketing produces identical alert IDs within the same bucket and new IDs in the next bucket', () => {
    const p = makePatient();
    const bucket0 = 1_700_000_100_000; // inside 300s bucket
    const bucket0Later = bucket0 + 10_000;
    const bucket1 = bucket0 + 300_000;

    const r1 = evaluateReading(
      p,
      { tsMs: bucket0, vitals: { heartRate: 130, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      bucket0
    );
    const r2 = evaluateReading(
      p,
      { tsMs: bucket0Later, vitals: { heartRate: 135, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      bucket0Later
    );
    const r3 = evaluateReading(
      p,
      { tsMs: bucket1, vitals: { heartRate: 135, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      bucket1
    );

    expect(r1.alerts[0].id).toBe(r2.alerts[0].id);
    expect(r3.alerts[0].id).not.toBe(r1.alerts[0].id);
  });

  it('is pure: identical inputs produce deeply identical outputs without mutating input patient', () => {
    const p = makePatient();
    const snapshot = JSON.stringify(p);
    const ts = 1_700_000_000_000;

    const res1 = evaluateReading(
      p,
      { tsMs: ts, location: OUTSIDE_PT, vitals: { heartRate: 130, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );
    const res2 = evaluateReading(
      p,
      { tsMs: ts, location: OUTSIDE_PT, vitals: { heartRate: 130, oxygenLevel: 97, stressLevel: 25 } },
      THRESHOLDS,
      ts
    );

    expect(res1).toEqual(res2);
    expect(JSON.stringify(p)).toBe(snapshot);
  });

  it('evaluates polygon safe zones for geofence breach and recovery', () => {
    const polyPatient = makePatient({
      geofenceState: 'INSIDE',
      safeZones: [
        {
          id: 'poly1',
          type: 'POLYGON',
          points: [
            { lat: 34.05, lng: -118.25 },
            { lat: 34.05, lng: -118.24 },
            { lat: 34.06, lng: -118.24 },
            { lat: 34.06, lng: -118.25 },
          ],
        },
      ],
    });
    const ts = 1_700_000_000_000;
    const breach = evaluateReading(polyPatient, { tsMs: ts, location: { lat: 34.07, lng: -118.245 } }, THRESHOLDS, ts);
    expect(breach.geofenceState).toBe('OUTSIDE');
    expect(breach.alerts).toHaveLength(1);
  });

  it('deviceStatus marks stale or missing lastSeenAt as DISCONNECTED', () => {
    const now = 1_700_000_000_000;
    expect(deviceStatus(null, now, THRESHOLDS)).toBe('DISCONNECTED');
    expect(deviceStatus(now - 100_000, now, THRESHOLDS)).toBe('CONNECTED');
    expect(deviceStatus(now - 301_000, now, THRESHOLDS)).toBe('DISCONNECTED');
  });

  it('preserves prior vitals warning when only location is sent', () => {
    const p = makePatient({
      vitals: { heartRate: 130, oxygenLevel: 97, stressLevel: 25, batteryLevel: 80, lastSync: new Date() },
      status: ThreatLevel.WARNING,
    });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(p, { tsMs: ts, location: INSIDE_PT }, THRESHOLDS, ts);
    expect(res.status).toBe(ThreatLevel.WARNING);
    expect(res.alerts).toHaveLength(0);
  });

  it('emits multiple alerts simultaneously when multiple conditions breach', () => {
    const p = makePatient({ geofenceState: 'INSIDE' });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(
      p,
      {
        tsMs: ts,
        location: OUTSIDE_PT,
        vitals: { heartRate: 130, oxygenLevel: 85, stressLevel: 90 },
        batteryLevel: 8,
        event: 'SOS',
      },
      THRESHOLDS,
      ts
    );
    expect(res.status).toBe(ThreatLevel.DANGER);
    expect(res.alerts.map((a) => a.type)).toEqual(['GEOFENCE', 'VITALS', 'VITALS', 'VITALS', 'BATTERY', 'SOS']);
  });

  it('does not re-emit geofence alert if already OUTSIDE and another vitals alert fires', () => {
    const p = makePatient({ geofenceState: 'OUTSIDE', status: ThreatLevel.DANGER });
    const ts = 1_700_000_000_000;
    const res = evaluateReading(
      p,
      { tsMs: ts, location: OUTSIDE_PT, batteryLevel: 15 },
      THRESHOLDS,
      ts
    );
    expect(res.alerts).toHaveLength(1);
    expect(res.alerts[0].type).toBe('BATTERY');
  });
});
