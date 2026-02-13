import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  OAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  UserCredential
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { UserProfile, UserRole } from '../types';

// Workaround: Derive User type from UserCredential as direct export might be missing in some environments
type User = UserCredential['user'];

const googleProvider = new GoogleAuthProvider();
const appleProvider = new OAuthProvider('apple.com');

export const authService = {
  // Social Auth
  signInWithGoogle: async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      throw error;
    }
  },

  signInWithApple: async () => {
    try {
      const result = await signInWithPopup(auth, appleProvider);
      return result.user;
    } catch (error) {
      console.error("Apple Sign-In Error:", error);
      throw error;
    }
  },

  // Email Auth
  register: async (email: string, pass: string) => {
    return (await createUserWithEmailAndPassword(auth, email, pass)).user;
  },

  login: async (email: string, pass: string) => {
    return (await signInWithEmailAndPassword(auth, email, pass)).user;
  },

  logout: async () => {
    await signOut(auth);
  },

  // User Profile Management
  getUserProfile: async (uid: string): Promise<UserProfile | null> => {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  },

  createUserProfile: async (user: User, role: UserRole = 'GUARDIAN') => {
    const userProfile: UserProfile = {
      id: user.uid,
      name: user.displayName || user.email?.split('@')[0] || 'User',
      email: user.email || '',
      avatarUrl: user.photoURL || `https://ui-avatars.com/api/?name=${user.email}&background=random`,
      plan: 'FREE',
      role: role,
      joinedDate: new Date()
    };

    // Merge true to avoid overwriting existing data if called multiple times
    await setDoc(doc(db, 'users', user.uid), userProfile, { merge: true });
    return userProfile;
  }
};