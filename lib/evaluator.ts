import { ThresholdsConfig } from '../config/thresholds.js';
import {
  Alert,
  Coordinates,
  GeofenceState,
  LastEvent,
  MonitoredIndividual,
  SafeZone,
  ThreatLevel,
} from '../types.js';

export interface IngestReadingInput {
  tsMs: number;
  location?: Coordinates;
  vitals?: {
    heartRate: number;
    oxygenLevel: number;
    stressLevel: number;
  };
  batteryLevel?: number;
  event?: 'SOS' | 'FALL';
}

export interface EvaluationResult {
  geofenceState: GeofenceState;
  status: ThreatLevel;
  alerts: Alert[];
  lastEvent: LastEvent | null;
}

const EARTH_RADIUS_METERS = 6371000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function assertValidCoordinates(point: Coordinates): void {
  if (
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    point.lat < -90 ||
    point.lat > 90 ||
    point.lng < -180 ||
    point.lng > 180
  ) {
    throw new Error('Invalid coordinates');
  }
}

export function distanceMeters(a: Coordinates, b: Coordinates): number {
  assertValidCoordinates(a);
  assertValidCoordinates(b);
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function pointInCircle(
  point: Coordinates,
  center: Coordinates,
  radiusMeters: number
): boolean {
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0) return false;
  return distanceMeters(point, center) <= radiusMeters;
}

