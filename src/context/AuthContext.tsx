import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserRole } from '../types';
import { dataService } from '../services/dataService';

interface AuthContextType {
  currentUser: UserProfile | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  login: (identifier: string, password?: string) => { success: boolean; error?: string };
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
  }) => UserProfile;
  logout: () => void;
  updateCurrentUserProfile: (data: Partial<UserProfile>) => void;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'krc_current_user_id';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const savedId = localStorage.getItem(CURRENT_USER_KEY);
    if (savedId) {
      const user = dataService.getMemberById(savedId);
      if (user) return user;
    }
    // Default to President & Super Admin for full instant testing, or Secretary (CRK-001)
    const defaultMember = dataService.getMemberById('CRK-001') || dataService.getMembers()[0];
    return defaultMember || null;
  });

  const currentRole: UserRole = currentUser ? currentUser.role : 'guest';

  const login = (identifier: string, _password?: string): { success: boolean; error?: string } => {
    const cleanId = identifier.trim().toLowerCase();
    const members = dataService.getMembers();
    const found = members.find(
      m => m.memberId.toLowerCase() === cleanId || m.email.toLowerCase() === cleanId || m.mobile === cleanId
    );

    if (!found) {
      return {
        success: false,
        error: 'সদস্য আইডি, ইমেইল বা মোবাইল নম্বরটি সঠিক নয়। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
      };
    }

    setCurrentUser(found);
    localStorage.setItem(CURRENT_USER_KEY, found.id);
    return { success: true };
  };

  const loginAsDemoUser = (role: UserRole) => {
    const members = dataService.getMembers();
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

  const register = (data: {
    fullName: string;
    fullNameEn: string;
    mobile: string;
    email: string;
    address: string;
    addressEn: string;
    dateOfBirth?: string;
    avatarUrl?: string;
    proposedMemberId?: string;
  }): UserProfile => {
    const newMember = dataService.registerMember(data);
    setCurrentUser(newMember);
    localStorage.setItem(CURRENT_USER_KEY, newMember.id);
    return newMember;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
  };

  const updateCurrentUserProfile = (data: Partial<UserProfile>) => {
    if (!currentUser) return;
    const updated = dataService.updateMemberProfile({ id: currentUser.id, ...data });
    if (updated) {
      setCurrentUser(updated);
    }
  };

  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!currentUser) {
      return allowedRoles.includes('guest');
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
        login,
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
