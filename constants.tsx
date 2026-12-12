
import { MonitoredIndividual, ThreatLevel, Alert } from './types';

// Mock Data for Initial State
const now = new Date();
const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

export const INITIAL_PATIENTS: MonitoredIndividual[] = [
  {
    id: 'p1',
    name: 'Grandma Jo',
    age: 78,
    condition: 'Alzheimer\'s',
    photoUrl: 'https://picsum.photos/200/200?random=1',
    location: { lat: 34.0522, lng: -118.2437 },
    locationHistory: [
      { lat: 34.0520, lng: -118.2435, timestamp: twoHoursAgo, type: 'NORMAL' },
      { lat: 34.0521, lng: -118.2436, timestamp: oneHourAgo, type: 'NORMAL' },
      { lat: 34.0522, lng: -118.2437, timestamp: now, type: 'NORMAL' }
    ],
    safeZones: [
      {
        id: 'z1',
        type: 'CIRCLE',
        points: [{ lat: 34.0522, lng: -118.2437 }],
        radius: 500
      }
    ],
    vitals: {
      heartRate: 72,
      oxygenLevel: 96,
      stressLevel: 25,
      batteryLevel: 45,
      lastSync: new Date()
    },
    status: ThreatLevel.SAFE,
    notes: 'Tendency to wander in late afternoons.',
    noteHistory: [
      { id: 'n1', timestamp: new Date(Date.now() - 86400000), content: 'Administered evening medication.', author: 'Dad' },
      { id: 'n2', timestamp: new Date(Date.now() - 172800000), content: 'Seemed agitated during lunch.', author: 'Mom' }
    ],
    device: {
      deviceId: 'GH-X1-8839',
      modelName: 'Guardian Halo',
      firmwareVersion: 'v2.4.1',
      connectionStatus: 'CONNECTED',
      signalStrength: 'STRONG',
      lastPairDate: new Date('2023-11-15')
    }
  },
  {
    id: 'p2',
    name: 'Timmy',
    age: 9,
    condition: 'Autism',
    photoUrl: 'https://picsum.photos/200/200?random=2',
    location: { lat: 34.0530, lng: -118.2420 },
    locationHistory: [
      { lat: 34.0528, lng: -118.2425, timestamp: yesterday, type: 'NORMAL' },
      { lat: 34.0529, lng: -118.2422, timestamp: twoHoursAgo, type: 'GEOFENCE_BREACH' },
      { lat: 34.0530, lng: -118.2420, timestamp: now, type: 'NORMAL' }
    ],
    safeZones: [
      {
        id: 'z2',
        type: 'CIRCLE',
        points: [{ lat: 34.0522, lng: -118.2437 }],
        radius: 800
      }
    ],
    vitals: {
      heartRate: 110,
      oxygenLevel: 99,
      stressLevel: 65,
      batteryLevel: 82,
      lastSync: new Date()
    },
    status: ThreatLevel.WARNING,
    notes: 'High heart rate correlates with sensory overload.',
    noteHistory: [
      { id: 'n3', timestamp: new Date(Date.now() - 3600000), content: 'Sensory overload triggered by loud noises at park.', author: 'Sarah (Mom)' }
    ],
    device: {
      deviceId: 'GW-KIDS-221',
      modelName: 'Guardian Scout',
      firmwareVersion: 'v3.0.0',
      connectionStatus: 'CONNECTED',
      signalStrength: 'MODERATE',
      lastPairDate: new Date('2024-01-10')
    }
  },
  {
    id: 'p3',
    name: 'Grandpa Art',
    age: 82,
    condition: 'Dementia',
    photoUrl: 'https://picsum.photos/200/200?random=3',
    location: { lat: 34.0600, lng: -118.2500 }, // Outside safe zone
    locationHistory: [
      { lat: 34.0550, lng: -118.2480, timestamp: twoHoursAgo, type: 'NORMAL' },
      { lat: 34.0580, lng: -118.2490, timestamp: oneHourAgo, type: 'GEOFENCE_BREACH' },
      { lat: 34.0600, lng: -118.2500, timestamp: now, type: 'SOS' }
    ],
    safeZones: [
      {
        id: 'z3',
        type: 'CIRCLE',
        points: [{ lat: 34.0522, lng: -118.2437 }],
        radius: 600
      }
    ],
    vitals: {
      heartRate: 88,
      oxygenLevel: 94,
      stressLevel: 40,
      batteryLevel: 15,
      lastSync: new Date()
    },
    status: ThreatLevel.DANGER,
    notes: 'Requires medication at 2 PM.',
    noteHistory: [],
    device: {
      deviceId: 'GH-X2-9901',
      modelName: 'Guardian Halo Pro',
      firmwareVersion: 'v1.1.2',
      connectionStatus: 'DISCONNECTED',
      signalStrength: 'WEAK',
      lastPairDate: new Date('2023-12-05')
    }
  }
];

