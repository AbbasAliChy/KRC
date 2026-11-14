import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, setDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase SDK with applet config
export const app = initializeApp(firebaseConfig);

// CRITICAL: Must use firestoreDatabaseId
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Auth instance
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface DetailedDiagnosticResult {
  isConfigured: boolean;
  isOnline: boolean;
  isAuthAvailable: boolean;
  isFirestoreConnected: boolean;
  isPermissionDenied: boolean;
  latencyMs: number;
  projectId: string;
  databaseId: string;
  statusText: string;
  errorMessage?: string;
}

/**
 * Detailed connectivity diagnostic that strictly differentiates:
 * 1. Configured state
 * 2. Auth service state
 * 3. Network availability
 * 4. Firestore connection success
 * 5. Security rule denial (Permission Denied)
 */
export async function diagnoseFirebaseConnection(): Promise<DetailedDiagnosticResult> {
  const start = performance.now();
  const isConfigured = Boolean(firebaseConfig.projectId && firebaseConfig.apiKey && firebaseConfig.firestoreDatabaseId);
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const isAuthAvailable = Boolean(auth && auth.app);

  if (!isConfigured) {
    return {
      isConfigured: false,
      isOnline,
      isAuthAvailable,
      isFirestoreConnected: false,
      isPermissionDenied: false,
      latencyMs: 0,
      projectId: firebaseConfig.projectId || 'unknown',
      databaseId: firebaseConfig.firestoreDatabaseId || 'unknown',
      statusText: 'Firebase কনফিগারেশন অনুপস্থিত বা অসম্পূর্ণ।',
      errorMessage: 'Missing project ID, API key, or firestore database ID.',
    };
  }

  if (!isOnline) {
    return {
      isConfigured: true,
      isOnline: false,
      isAuthAvailable,
      isFirestoreConnected: false,
      isPermissionDenied: false,
      latencyMs: 0,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
      statusText: 'ডিভাইসটি বর্তমানে অফলাইনে রয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।',
      errorMessage: 'Network is offline (navigator.onLine is false).',
    };
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    const latencyMs = Math.round(performance.now() - start);
    return {
      isConfigured: true,
      isOnline: true,
      isAuthAvailable,
      isFirestoreConnected: true,
      isPermissionDenied: false,
      latencyMs,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
      statusText: `ফায়ারবেস ফায়ারস্টোর ও অথেনটিকেশন ক্লাউডে সফলভাবে সংযুক্ত (${latencyMs}ms)।`,
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - start);
    const msg = error instanceof Error ? error.message : String(error);

    // Permission denied: Cloud database reachable, but security rules rejected operation
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return {
        isConfigured: true,
        isOnline: true,
        isAuthAvailable,
        isFirestoreConnected: false,
        isPermissionDenied: true,
        latencyMs,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        statusText: 'ফায়ারস্টোর সার্ভার সচল, তবে অ্যাক্সেস রুল অনুযায়ী অনুমতি মেলেনি (Permission Denied)।',
        errorMessage: msg,
      };
    }

    // Offline / client connection failure
    if (msg.includes('the client is offline') || msg.includes('unavailable') || msg.includes('failed-precondition')) {
      return {
        isConfigured: true,
        isOnline: false,
        isAuthAvailable,
        isFirestoreConnected: false,
        isPermissionDenied: false,
        latencyMs,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        statusText: 'ফায়ারস্টোর ক্লায়েন্ট অফলাইনে রয়েছে বা সার্ভারের সাথে সংযোগ স্থাপন করতে পারেনি।',
        errorMessage: msg,
      };
    }

    // Document not found is normal for fresh test doc and means server answered!
    if (msg.includes('not-found') || msg.includes('No document to update')) {
      return {
        isConfigured: true,
        isOnline: true,
        isAuthAvailable,
        isFirestoreConnected: true,
        isPermissionDenied: false,
        latencyMs,
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
        statusText: `ফায়ারবেস ফায়ারস্টোর সফলভাবে সংযুক্ত (${latencyMs}ms)।`,
      };
    }

    return {
      isConfigured: true,
      isOnline: true,
      isAuthAvailable,
      isFirestoreConnected: false,
      isPermissionDenied: false,
      latencyMs,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId,
      statusText: 'ফায়ারবেস সংযোগে অপ্রত্যাশিত ত্রুটি ঘটেছে।',
      errorMessage: msg,
    };
  }
}

export async function testConnection(): Promise<boolean> {
  const result = await diagnoseFirebaseConnection();
  return result.isFirestoreConnected;
}

// ==========================================
// REAL FIREBASE AUTHENTICATION FUNCTIONS
// ==========================================

export async function signInWithGoogle(): Promise<FirebaseUser | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Google Sign In failed:', error);
    throw error;
  }
}

export async function signInWithEmail(email: string, pass: string): Promise<FirebaseUser> {
  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), pass);
  return userCredential.user;
}

export async function registerWithEmail(
  email: string,
  pass: string,
  displayName?: string
): Promise<FirebaseUser> {
  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  if (displayName && userCredential.user) {
    try {
      await updateProfile(userCredential.user, { displayName });
    } catch (e) {
      console.warn('Could not update display name:', e);
    }
  }
  return userCredential.user;
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logOutFirebase(): Promise<void> {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
}

export async function ensureAdminRecord(uid: string, email: string): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: email.toLowerCase(),
      role: 'super_admin',
      updatedAt: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('Could not set admin record in Firestore:', e);
  }
}
