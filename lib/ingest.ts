import type { Firestore } from 'firebase-admin/firestore';
import { z } from 'zod';
import { THRESHOLDS } from '../config/thresholds.js';
import type {
  Alert,
  Device,
  DeviceIndex,
  LocationPoint,
  MonitoredIndividual,
  ThreatLevel,
} from '../types.js';
import { deriveDeviceKey, verifyDeviceKey } from './deviceAuth.js';
import { evaluateReading } from './evaluator.js';
import { getAdminDb } from './firebaseAdmin.js';
import { HttpError } from './http.js';
import { notifyCircle } from './notify.js';

export const ingestBodySchema = z
  .object({
    ts: z.union([z.string(), z.number()]).optional(),
    location: z
      .object({
        lat: z.number().finite().min(-90).max(90),
        lng: z.number().finite().min(-180).max(180),
      })
      .strict()
      .optional(),
    vitals: z
      .object({
        heartRate: z.number().finite().min(0).max(250),
        oxygenLevel: z.number().finite().min(0).max(100),
        stressLevel: z.number().finite().min(0).max(100),
      })
      .strict()
      .optional(),
    batteryLevel: z.number().finite().min(0).max(100).optional(),
    event: z.enum(['SOS', 'FALL']).optional(),
  })
  .strict()
  .refine(
    (b) =>
      b.location !== undefined ||
      b.vitals !== undefined ||
      b.batteryLevel !== undefined ||
      b.event !== undefined,
    { message: 'At least one of location, vitals, batteryLevel, or event is required' }
  );

export type IngestBody = z.infer<typeof ingestBodySchema>;

export interface IngestResult {
  status: ThreatLevel;
  alertsCreated: string[];
  deduped: number;
}

export interface IngestDeps {
  db?: Firestore;
  deviceKeySecret?: string;
  nowMs?: number;
  notifyFn?: (circleId: string, alert: Alert) => Promise<void>;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_MS = 500;

function toMillis(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().getTime();
  }
  return null;
}

function resolveReadingTimestampMs(rawTs: string | number | undefined, nowMs: number): number {
  if (rawTs === undefined) return nowMs;
  const parsed = typeof rawTs === 'number' ? rawTs : Date.parse(rawTs);
  if (!Number.isFinite(parsed)) return nowMs;
  if (Math.abs(parsed - nowMs) > TWENTY_FOUR_HOURS_MS) return nowMs;
  return parsed;
}