export function pointInPolygon(point: Coordinates, vertices: Coordinates[]): boolean {
  assertValidCoordinates(point);
  if (vertices.length < 3) return false;

  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const vi = vertices[i];
    const vj = vertices[j];
    assertValidCoordinates(vi);
    assertValidCoordinates(vj);

    const intersect =
      vi.lng > point.lng !== vj.lng > point.lng &&
      point.lat < ((vj.lat - vi.lat) * (point.lng - vi.lng)) / (vj.lng - vi.lng) + vi.lat;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isInsideAnyZone(point: Coordinates, zones: SafeZone[]): boolean {
  assertValidCoordinates(point);
  if (!zones || zones.length === 0) return false;

  return zones.some((zone) => {
    if (zone.type === 'CIRCLE') {
      if (zone.points.length === 0 || zone.radius === undefined) return false;
      return pointInCircle(point, zone.points[0], zone.radius);
    }
    return pointInPolygon(point, zone.points);
  });
}

export function deviceStatus(
  lastSeenAtMs: number | null | undefined,
  nowMs: number,
  thresholds: ThresholdsConfig
): 'CONNECTED' | 'DISCONNECTED' {
  if (lastSeenAtMs === null || lastSeenAtMs === undefined) return 'DISCONNECTED';
  return nowMs - lastSeenAtMs <= thresholds.staleAfterSec * 1000
    ? 'CONNECTED'
    : 'DISCONNECTED';
}

function cooldownBucket(tsMs: number, cooldownSec: number): number {
  return Math.floor(tsMs / (cooldownSec * 1000));
}

export function evaluateReading(
  prevPatient: MonitoredIndividual,
  reading: IngestReadingInput,
  thresholds: ThresholdsConfig,
  nowMs: number
): EvaluationResult {
  const pid = prevPatient.id;
  const tsMs = reading.tsMs;
  const tsDate = new Date(tsMs);
  const nowDate = new Date(nowMs);
  const alerts: Alert[] = [];

  // 1. Geofence
  let geofenceState: GeofenceState = prevPatient.geofenceState ?? 'UNKNOWN';
  if (reading.location) {
    assertValidCoordinates(reading.location);
    if (prevPatient.safeZones.length > 0) {
      const inside = isInsideAnyZone(reading.location, prevPatient.safeZones);
      const nextState: GeofenceState = inside ? 'INSIDE' : 'OUTSIDE';
      if (
        (geofenceState === 'INSIDE' || geofenceState === 'UNKNOWN') &&
        nextState === 'OUTSIDE'
      ) {
        alerts.push({
          id: `geofence-${pid}-${tsMs}`,
          patientId: pid,
          type: 'GEOFENCE',
          message: `${prevPatient.name} has left a safe zone`,
          timestamp: tsDate,
          severity: ThreatLevel.DANGER,
          read: false,
          createdAt: nowDate,
        });
      }
      geofenceState = nextState;
    } else {
      geofenceState = 'UNKNOWN';
    }
  }

  // 2. Vitals alerts (emitted only when vitals are present in reading)
  const vitalsBucket = cooldownBucket(tsMs, thresholds.cooldownSec.VITALS);
  if (reading.vitals) {
    const { heartRate, oxygenLevel, stressLevel } = reading.vitals;

    if (heartRate > thresholds.heartRate.high || heartRate < thresholds.heartRate.low) {
      alerts.push({
        id: `vitals-hr-${pid}-${vitalsBucket}`,
        patientId: pid,
        type: 'VITALS',
        message: `${prevPatient.name}: Heart rate out of range (${heartRate} BPM)`,
        timestamp: tsDate,
        severity: ThreatLevel.WARNING,
        read: false,
        createdAt: nowDate,
      });
    }

    if (oxygenLevel < thresholds.oxygenLevel.critical) {
      alerts.push({
        id: `vitals-spo2-${pid}-${vitalsBucket}`,
        patientId: pid,
        type: 'VITALS',
        message: `${prevPatient.name}: Critical SpO₂ (${oxygenLevel}%)`,
        timestamp: tsDate,
        severity: ThreatLevel.DANGER,
        read: false,
        createdAt: nowDate,
      });
    } else if (oxygenLevel < thresholds.oxygenLevel.low) {
      alerts.push({
        id: `vitals-spo2-${pid}-${vitalsBucket}`,
        patientId: pid,
        type: 'VITALS',
        message: `${prevPatient.name}: Low SpO₂ (${oxygenLevel}%)`,
        timestamp: tsDate,
        severity: ThreatLevel.WARNING,
        read: false,
        createdAt: nowDate,
      });
    }

    if (stressLevel > thresholds.stressLevel.high) {
      alerts.push({
        id: `vitals-stress-${pid}-${vitalsBucket}`,
        patientId: pid,
        type: 'VITALS',
        message: `${prevPatient.name}: Elevated stress level (${stressLevel})`,
        timestamp: tsDate,
        severity: ThreatLevel.WARNING,
        read: false,
        createdAt: nowDate,
      });
    }
  }

  // 3. Battery alerts
  if (reading.batteryLevel !== undefined) {
    const batteryBucket = cooldownBucket(tsMs, thresholds.cooldownSec.BATTERY);
    if (reading.batteryLevel <= thresholds.battery.critical) {
      alerts.push({
        id: `battery-critical-${pid}-${batteryBucket}`,
        patientId: pid,
        type: 'BATTERY',
        message: `${prevPatient.name}: Critical device battery (${reading.batteryLevel}%)`,
        timestamp: tsDate,
        severity: ThreatLevel.DANGER,
        read: false,
        createdAt: nowDate,
      });
    } else if (reading.batteryLevel <= thresholds.battery.low) {
      alerts.push({
        id: `battery-low-${pid}-${batteryBucket}`,
        patientId: pid,
        type: 'BATTERY',
        message: `${prevPatient.name}: Low device battery (${reading.batteryLevel}%)`,
        timestamp: tsDate,
        severity: ThreatLevel.WARNING,
        read: false,
        createdAt: nowDate,
      });
    }
  }

  // 4. SOS / FALL events
  let lastEvent: LastEvent | null = prevPatient.lastEvent ?? null;
  if (reading.event === 'SOS') {
    lastEvent = { type: 'SOS', ts: tsDate };
    alerts.push({
      id: `sos-${pid}-${tsMs}`,
      patientId: pid,
      type: 'SOS',
      message: `${prevPatient.name}: SOS alert triggered`,
      timestamp: tsDate,
      severity: ThreatLevel.DANGER,
      read: false,
      createdAt: nowDate,
    });
  } else if (reading.event === 'FALL') {
    lastEvent = { type: 'FALL', ts: tsDate };
    alerts.push({
      id: `fall-${pid}-${tsMs}`,
      patientId: pid,
      type: 'FALL',
      message: `${prevPatient.name}: Fall detected`,
      timestamp: tsDate,
      severity: ThreatLevel.DANGER,
      read: false,
      createdAt: nowDate,
    });
  }

  // 5. Recompute overall status using merged vitals/battery
  const effectiveHeartRate = reading.vitals?.heartRate ?? prevPatient.vitals.heartRate;
  const effectiveOxygen = reading.vitals?.oxygenLevel ?? prevPatient.vitals.oxygenLevel;
  const effectiveStress = reading.vitals?.stressLevel ?? prevPatient.vitals.stressLevel;
  const effectiveBattery = reading.batteryLevel ?? prevPatient.vitals.batteryLevel;

  const eventActive =
    lastEvent !== null &&
    nowMs - new Date(lastEvent.ts).getTime() <= thresholds.eventHoldSec * 1000;

  let status: ThreatLevel = ThreatLevel.SAFE;
  if (
    geofenceState === 'OUTSIDE' ||
    eventActive ||
    effectiveOxygen < thresholds.oxygenLevel.critical ||
    effectiveBattery <= thresholds.battery.critical
  ) {
    status = ThreatLevel.DANGER;
  } else if (
    effectiveHeartRate > thresholds.heartRate.high ||
    effectiveHeartRate < thresholds.heartRate.low ||
    effectiveOxygen < thresholds.oxygenLevel.low ||
    effectiveStress > thresholds.stressLevel.high ||
    effectiveBattery <= thresholds.battery.low
  ) {
    status = ThreatLevel.WARNING;
  }

  return {
    geofenceState,
    status,
    alerts,
    lastEvent,
  };
}
