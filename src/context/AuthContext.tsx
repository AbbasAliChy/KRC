import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserRole } from '../types';
import { dataService } from '../services/dataService';
import {
  auth,
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  resetPassword,
  changePasswordWithReauth,
  logOutFirebase,
  ensureAdminRecord,
  getFriendlyErrorMessage,
} from '../lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

interface AuthContextType {
  currentUser: UserProfile | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  isFirebaseAuthenticated: boolean;
  isAuthLoading: boolean;
  firebaseUser: FirebaseUser | null;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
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

const SUPER_ADMIN_EMAIL = 'abbasalictg01815@gmail.com';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Listen strictly to Firebase Auth state for real session management (never trust localStorage alone)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser && fbUser.email) {
        const isMasterAdmin =
          fbUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() &&
          fbUser.emailVerified === true;

        try {
          if (isMasterAdmin) {
            await ensureAdminRecord(fbUser.uid, fbUser.email);
          }

          // Always resolve member document keyed by fbUser.uid
          let cloudProfile = await dataService.fetchMemberFromCloud(fbUser.uid);

          if (cloudProfile) {
            if (isMasterAdmin && (cloudProfile.role !== 'super_admin' || cloudProfile.status !== 'Active')) {
              cloudProfile = await dataService.updateMemberProfile(
                {
                  id: fbUser.uid,
                  role: 'super_admin',
                  status: 'Active',
                  designation: 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন',
                  designationEn: 'System Developer & Super Admin',
                },
                'super_admin',
                fbUser.uid
              );
            }
            setCurrentUser(cloudProfile);
          } else {
            // Auto-create cloud-backed profile bound strictly to fbUser.uid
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
              isVerifiedMasterAdmin: isMasterAdmin,
            });
            setCurrentUser(newProfile);
          }
        } catch (err) {
          console.error('Failed to sync authenticated profile:', err);
          // Fallback to UID-matched cached record only while fbUser session is verified
          const cached = dataService.getMemberById(fbUser.uid);
          setCurrentUser(cached || null);
        }
      } else {
        setCurrentUser(null);
      }

      setIsAuthLoading(false);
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
      return { success: false, error: getFriendlyErrorMessage(err, 'গুগল সাইন-ইন ব্যর্থ হয়েছে।') };
    }
  };

  const login = async (identifier: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    const cleanId = identifier.trim();

    if (!cleanId) {
      return {
        success: false,
        error: 'অনুগ্রহ করে ইমেইল ঠিকানা বা সদস্য আইডি লিখুন।',
      };
    }

    if (!password) {
      return {
        success: false,
        error: 'অনুগ্রহ করে পাসওয়ার্ড লিখুন।',
      };
    }

    let targetEmail = cleanId;
    if (!cleanId.includes('@')) {
      const member = dataService.getMemberById(cleanId);
      if (member && member.email) {
        targetEmail = member.email;
      } else {
        return {
          success: false,
          error: 'অনুগ্রহ করে আপনার নিবন্ধিত ইমেইল ঠিকানা দিয়ে লগইন করুন।',
        };
      }
    }

    try {
      await signInWithEmail(targetEmail, password);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('user-not-found')) {
        return { success: false, error: 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে প্রথমে রেজিস্টার করুন।' };
      }
      return { success: false, error: getFriendlyErrorMessage(err, 'লগইন ব্যর্থ হয়েছে।') };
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
      return { success: false, error: getFriendlyErrorMessage(err, 'পাসওয়ার্ড রিসেট লিংক পাঠাতে ব্যর্থ।') };
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!currentPassword || !newPassword) {
      return { success: false, error: 'বর্তমান ও নতুন পাসওয়ার্ড দিন।' };
    }
    if (newPassword.length < 6) {
      return { success: false, error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' };
    }
    try {
      await changePasswordWithReauth(currentPassword, newPassword);
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: getFriendlyErrorMessage(err, 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।') };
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

    const fbUser = await registerWithEmail(data.email, data.password, data.fullName);

    const newMember = await dataService.registerMember({
      ...data,
      id: fbUser.uid,
    });

    setCurrentUser(newMember);
    return newMember;
  };

  const logout = async () => {
    await logOutFirebase();
    setCurrentUser(null);
  };

  const updateCurrentUserProfile = async (data: Partial<UserProfile>) => {
    if (!currentUser || !firebaseUser) return;
    // Strip protected fields from self-edits
    const {
      role: _r,
      status: _s,
      memberId: _m,
      id: _i,
      email: _e,
      ...safeUpdates
    } = data;

    const updated = await dataService.updateMemberProfile(
      { id: firebaseUser.uid, ...safeUpdates },
      currentUser.role,
      firebaseUser.uid
    );
    setCurrentUser(updated);
  };

  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!currentUser || !firebaseUser) {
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
        isAuthenticated: Boolean(currentUser && firebaseUser),
        isFirebaseAuthenticated: Boolean(firebaseUser),
        isAuthLoading,
        firebaseUser,
        login,
        loginWithGoogle,
        sendPasswordReset,
        changePassword,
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
