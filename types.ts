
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

export interface MonitoredIndividual {
  id: string;
  name: string;
  age: number;
  condition: 'Autism' | 'Alzheimer\'s' | 'Dementia' | 'Other';
  photoUrl: string;
  location: Coordinates;
  locationHistory: LocationPoint[]; // Breadcrumbs for route visualization
  safeZones: SafeZone[];
  vitals: Vitals;
  status: ThreatLevel;
  notes: string; // Current pinned note
  noteHistory: Note[];
  device: WearableConfig;
}

export interface Alert {
  id: string;
  patientId: string;
  type: 'GEOFENCE' | 'VITALS' | 'FALL' | 'SOS' | 'SYSTEM';
  message: string;
  timestamp: Date;
  severity: ThreatLevel;
  read: boolean;
}

export interface AiInsight {
  summary: string;
  recommendations: string[];
  threatAnalysis: string;
}

export type UserRole = 'GUARDIAN' | 'CAREGIVER' | 'USER';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl: string;
  plan: 'FREE' | 'PROTECTOR' | 'ULTIMATE';
  role: UserRole;
  joinedDate: Date;
}
