import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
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
  isSuperAdmin: boolean;
  isPendingApproval: boolean;
  isAuthLoading: boolean;
  firebaseUser: FirebaseUser | null;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ success: boolean; error?: string; isPending?: boolean }>;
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
  const emailSignupInProgressRef = useRef<boolean>(false);

  // Listen strictly to Firebase Auth state for real session management
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser && fbUser.email) {
        const isMasterAdmin =
          fbUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() &&
          fbUser.emailVerified === true;

        try {
          if (isMasterAdmin) {
            await ensureAdminRecord(fbUser.uid, fbUser.email, 'super_admin');
          }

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
            await dataService.ensureMemberIdIndex(cloudProfile);
            setCurrentUser(cloudProfile);
          } else if (!emailSignupInProgressRef.current) {
            // New Google / Email user without profile doc yet:
            // Non-master users ALWAYS start as status: 'Pending', role: 'guest' until Admin approval.
            const newProfile = await dataService.registerMember({
              id: fbUser.uid,
              fullName: isMasterAdmin
                ? (fbUser.displayName || 'ইঞ্জিনিয়ার আব্বাস আলী')
                : (fbUser.displayName || 'নতুন আবেদনকারী'),
              fullNameEn: isMasterAdmin
                ? (fbUser.displayName || 'Engr. Abbas Ali')
                : (fbUser.displayName || 'New Applicant'),
              email: fbUser.email,
              mobile: fbUser.phoneNumber || '',
              address: '',
              addressEn: '',
              avatarUrl: fbUser.photoURL || undefined,
              proposedMemberId: isMasterAdmin ? 'KRC-DEV-001' : undefined,
              isVerifiedMasterAdmin: isMasterAdmin,
            });
            setCurrentUser(newProfile);
          }
        } catch (err) {
          console.error('Failed to sync authenticated profile:', err);
          const cached = dataService.getMemberById(fbUser.uid);
          setCurrentUser(cached || null);
        }
      } else {
        // Session cleared or logged out: wipe sensitive localStorage cache immediately
        dataService.clearAllLocalCache();
        setCurrentUser(null);
      }

      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const currentRole: UserRole = currentUser ? currentUser.role : 'guest';
  const isSuperAdmin = Boolean(
    currentUser &&
      firebaseUser &&
      currentUser.role === 'super_admin' &&
      currentUser.status === 'Active'
  );
  const isPendingApproval = Boolean(
    currentUser && firebaseUser && currentUser.status === 'Pending'
  );

  const loginWithGoogle = async (): Promise<{ success: boolean; error?: string; isPending?: boolean }> => {
    try {
      const fbUser = await signInWithGoogle();
      if (!fbUser) {
        return { success: false, error: 'গুগল সাইন-ইন বাতিল করা হয়েছে।' };
      }

      const isMaster =
        fbUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() &&
        fbUser.emailVerified === true;

      const existingProfile = await dataService.fetchMemberFromCloud(fbUser.uid);
      const willBePending = !isMaster && (!existingProfile || existingProfile.status === 'Pending');

      return { success: true, isPending: willBePending };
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
      const resolvedEmail = await dataService.resolveEmailByMemberId(cleanId);
      if (resolvedEmail) {
        targetEmail = resolvedEmail;
      } else {
        return {
          success: false,
          error: 'এই সদস্য আইডি খুঁজে পাওয়া যায়নি। প্রথমবার লগইন হলে আপনার নিবন্ধিত ইমেইল ঠিকানা দিয়ে সাইন ইন করুন।',
        };
      }
    }

    try {
      await signInWithEmail(targetEmail, password);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('user-not-found')) {
        return { success: false, error: 'এই অ্যাকাউন্টটি খুঁজে পাওয়া যায়নি। অনুগ্রহ করে প্রথমে রেজিস্টার করুন।' };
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

    if (data.proposedMemberId && data.proposedMemberId.trim()) {
      await dataService.allocateUniqueMemberId('__precheck__', data.proposedMemberId);
    }

    emailSignupInProgressRef.current = true;
    try {
      const fbUser = await registerWithEmail(data.email, data.password, data.fullName);

      const newMember = await dataService.registerMember({
        ...data,
        id: fbUser.uid,
      });

      setCurrentUser(newMember);
      return newMember;
    } finally {
      emailSignupInProgressRef.current = false;
    }
  };

  const logout = async () => {
    dataService.clearAllLocalCache();
    await logOutFirebase();
    dataService.clearAllLocalCache();
    setCurrentUser(null);
  };

  const updateCurrentUserProfile = async (data: Partial<UserProfile>) => {
    if (!currentUser || !firebaseUser) return;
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
        isSuperAdmin,
        isPendingApproval,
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