export const MOCK_ALERTS: Alert[] = [
  {
    id: 'a1',
    patientId: 'p2',
    type: 'VITALS',
    message: 'Timmy: Elevated Heart Rate (110 BPM)',
    timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 mins ago
    severity: ThreatLevel.WARNING,
    read: false,
  },
  {
    id: 'a2',
    patientId: 'p3',
    type: 'GEOFENCE',
    message: 'Grandpa Art: Exited Safe Zone (North Boundary)',
    timestamp: new Date(Date.now() - 1000 * 60 * 2), // 2 mins ago
    severity: ThreatLevel.DANGER,
    read: false,
  }
];

export const THEME_COLORS = {
  bg: '#0A0E14',
  safe: '#00A3FF',
  warning: '#FFD600',
  danger: '#FF0000',
  textSecondary: '#9CA3AF',
};

// SVG Icon Helpers
export const Icons = {
  HerculesLogo: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
      {/* Abstract H logo with wave */}
      <path d="M5 3h4v8.5c2 1 4-1 6 0V3h4v18h-4v-7.5c-2-1-4 1-6 0V21H5V3z" />
    </svg>
  ),
  Heart: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
  ),
  Activity: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
  ),
  MapPin: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
  ),
  Bell: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
  ),
  Brain: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>
  ),
  Battery: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="16" height="10" x="2" y="7" rx="2" ry="2"/><line x1="22" x2="22" y1="11" y2="13"/></svg>
  ),
  Shield: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
  ),
  User: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
  ),
  Clipboard: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
  ),
  Send: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
  ),
  Plus: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M5 12h14"/><path d="M12 5v14"/></svg>
  ),
  Trash: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
  ),
  Hexagon: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
  ),
  Circle: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><circle cx="12" cy="12" r="10"/></svg>
  ),
  History: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
  ),
  Calendar: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
  ),
  Filter: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
  ),
  Watch: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><rect width="16" height="13" x="4" y="5.5" rx="2" /><path d="M8 2v3.5" /><path d="M16 2v3.5" /><path d="M8 18.5V22" /><path d="M16 18.5V22" /></svg>
  ),
  Signal: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 20V4"/></svg>
  ),
  Bluetooth: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="m7 7 10 10-5 5V2l5 5L7 17"/></svg>
  ),
  Refresh: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
  ),
  Settings: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}><path d="M12.22 2h-.44a2 2 0 0 1-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.74v-.47a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
  ),
  Google: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  ),
  Apple: (props: any) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.74.79 0 1.86-.71 3.48-.68 1.57.05 2.8.47 3.53 1.55-3.1 1.88-2.6 5.86.35 7.15-.65 1.58-1.52 3.09-2.44 4.21M12.03 5.39c.27-1.7 1.45-3.04 2.89-3.23.47 2.05-1.55 3.93-2.89 3.23z"/>
    </svg>
  )
};
