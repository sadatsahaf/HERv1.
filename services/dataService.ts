import { db } from '../firebaseConfig';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import {
  Alert,
  DataError,
  DataErrorCode,
  MonitoredIndividual,
  Note,
  UserSettings,
} from '../types';

const DEFAULT_SETTINGS: UserSettings = {
  notifications: true,
  emailReports: true,
  locationHistory: true,
  darkMode: true,
  units: 'metric',
};

const NOTE_HISTORY_MAX = 200;

const convertTimestamps = (data: unknown): unknown => {
  if (data instanceof Timestamp) return data.toDate();
  if (Array.isArray(data)) return data.map(convertTimestamps);
  if (typeof data === 'object' && data !== null) {
    const newObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(data)) {
      newObj[key] = convertTimestamps(val);
    }
    return newObj;
  }
  return data;
};

function mapFirestoreCode(rawCode?: string): DataErrorCode {
  switch (rawCode) {
    case 'permission-denied':
      return 'permission-denied';
    case 'unavailable':
      return 'unavailable';
    case 'not-found':
      return 'not-found';
    case 'invalid-argument':
      return 'invalid-argument';
    default:
      return 'unknown';
  }
}

export function toDataError(err: unknown, fallbackMessage = 'Data operation failed'): DataError {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const e = err as { code?: string; message?: string };
    return {
      code: mapFirestoreCode(e.code),
      message: e.message || fallbackMessage,
      cause: err,
    };
  }
  return {
    code: 'unknown',
    message: err instanceof Error ? err.message : fallbackMessage,
    cause: err,
  };
}

export const dataService = {
  subscribeToPatients: (
    circleId: string,
    onData: (data: MonitoredIndividual[]) => void,
    onError: (err: DataError) => void
  ): Unsubscribe => {
    const ref = collection(db, 'circles', circleId, 'patients');
    return onSnapshot(
      ref,
      (snapshot) => {
        const patients = snapshot.docs.map((d) => ({
          id: d.id,
          ...(convertTimestamps(d.data()) as Record<string, unknown>),
        })) as MonitoredIndividual[];
        onData(patients);
      },
      (err) => {
        onError(toDataError(err, 'Failed to subscribe to patients'));
      }
    );
  },

  subscribeToAlerts: (
    circleId: string,
    onData: (data: Alert[]) => void,
    onError: (err: DataError) => void
  ): Unsubscribe => {
    const ref = collection(db, 'circles', circleId, 'alerts');
    const q = query(ref, orderBy('timestamp', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const alerts = snapshot.docs.map((d) => ({
          id: d.id,
          ...(convertTimestamps(d.data()) as Record<string, unknown>),
        })) as Alert[];
        onData(alerts);
      },
      (err) => {
        onError(toDataError(err, 'Failed to subscribe to alerts'));
      }
    );
  },

  updatePatient: async (circleId: string, patient: MonitoredIndividual): Promise<void> => {
    const ref = doc(db, 'circles', circleId, 'patients', patient.id);
    try {
      await updateDoc(ref, {
        safeZones: patient.safeZones,
        notes: patient.notes,
        noteHistory: (patient.noteHistory ?? []).slice(-NOTE_HISTORY_MAX),
      });
    } catch (err) {
      throw toDataError(err, 'Failed to update patient');
    }
  },

  addNote: async (circleId: string, patientId: string, note: Note): Promise<void> => {
    const ref = doc(db, 'circles', circleId, 'patients', patientId);
    try {
      const snap = await getDoc(ref);
      const existing = snap.exists()
        ? ((convertTimestamps(snap.data()) as { noteHistory?: Note[] }).noteHistory ?? [])
        : [];
      const updatedHistory = [...existing, note].slice(-NOTE_HISTORY_MAX);
      await updateDoc(ref, {
        noteHistory: updatedHistory,
      });
    } catch (err) {
      throw toDataError(err, 'Failed to add note');
    }
  },

  markAlertRead: async (circleId: string, alertId: string): Promise<void> => {
    const ref = doc(db, 'circles', circleId, 'alerts', alertId);
    try {
      await updateDoc(ref, { read: true });
    } catch (err) {
      throw toDataError(err, 'Failed to mark alert read');
    }
  },

  getSettings: async (uid: string): Promise<UserSettings> => {
    const ref = doc(db, 'users', uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) return { ...DEFAULT_SETTINGS };
      const data = snap.data() as { settings?: Partial<UserSettings> };
      return { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) };
    } catch (err) {
      throw toDataError(err, 'Failed to load settings');
    }
  },

  saveSettings: async (uid: string, settings: UserSettings): Promise<void> => {
    const ref = doc(db, 'users', uid);
    try {
      await updateDoc(ref, { settings });
    } catch (err) {
      throw toDataError(err, 'Failed to save settings');
    }
  },
};
