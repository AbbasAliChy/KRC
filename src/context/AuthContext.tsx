import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserRole } from '../types';
import { dataService } from '../services/dataService';
import { auth, signInWithGoogle, logOutFirebase } from '../lib/firebase';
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
  updateCurrentUserProfile: (data: Partial<UserProfile>) => void;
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
    // New visitors enter as guests (unauthenticated)
    return null;
  });

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.email) {
        const isMasterAdmin = fbUser.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
        const members = dataService.getMembersSync();
        const existing = members.find(m => m.email.toLowerCase() === fbUser.email!.toLowerCase());

        if (existing) {
          if (isMasterAdmin) {
            existing.role = 'super_admin';
            existing.status = 'Active';
            existing.designation = 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন';
            existing.designationEn = 'System Developer & Super Admin';
            dataService.updateMemberProfile({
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
          // Auto-create profile for authenticated Firebase user
          const newProfile = dataService.registerMember({
            fullName: isMasterAdmin ? (fbUser.displayName || 'ইঞ্জিনিয়ার আব্বাস আলী') : (fbUser.displayName || 'কাঞ্চনা ক্লাব সদস্য'),
            fullNameEn: isMasterAdmin ? (fbUser.displayName || 'Engr. Abbas Ali') : (fbUser.displayName || 'KRC Member'),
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
            dataService.updateMemberProfile({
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

  const login = async (identifier: string, _password?: string): Promise<{ success: boolean; error?: string }> => {
    const cleanId = identifier.trim();

    if (!cleanId) {
      return {
        success: false,
        error: 'অনুগ্রহ করে সদস্য আইডি, ইমেইল বা মোবাইল নম্বর দিন।',
      };
    }

    const members = dataService.getMembersSync();
    const found = members.find(
      m => m.memberId.toLowerCase() === cleanId.toLowerCase() ||
           m.email.toLowerCase() === cleanId.toLowerCase() ||
           m.mobile === cleanId
    );

    if (!found) {
      return {
        success: false,
        error: 'সদস্য আইডি, ইমেইল বা মোবাইল নম্বরটি পাওয়া যায়নি। যেমন: "CRK-001" অথবা গুগল লগইন ব্যবহার করুন।',
      };
    }

    setCurrentUser(found);
    localStorage.setItem(CURRENT_USER_KEY, found.id);
    return { success: true };
  };

  const loginAsDemoUser = (role: UserRole) => {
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
    const newMember = dataService.registerMember(data);
    setCurrentUser(newMember);
    localStorage.setItem(CURRENT_USER_KEY, newMember.id);
    return newMember;
  };

  const logout = async () => {
    await logOutFirebase();
    setCurrentUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
  };

  const updateCurrentUserProfile = (data: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      const updated = dataService.updateMemberProfile(
        { id: currentUser.id, ...data },
        currentUser.role,
        currentUser.id
      );
      if (updated) {
        setCurrentUser(updated);
      }
    } catch (err: unknown) {
      console.error('Update failed:', err);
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
