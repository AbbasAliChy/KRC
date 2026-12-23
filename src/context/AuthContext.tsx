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
  authError: string | null;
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
  const [authError, setAuthError] = useState<string | null>(null);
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
          setAuthError(null);
          const adminReady = isMasterAdmin
            ? await ensureAdminRecord(fbUser.uid, fbUser.email, 'super_admin')
            : false;

          let cloudProfile = await dataService.fetchMemberFromCloud(fbUser.uid);

          if (cloudProfile) {
            if (
              isMasterAdmin &&
              adminReady &&
              (cloudProfile.role !== 'super_admin' || cloudProfile.status !== 'Active')
            ) {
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
                ? (fbUser.displayName || 'ইঞ্জিনিয়ার আব্বাস আলী')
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
              isVerifiedMasterAdmin: isMasterAdmin && adminReady,
            });
            setCurrentUser(newProfile);
          }
        } catch (err) {
          console.error('Failed to sync authenticated profile:', err);
          setAuthError(
            getFriendlyErrorMessage(
              err,
              'প্রোফাইল তথ্য সার্ভার থেকে লোড করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
            )
          );
          setCurrentUser(null);
        }
      } else {
        // Session cleared or logged out: wipe sensitive localStorage cache immediately
        dataService.clearAllLocalCache();
        setAuthError(null);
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
        return { success: false, error: 'গুগল সাইন-ইন বাতিল করা হয়েছে।' };
      }

      const isMaster =
        fbUser.email?.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() &&
        fbUser.emailVerified === true;

      const existingProfile = await dataService.fetchMemberFromCloud(fbUser.uid);
      const willBePending = !isMaster && (!existingProfile || existingProfile.status === 'Pending');

      return { success: true, isPending: willBePending };
    } catch (err: unknown) {
      return { success: false, error: getFriendlyErrorMessage(err, 'গুগল সাইন-ইন ব্যর্থ হয়েছে।') };
    }
  };

  // Email + password only. Member ID login was removed because resolving an ID to an
  // email required publicly readable member_id_index documents, which leaked emails.
  const login = async (identifier: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    const email = identifier.trim();

    if (!email) {
      return {
        success: false,
        error: 'অনুগ্রহ করে ইমেইল ঠিকানা লিখুন।',
      };
    }

    if (!email.includes('@')) {
      return {
        success: false,
        error: 'সদস্য আইডি দিয়ে লগইন আর চালু নেই। আপনার নিবন্ধিত ইমেইল ঠিকানা দিয়ে সাইন ইন করুন।',
      };
    }

    if (!password) {
      return {
        success: false,
        error: 'অনুগ্রহ করে পাসওয়ার্ড লিখুন।',
      };
    }

    try {
      await signInWithEmail(email, password);
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: getFriendlyErrorMessage(err, 'লগইন ব্যর্থ হয়েছে।') };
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
      // Avoid account enumeration by returning success if email is not registered
      if (msg.includes('user-not-found')) {
        return { success: true };
      }
      if (msg.includes('invalid-email')) {
        return { success: false, error: 'ইমেইল ঠিকানার ফরম্যাট সঠিক নয়।' };
      }
      return { success: false, error: getFriendlyErrorMessage(err, 'পাসওয়ার্ড রিসেট লিংক পাঠাতে ব্যর্থ।') };
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!currentPassword || !newPassword) {
      return { success: false, error: 'বর্তমান ও নতুন পাসওয়ার্ড দিন।' };
    }
    if (newPassword.length < 6) {
      return { success: false, error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' };
    }
    try {
      await changePasswordWithReauth(currentPassword, newPassword);
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: getFriendlyErrorMessage(err, 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।') };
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
      throw new Error('রেজিস্ট্রেশনের জন্য বৈধ ইমেইল ও পাসওয়ার্ড আবশ্যক।');
    }

    if (data.proposedMemberId && data.proposedMemberId.trim()) {
      // Validate format locally before creating Auth account; uniqueness is enforced atomically inside Firestore.
      dataService.validateProposedMemberId(data.proposedMemberId);
    }

    emailSignupInProgressRef.current = true;
    let createdAuthUser: FirebaseUser | null = null;
    try {
      createdAuthUser = await registerWithEmail(data.email, data.password, data.fullName);

      const newMember = await dataService.registerMember({
        ...data,
        id: createdAuthUser.uid,
      });

      setAuthError(null);
      setCurrentUser(newMember);
      return newMember;
    } catch (err) {
      // Roll back freshly created Auth user if profile/Member ID atomic claim failed
      if (createdAuthUser) {
        try {
          await createdAuthUser.delete();
        } catch (cleanupErr) {
          console.warn('Failed to roll back Auth user after profile creation error:', cleanupErr);
        }
      }
      throw err;
    } finally {
      emailSignupInProgressRef.current = false;
    }
  };

  const logout = async () => {
    dataService.clearAllLocalCache();
    await logOutFirebase();
    dataService.clearAllLocalCache();
    setAuthError(null);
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
      designation: _d,
      designationEn: _de,
      joinedDate: _jd,
      joinedDateEn: _jde,
      committeeHistory: _ch,
      stats: _st,
      achievements: _ac,
      documents: _doc,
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
        authError,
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
