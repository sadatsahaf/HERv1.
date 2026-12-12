import { Alert, Device, DeviceIndex, MonitoredIndividual, ThreatLevel } from '../types.js';

export interface SeedBundle {
  patients: MonitoredIndividual[];
  alerts: Alert[];
  devices: Device[];
  deviceIndex: Record<string, DeviceIndex>;
}

export function buildSeedData(circleId: string, now: Date = new Date()): SeedBundle {
  const nowMs = now.getTime();
  const twoMinsAgo = new Date(nowMs - 2 * 60 * 1000);
  const fiveMinsAgo = new Date(nowMs - 5 * 60 * 1000);
  const oneHourAgo = new Date(nowMs - 60 * 60 * 1000);
  const twoHoursAgo = new Date(nowMs - 2 * 60 * 60 * 1000);
  const yesterday = new Date(nowMs - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(nowMs - 48 * 60 * 60 * 1000);

  const patients: MonitoredIndividual[] = [
    {
      id: 'p1',
      circleId,
      name: 'Grandma Jo',
      age: 78,
      condition: "Alzheimer's",
      photoUrl: 'https://picsum.photos/200/200?random=1',
      location: { lat: 34.0522, lng: -118.2437 },
      locationHistory: [
        { lat: 34.0520, lng: -118.2435, timestamp: twoHoursAgo, type: 'NORMAL' },
        { lat: 34.0521, lng: -118.2436, timestamp: oneHourAgo, type: 'NORMAL' },
        { lat: 34.0522, lng: -118.2437, timestamp: now, type: 'NORMAL' },
      ],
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
        oxygenLevel: 96,
        stressLevel: 25,
        batteryLevel: 45,
        lastSync: now,
      },
      status: ThreatLevel.SAFE,
      geofenceState: 'INSIDE',
      lastEvent: null,
      notes: 'Tendency to wander in late afternoons.',
      noteHistory: [
        { id: 'n1', timestamp: yesterday, content: 'Administered evening medication.', author: 'Dad' },
        { id: 'n2', timestamp: twoDaysAgo, content: 'Seemed agitated during lunch.', author: 'Mom' },
      ],
      device: {
        deviceId: 'GH-X1-8839',
        modelName: 'Guardian Halo',
        firmwareVersion: 'v2.4.1',
        connectionStatus: 'CONNECTED',
        signalStrength: 'STRONG',
        lastPairDate: new Date(nowMs - 30 * 24 * 60 * 60 * 1000),
      },
      updatedAt: now,
    },
    {
      id: 'p2',
      circleId,
      name: 'Timmy',
      age: 9,
      condition: 'Autism',
      photoUrl: 'https://picsum.photos/200/200?random=2',
      location: { lat: 34.0530, lng: -118.2420 },
      locationHistory: [
        { lat: 34.0528, lng: -118.2425, timestamp: yesterday, type: 'NORMAL' },
        { lat: 34.0529, lng: -118.2422, timestamp: twoHoursAgo, type: 'GEOFENCE_BREACH' },
        { lat: 34.0530, lng: -118.2420, timestamp: now, type: 'NORMAL' },
      ],
      safeZones: [
        {
          id: 'z2',
          type: 'CIRCLE',
          points: [{ lat: 34.0522, lng: -118.2437 }],
          radius: 800,
        },
      ],
      vitals: {
        heartRate: 110,
        oxygenLevel: 99,
        stressLevel: 65,
        batteryLevel: 82,
        lastSync: now,
      },
      status: ThreatLevel.WARNING,
      geofenceState: 'INSIDE',
      lastEvent: null,
      notes: 'High heart rate correlates with sensory overload.',
      noteHistory: [
        { id: 'n3', timestamp: oneHourAgo, content: 'Sensory overload triggered by loud noises at park.', author: 'Sarah (Mom)' },
      ],
      device: {
        deviceId: 'GW-KIDS-221',
        modelName: 'Guardian Scout',
        firmwareVersion: 'v3.0.0',
        connectionStatus: 'CONNECTED',
        signalStrength: 'MODERATE',
        lastPairDate: new Date(nowMs - 20 * 24 * 60 * 60 * 1000),
      },
      updatedAt: now,
    },
    {
      id: 'p3',
      circleId,
      name: 'Grandpa Art',
      age: 82,
      condition: 'Dementia',
      photoUrl: 'https://picsum.photos/200/200?random=3',
      location: { lat: 34.0600, lng: -118.2500 },
      locationHistory: [
        { lat: 34.0550, lng: -118.2480, timestamp: twoHoursAgo, type: 'NORMAL' },
        { lat: 34.0580, lng: -118.2490, timestamp: oneHourAgo, type: 'GEOFENCE_BREACH' },
        { lat: 34.0600, lng: -118.2500, timestamp: now, type: 'SOS' },
      ],
      safeZones: [
        {
          id: 'z3',
          type: 'CIRCLE',
          points: [{ lat: 34.0522, lng: -118.2437 }],
          radius: 600,
        },
      ],
      vitals: {
        heartRate: 88,
        oxygenLevel: 94,
        stressLevel: 40,
        batteryLevel: 15,
        lastSync: now,
      },
      status: ThreatLevel.DANGER,
      geofenceState: 'OUTSIDE',
      lastEvent: null,
      notes: 'Requires medication at 2 PM.',
      noteHistory: [],
      device: {
        deviceId: 'GH-X2-9901',
        modelName: 'Guardian Halo Pro',
        firmwareVersion: 'v1.1.2',
        connectionStatus: 'DISCONNECTED',
        signalStrength: 'WEAK',
        lastPairDate: new Date(nowMs - 40 * 24 * 60 * 60 * 1000),
      },
      updatedAt: now,
    },
  ];

  const alerts: Alert[] = [
    {
      id: 'a1',
      patientId: 'p2',
      type: 'VITALS',
      message: 'Timmy: Elevated Heart Rate (110 BPM)',
      timestamp: fiveMinsAgo,
      severity: ThreatLevel.WARNING,
      read: false,
      createdAt: fiveMinsAgo,
    },
    {
      id: 'a2',
      patientId: 'p3',
      type: 'GEOFENCE',
      message: 'Grandpa Art: Exited Safe Zone (North Boundary)',
      timestamp: twoMinsAgo,
      severity: ThreatLevel.DANGER,
      read: false,
      createdAt: twoMinsAgo,
    },
  ];

  const devices: Device[] = [
    {
      deviceId: 'GH-X1-8839',
      patientId: 'p1',
      modelName: 'Guardian Halo',
      firmwareVersion: 'v2.4.1',
      connectionStatus: 'CONNECTED',
      signalStrength: 'STRONG',
      lastPairDate: new Date(nowMs - 30 * 24 * 60 * 60 * 1000),
      lastSeenAt: now,
      batteryLevel: 45,
      keyVersion: 1,
      revoked: false,
    },
    {
      deviceId: 'GW-KIDS-221',
      patientId: 'p2',
      modelName: 'Guardian Scout',
      firmwareVersion: 'v3.0.0',
      connectionStatus: 'CONNECTED',
      signalStrength: 'MODERATE',
      lastPairDate: new Date(nowMs - 20 * 24 * 60 * 60 * 1000),
      lastSeenAt: now,
      batteryLevel: 82,
      keyVersion: 1,
      revoked: false,
    },
    {
      deviceId: 'GH-X2-9901',
      patientId: 'p3',
      modelName: 'Guardian Halo Pro',
      firmwareVersion: 'v1.1.2',
      connectionStatus: 'DISCONNECTED',
      signalStrength: 'WEAK',
      lastPairDate: new Date(nowMs - 40 * 24 * 60 * 60 * 1000),
      lastSeenAt: oneHourAgo,
      batteryLevel: 15,
      keyVersion: 1,
      revoked: false,
    },
  ];

  const deviceIndex: Record<string, DeviceIndex> = {};
  for (const d of devices) {
    deviceIndex[d.deviceId] = { circleId, patientId: d.patientId };
  }

  return { patients, alerts, devices, deviceIndex };
}
