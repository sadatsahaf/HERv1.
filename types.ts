export enum ThreatLevel {
  SAFE = 'SAFE',
  WARNING = 'WARNING',
  DANGER = 'DANGER'
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Vitals {
  heartRate: number;
  oxygenLevel: number;
  stressLevel: number; // 0-100
  batteryLevel: number; // 0-100
  lastSync: Date;
}

export interface Note {
  id: string;
  timestamp: Date;
  content: string;
  author: string;
}

export type ZoneType = 'CIRCLE' | 'POLYGON';

export interface SafeZone {
  id: string;
  type: ZoneType;
  points: Coordinates[]; // For Circle: [0] is center. For Polygon: list of vertices.
  radius?: number; // Only for Circle (meters)
}

export interface LocationPoint extends Coordinates {
  timestamp: Date;
  type: 'NORMAL' | 'GEOFENCE_BREACH' | 'FALL' | 'SOS';
}

export interface WearableConfig {
  deviceId: string;
  modelName: string; // e.g., "Guardian Band X1"
  firmwareVersion: string;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'SYNCING';
  signalStrength: 'WEAK' | 'MODERATE' | 'STRONG';
  lastPairDate: Date;
}

export type GeofenceState = 'INSIDE' | 'OUTSIDE' | 'UNKNOWN';

export interface LastEvent {
  type: 'SOS' | 'FALL';
  ts: Date;
}

export interface MonitoredIndividual {
  id: string;
  circleId?: string;
  name: string;
  age: number;
  condition: 'Autism' | 'Alzheimer\'s' | 'Dementia' | 'Other';
  photoUrl: string;
  location: Coordinates;
  locationHistory: LocationPoint[]; // Breadcrumbs for route visualization (capped at 50)
  safeZones: SafeZone[];
  vitals: Vitals;
  status: ThreatLevel;
  geofenceState?: GeofenceState;
  lastEvent?: LastEvent | null;
  notes: string; // Current pinned note
  noteHistory: Note[];
  device: WearableConfig;
  updatedAt?: Date;
}

export interface Reading {
  ts: Date;
  location?: Coordinates;
  vitals?: {
    heartRate: number;
    oxygenLevel: number;
    stressLevel: number;
  };
  batteryLevel?: number;
  event?: 'SOS' | 'FALL';
  receivedAt: Date;
}

export interface Alert {
  id: string;
  patientId: string;
  type: 'GEOFENCE' | 'VITALS' | 'BATTERY' | 'FALL' | 'SOS' | 'SYSTEM';
  message: string;
  timestamp: Date;
  severity: ThreatLevel;
  read: boolean;
  createdAt?: Date;
}

export interface Device {
  deviceId: string;
  patientId: string;
  modelName: string;
  firmwareVersion: string;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'SYNCING';
  signalStrength: 'WEAK' | 'MODERATE' | 'STRONG';
  lastPairDate: Date;
  lastSeenAt: Date | null;
  batteryLevel: number;
  keyVersion: number;
  revoked: boolean;
}

export interface DeviceIndex {
  circleId: string;
  patientId: string;
}

export interface Circle {
  id?: string;
  ownerUid: string;
  memberUids: string[];
  name: string;
  createdAt: Date;
}

export interface AiInsight {
  summary: string;
  recommendations: string[];
  threatAnalysis: string;
}

export interface UserSettings {
  notifications: boolean;
  emailReports: boolean;
  locationHistory: boolean;
  darkMode: boolean;
  units: 'metric' | 'imperial';
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl: string;
  plan: 'FREE' | 'PROTECTOR' | 'ULTIMATE';
  joinedDate: Date;
  settings?: UserSettings;
  defaultCircleId?: string;
  isSeeded?: boolean;
  seedVersion?: number;
}

export type DataErrorCode =
  | 'permission-denied'
  | 'unavailable'
  | 'not-found'
  | 'invalid-argument'
  | 'unknown';

export interface DataError {
  code: DataErrorCode;
  message: string;
  cause?: unknown;
}
