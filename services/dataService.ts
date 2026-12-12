
import { db } from '../firebaseConfig';
import { 
  collection, doc, onSnapshot, updateDoc, setDoc, 
  query, orderBy, writeBatch, Timestamp 
} from 'firebase/firestore';
import { MonitoredIndividual, Alert } from '../types';
import { INITIAL_PATIENTS, MOCK_ALERTS } from '../constants';

// Helper to convert Firestore Timestamp to JS Date
const convertTimestamps = (data: any): any => {
  if (data instanceof Timestamp) return data.toDate();
  if (Array.isArray(data)) return data.map(convertTimestamps);
  if (typeof data === 'object' && data !== null) {
    const newObj: any = {};
    for (const key in data) {
      newObj[key] = convertTimestamps(data[key]);
    }
    return newObj;
  }
  return data;
};

// Defined outside to allow usage within dataService methods without circular reference issues
const seedData = async (userId: string) => {
  const batch = writeBatch(db);
  
  // Seed Patients
  INITIAL_PATIENTS.forEach(p => {
    const ref = doc(db, `users/${userId}/patients/${p.id}`);
    batch.set(ref, p);
  });

  // Seed Alerts
  MOCK_ALERTS.forEach(a => {
    const ref = doc(db, `users/${userId}/alerts/${a.id}`);
    batch.set(ref, a);
  });

  await batch.commit();
  console.log("Seeded initial data for user:", userId);
};

export const dataService = {
  // Subscribe to Patients
  subscribeToPatients: (userId: string, onUpdate: (data: MonitoredIndividual[]) => void) => {
    const ref = collection(db, `users/${userId}/patients`);
    // Listen for real-time updates
    return onSnapshot(ref, (snapshot) => {
      const patients = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...convertTimestamps(doc.data()) 
      })) as MonitoredIndividual[];
      
      // If empty, seed data (for demo purposes for new users)
      if (patients.length === 0 && !snapshot.metadata.fromCache) {
        seedData(userId);
      } else {
        onUpdate(patients);
      }
    });
  },

  // Subscribe to Alerts
  subscribeToAlerts: (userId: string, onUpdate: (data: Alert[]) => void) => {
    const ref = collection(db, `users/${userId}/alerts`);
    // Basic query. Note: Firestore requires an index for compound queries or sorting 
    // if using multiple fields. 'timestamp' sort might require an index creation in console.
    // If it fails initially, check console for index creation link.
    const q = query(ref, orderBy('timestamp', 'desc')); 
    
    return onSnapshot(q, (snapshot) => {
      const alerts = snapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...convertTimestamps(doc.data()) 
      })) as Alert[];
      onUpdate(alerts);
    }, (error) => {
      console.warn("Firestore Query Error (Likely missing index):", error);
      // Fallback: fetch without sort if index is missing
      onSnapshot(ref, (snap) => {
        const unsorted = snap.docs.map(doc => ({ id: doc.id, ...convertTimestamps(doc.data()) })) as Alert[];
        onUpdate(unsorted.sort((a,b) => b.timestamp.getTime() - a.timestamp.getTime()));
      });
    });
  },

  // Update Patient Data
  updatePatient: async (userId: string, patient: MonitoredIndividual) => {
    const ref = doc(db, `users/${userId}/patients/${patient.id}`);
    await setDoc(ref, patient, { merge: true });
  },

  // Mark Alert Read
  markAlertRead: async (userId: string, alertId: string) => {
    const ref = doc(db, `users/${userId}/alerts/${alertId}`);
    await updateDoc(ref, { read: true });
  },

  // Create New Alert
  createAlert: async (userId: string, alert: Alert) => {
    const ref = doc(db, `users/${userId}/alerts/${alert.id}`);
    await setDoc(ref, alert);
  },

  // Seed Initial Data for New Users
  seedData
};