export async function processIngest(
  deviceId: string | undefined,
  providedKey: string | undefined,
  body: IngestBody,
  deps: IngestDeps = {}
): Promise<IngestResult> {
  if (!deviceId || !providedKey) {
    throw new HttpError(401, 'unauthorized', 'Missing device credentials');
  }

  const secret = deps.deviceKeySecret ?? process.env.DEVICE_KEY_SECRET;
  if (!secret) {
    throw new Error('DEVICE_KEY_SECRET is not configured');
  }

  const db = deps.db ?? getAdminDb();
  const nowMs = deps.nowMs ?? Date.now();
  const notify = deps.notifyFn ?? notifyCircle;

  const indexSnap = await db.collection('deviceIndex').doc(deviceId).get();
  if (!indexSnap.exists) {
    throw new HttpError(404, 'not_found', 'Unknown device');
  }
  const indexData = indexSnap.data() as DeviceIndex;
  const { circleId, patientId } = indexData;

  const deviceRef = db.collection('circles').doc(circleId).collection('devices').doc(deviceId);
  const deviceSnap = await deviceRef.get();
  if (!deviceSnap.exists) {
    throw new HttpError(404, 'not_found', 'Device record missing');
  }
  const device = deviceSnap.data() as Device;

  if (device.revoked) {
    throw new HttpError(403, 'forbidden', 'Device has been revoked');
  }

  const expectedKey = deriveDeviceKey(deviceId, device.keyVersion ?? 1, secret);
  if (!verifyDeviceKey(providedKey, expectedKey)) {
    throw new HttpError(401, 'unauthorized', 'Invalid device key');
  }

  const lastSeenMs = toMillis(device.lastSeenAt);
  if (lastSeenMs !== null && nowMs - lastSeenMs < RATE_LIMIT_MS && nowMs >= lastSeenMs) {
    throw new HttpError(429, 'rate_limited', 'Device rate limit exceeded');
  }

  const tsMs = resolveReadingTimestampMs(body.ts, nowMs);
  const patientRef = db.collection('circles').doc(circleId).collection('patients').doc(patientId);
  const readingRef = patientRef.collection('readings').doc(String(tsMs));
  const alertsCol = db.collection('circles').doc(circleId).collection('alerts');

  const txOutcome = await db.runTransaction(async (tx) => {
    const patientSnap = await tx.get(patientRef);
    if (!patientSnap.exists) {
      throw new HttpError(404, 'not_found', 'Patient not found');
    }
    const prevPatient = patientSnap.data() as MonitoredIndividual;
    const existingReadingSnap = await tx.get(readingRef);

    const evaluation = evaluateReading(
      prevPatient,
      {
        tsMs,
        location: body.location,
        vitals: body.vitals,
        batteryLevel: body.batteryLevel,
        event: body.event,
      },
      THRESHOLDS,
      nowMs
    );

    const alertSnaps = await Promise.all(
      evaluation.alerts.map((a) => tx.get(alertsCol.doc(a.id)))
    );

    const createdAlerts: Alert[] = [];
    let deduped = 0;

    if (!existingReadingSnap.exists) {
      const readingDoc: Record<string, unknown> = {
        ts: new Date(tsMs),
        receivedAt: new Date(nowMs),
      };
      if (body.location !== undefined) readingDoc.location = body.location;
      if (body.vitals !== undefined) readingDoc.vitals = body.vitals;
      if (body.batteryLevel !== undefined) readingDoc.batteryLevel = body.batteryLevel;
      if (body.event !== undefined) readingDoc.event = body.event;
      tx.set(readingRef, readingDoc);
    }

    const nextVitals = {
      ...prevPatient.vitals,
      ...(body.vitals ?? {}),
      batteryLevel: body.batteryLevel ?? prevPatient.vitals.batteryLevel,
      lastSync: new Date(tsMs),
    };

    let nextHistory: LocationPoint[] = prevPatient.locationHistory ?? [];
    if (body.location && !existingReadingSnap.exists) {
      const pointType: LocationPoint['type'] =
        body.event === 'SOS'
          ? 'SOS'
          : body.event === 'FALL'
            ? 'FALL'
            : evaluation.geofenceState === 'OUTSIDE'
              ? 'GEOFENCE_BREACH'
              : 'NORMAL';
      nextHistory = [
        ...nextHistory,
        {
          lat: body.location.lat,
          lng: body.location.lng,
          timestamp: new Date(tsMs),
          type: pointType,
        },
      ].slice(-THRESHOLDS.locationHistoryMax);
    }

    const nextBattery = body.batteryLevel ?? device.batteryLevel;
    const nextDeviceSummary = {
      ...prevPatient.device,
      connectionStatus: 'CONNECTED' as const,
    };

    tx.update(patientRef, {
      location: body.location ?? prevPatient.location,
      locationHistory: nextHistory,
      vitals: nextVitals,
      status: evaluation.status,
      geofenceState: evaluation.geofenceState,
      lastEvent: evaluation.lastEvent,
      device: nextDeviceSummary,
      updatedAt: new Date(nowMs),
    });

    evaluation.alerts.forEach((alert, idx) => {
      if (!alertSnaps[idx].exists) {
        tx.create(alertsCol.doc(alert.id), alert);
        createdAlerts.push(alert);
      } else {
        deduped += 1;
      }
    });

    tx.update(deviceRef, {
      lastSeenAt: new Date(nowMs),
      batteryLevel: nextBattery,
      connectionStatus: 'CONNECTED',
    });

    return {
      status: evaluation.status,
      createdAlerts,
      deduped,
    };
  });

  for (const alert of txOutcome.createdAlerts) {
    await notify(circleId, alert);
  }

  return {
    status: txOutcome.status,
    alertsCreated: txOutcome.createdAlerts.map((a) => a.id),
    deduped: txOutcome.deduped,
  };
}
