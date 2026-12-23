import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  User as FirebaseUser,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, getDocFromServer, setDoc } from 'firebase/firestore';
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
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', errInfo.operationType, errInfo.path, errInfo.error);
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Extracts a safe, human-readable message without exposing serialized auth metadata or raw traces to UI.
 */
export function getFriendlyErrorMessage(
  err: unknown,
  fallbackBn = 'অপারেশনটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
  isBn = true
): string {
  const raw = err instanceof Error ? err.message : String(err || '');

  // Check if error is serialized FirestoreErrorInfo JSON
  if (raw.startsWith('{') && raw.includes('"operationType"')) {
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      const inner = (parsed.error || '').toLowerCase();
      if (inner.includes('permission-denied') || inner.includes('insufficient permissions')) {
        return isBn
          ? 'অনুমতি নেই: এই কাজটি করার জন্য আপনার অনুমোদিত অনুমতি বা ভেরিফাইড অ্যাকাউন্ট প্রয়োজন।'
          : 'Permission denied: You do not have sufficient privileges for this action.';
      }
      if (inner.includes('unavailable') || inner.includes('offline')) {
        return isBn
          ? 'নেটওয়ার্ক ত্রুটি: সার্ভারে সংযোগ স্থাপন করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।'
          : 'Network error: Unable to reach the cloud database.';
      }
    } catch {
      // Ignore JSON parse fallback
    }
    return fallbackBn;
  }

  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return isBn
      ? 'অনুমতি নেই: এই কাজটি করার জন্য আপনার প্রয়োজনীয় অনুমতি নেই।'
      : 'Permission denied: Insufficient privileges.';
  }
  if (
    lower.includes('invalid-credential') ||
    lower.includes('wrong-password') ||
    lower.includes('user-not-found')
  ) {
    return isBn ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' : 'Invalid email or password.';
  }
  if (lower.includes('already-exists')) {
    return isBn
      ? 'এই তথ্যটি ইতিমধ্যে নিবন্ধিত রয়েছে। অনুগ্রহ করে ভিন্ন তথ্য ব্যবহার করুন।'
      : 'This record already exists.';
  }
  if (lower.includes('user-disabled')) {
    return isBn ? 'এই অ্যাকাউন্টটি সাময়িকভাবে নিষ্ক্রিয় করা হয়েছে।' : 'This account has been disabled.';
  }
  if (lower.includes('too-many-requests') || lower.includes('resource-exhausted')) {
    return isBn ? 'অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।' : 'Too many attempts. Please try again later.';
  }
  if (lower.includes('network-request-failed')) {
    return isBn ? 'ইন্টারনেট সংযোগ বিচ্ছিন্ন। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।' : 'Network request failed. Check your connection.';
  }
  if (lower.includes('requires-recent-login')) {
    return isBn
      ? 'নিরাপত্তার স্বার্থে অনুগ্রহ করে লগআউট করে পুনরায় লগইন করার পর পাসওয়ার্ড পরিবর্তন করুন।'
      : 'Please sign in again before updating your password.';
  }

  return raw || fallbackBn;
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
      errorMessage: 'Network is offline.',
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
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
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
  if (userCredential.user && !userCredential.user.emailVerified) {
    try {
      await sendEmailVerification(userCredential.user);
    } catch (e) {
      console.warn('Verification email could not be sent:', e);
    }
  }
  return userCredential.user;
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function changePasswordWithReauth(currentPass: string, newPass: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('পাসওয়ার্ড পরিবর্তনের জন্য অনুগ্রহ করে প্রথমে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।');
  }
  const hasPasswordProvider = user.providerData.some(p => p.providerId === 'password');
  if (!hasPasswordProvider) {
    throw new Error('আপনি Google অ্যাকাউন্ট দিয়ে লগইন করেছেন। Google অ্যাকাউন্টের পাসওয়ার্ড Google সেটিংস থেকে পরিবর্তন করুন।');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPass);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPass);
}

export async function logOutFirebase(): Promise<void> {
  await fbSignOut(auth);
}

export async function ensureAdminRecord(
  uid: string,
  email: string,
  role: 'admin' | 'super_admin' = 'super_admin'
): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const adminRef = doc(db, 'admins', uid);
    const snap = await getDoc(adminRef);
    if (snap.exists()) {
      const data = snap.data() as { role?: string; email?: string; uid?: string };
      if (data.uid === uid && data.role === role && data.email === normalizedEmail) {
        return true;
      }
    }
    await setDoc(adminRef, {
      uid,
      email: normalizedEmail,
      role,
      updatedAt: new Date().toISOString().slice(0, 50),
    });
    return true;
  } catch (e) {
    console.warn('Could not sync admin record in Firestore:', e);
    return false;
  }
}
