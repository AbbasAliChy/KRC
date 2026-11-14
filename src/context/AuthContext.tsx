import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserRole } from '../types';
import { dataService } from '../services/dataService';
import {
  auth,
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  resetPassword,
  logOutFirebase,
  ensureAdminRecord,
} from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

interface AuthContextType {
  currentUser: UserProfile | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  isFirebaseAuthenticated: boolean;
  isDemoMode: boolean;
  firebaseUser: FirebaseUser | null;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoUser: (role: UserRole) => void;
  register: (data: {
    fullName: string;
    fullNameEn: string;
    mobile: string;
    email: string;
    address: string;
    addressEn: string;
    dateOfBirth?: string;
    avatarUrl?: string;
    proposedMemberId?: string;
    password?: string;
  }) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateCurrentUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'krc_current_user_id';
const SUPER_ADMIN_EMAIL = 'abbasalictg01815@gmail.com';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const savedId = localStorage.getItem(CURRENT_USER_KEY);
    if (savedId) {
      const user = dataService.getMemberById(savedId);
      if (user) return user;
    }
    return null;
  });

  // Listen to Firebase Auth state for real session management
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser && fbUser.email) {
        const isMasterAdmin = fbUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

        // 1. If super admin, ensure /admins/{uid} doc exists for Firestore rules
        if (isMasterAdmin) {
          await ensureAdminRecord(fbUser.uid, fbUser.email);
        }

        // 2. Look up member profile by UID or email
        let existing: UserProfile | undefined =
          dataService.getMemberById(fbUser.uid) || dataService.getMemberByEmail(fbUser.email);
        if (!existing) {
          existing = (await dataService.fetchMemberFromCloud(fbUser.uid)) || undefined;
        }

        if (existing) {
          if (isMasterAdmin) {
            existing.role = 'super_admin';
            existing.status = 'Active';
            existing.designation = 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন';
            existing.designationEn = 'System Developer & Super Admin';
            await dataService.updateMemberProfile({
              id: existing.id,
              role: 'super_admin',
              status: 'Active',
              designation: existing.designation,
              designationEn: existing.designationEn,
            });
          }
          setCurrentUser(existing);
          localStorage.setItem(CURRENT_USER_KEY, existing.id);
        } else {
          // Auto-create cloud-backed profile for newly authenticated Firebase user
          const newProfile = await dataService.registerMember({
            id: fbUser.uid,
            fullName: isMasterAdmin
              ? (fbUser.displayName || 'ইঞ্জিনিয়ার আব্বাস আলী')
              : (fbUser.displayName || 'কাঞ্চনা ক্লাব সদস্য'),
            fullNameEn: isMasterAdmin
              ? (fbUser.displayName || 'Engr. Abbas Ali')
              : (fbUser.displayName || 'KRC Member'),
            email: fbUser.email,
            mobile: fbUser.phoneNumber || '01815-000000',
            address: 'কাঞ্চনা, সাতকানিয়া, চট্টগ্রাম',
            addressEn: 'Kanchana, Satkania, Chittagong',
            avatarUrl: fbUser.photoURL || undefined,
            proposedMemberId: isMasterAdmin ? 'KRC-DEV-001' : undefined,
          });

          if (isMasterAdmin) {
            newProfile.role = 'super_admin';
            newProfile.status = 'Active';
            newProfile.designation = 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন';
            newProfile.designationEn = 'System Developer & Super Admin';
            await dataService.updateMemberProfile({
              id: newProfile.id,
              role: 'super_admin',
              status: 'Active',
              designation: newProfile.designation,
              designationEn: newProfile.designationEn,
            });
          }

          setCurrentUser(newProfile);
          localStorage.setItem(CURRENT_USER_KEY, newProfile.id);
        }
      } else {
        // If logged out from Firebase
        if (localStorage.getItem(CURRENT_USER_KEY)) {
          // If there was an active Firebase session that ended, clear it
          setCurrentUser(null);
          localStorage.removeItem(CURRENT_USER_KEY);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const currentRole: UserRole = currentUser ? currentUser.role : 'guest';

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const fbUser = await signInWithGoogle();
      if (!fbUser) {
        return { success: false, error: 'গুগল সাইন-ইন বাতিল করা হয়েছে।' };
      }
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'গুগল সাইন-ইন ব্যর্থ হয়েছে';
      return { success: false, error: msg };
    }
  };

  const login = async (identifier: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    const cleanId = identifier.trim();

    if (!cleanId) {
      return {
        success: false,
        error: 'অনুগ্রহ করে সদস্য আইডি বা ইমেইল লিখুন।',
      };
    }

    if (!password) {
      return {
        success: false,
        error: 'অনুগ্রহ করে পাসওয়ার্ড লিখুন।',
      };
    }

    // Determine target email
    let targetEmail = cleanId;
    if (!cleanId.includes('@')) {
      const member = dataService.getMemberById(cleanId);
      if (member && member.email) {
        targetEmail = member.email;
      } else {
        return {
          success: false,
          error: `"${cleanId}" আইডি সম্পর্কিত কোনো ইমেইল পাওয়া যায়নি। অনুগ্রহ করে সরাসরি ইমেইল দিয়ে লগইন করুন।`,
        };
      }
    }

    try {
      await signInWithEmail(targetEmail, password);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        return { success: false, error: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' };
      }
      if (msg.includes('user-not-found')) {
        return { success: false, error: 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে প্রথমে রেজিস্টার করুন।' };
      }
      if (msg.includes('too-many-requests')) {
        return { success: false, error: 'অতিরিক্ত ব্যর্থ চেষ্টার কারণে অ্যাকাউন্ট সাময়িকভাবে লক হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।' };
      }
      if (msg.includes('network-request-failed')) {
        return { success: false, error: 'ইন্টারনেট সংযোগ বিচ্ছিন্ন। সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।' };
      }
      return { success: false, error: `লগইন ব্যর্থ হয়েছে: ${msg}` };
    }
  };

  const sendPasswordReset = async (email: string): Promise<{ success: boolean; error?: string }> => {
    const clean = email.trim();
    if (!clean || !clean.includes('@')) {
      return { success: false, error: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' };
    }

    try {
      await resetPassword(clean);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('user-not-found')) {
        return { success: false, error: 'এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট খোলা নেই।' };
      }
      if (msg.includes('invalid-email')) {
        return { success: false, error: 'ইমেইল ঠিকানার ফরম্যাট সঠিক নয়।' };
      }
      return { success: false, error: `পাসওয়ার্ড রিসেট লিংক পাঠাতে ব্যর্থ: ${msg}` };
    }
  };

  const register = async (data: {
    fullName: string;
    fullNameEn: string;
    mobile: string;
    email: string;
    address: string;
    addressEn: string;
    dateOfBirth?: string;
    avatarUrl?: string;
    proposedMemberId?: string;
    password?: string;
  }): Promise<UserProfile> => {
    if (!data.email || !data.password) {
      throw new Error('রেজিস্ট্রেশনের জন্য বৈধ ইমেইল ও পাসওয়ার্ড আবশ্যক।');
    }

    // 1. Create real Firebase Auth user account
    const fbUser = await registerWithEmail(data.email, data.password, data.fullName);

    // 2. Register profile in Firestore with matched UID
    const newMember = await dataService.registerMember({
      ...data,
      id: fbUser.uid,
    });

    setCurrentUser(newMember);
    localStorage.setItem(CURRENT_USER_KEY, newMember.id);
    return newMember;
  };

  const loginAsDemoUser = (role: UserRole) => {
    // Isolated client preview only, cannot impersonate super_admin in production cloud writes
    const members = dataService.getMembersSync();
    let target = members.find(m => m.role === role);

    if (!target) {
      if (role === 'guest') {
        setCurrentUser(null);
        localStorage.removeItem(CURRENT_USER_KEY);
        return;
      }
      target = members[0];
    }

    setCurrentUser(target);
    localStorage.setItem(CURRENT_USER_KEY, target.id);
  };

  const logout = async () => {
    await logOutFirebase();
    setCurrentUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
  };

  const updateCurrentUserProfile = async (data: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      const updated = await dataService.updateMemberProfile(
        { id: currentUser.id, ...data },
        currentUser.role,
        currentUser.id
      );
      if (updated) {
        setCurrentUser(updated);
      }
    } catch (err: unknown) {
      console.error('Update failed:', err);
      throw err;
    }
  };

  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!currentUser) {
      return allowedRoles.includes('guest');
    }
    if (currentUser.status !== 'Active' && !allowedRoles.includes('guest')) {
      return false;
    }
    if (currentUser.role === 'super_admin') {
      return true;
    }
    if (currentUser.role === 'admin' && !allowedRoles.includes('super_admin')) {
      return true;
    }
    return allowedRoles.includes(currentUser.role);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentRole,
        isAuthenticated: Boolean(currentUser),
        isFirebaseAuthenticated: Boolean(firebaseUser),
        isDemoMode: !firebaseUser,
        firebaseUser,
        login,
        loginWithGoogle,
        sendPasswordReset,
        loginAsDemoUser,
        register,
        logout,
        updateCurrentUserProfile,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
