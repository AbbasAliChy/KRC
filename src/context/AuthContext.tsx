import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserProfile, UserRole } from '../types';
import { dataService } from '../services/dataService';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

interface AuthContextType {
  currentUser: UserProfile | null;
  currentRole: UserRole;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  login: (identifier: string, password?: string) => Promise<{ success: boolean; error?: string }>;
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

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const isDemoMode = !isSupabaseConfigured();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    // If not in demo mode, session must be resolved from Supabase
    if (!isDemoMode) {
      return null;
    }

    const savedId = localStorage.getItem(CURRENT_USER_KEY);
    if (savedId) {
      const user = dataService.getMemberById(savedId);
      if (user) return user;
    }
    // Default demo user: Secretary (CRK-001) or first member
    const defaultMember = dataService.getMemberById('CRK-001') || dataService.getMembersSync()[0];
    return defaultMember || null;
  });

  // Listen to Supabase auth changes when running in production
  useEffect(() => {
    if (isDemoMode || !supabase) return;

    // Check existing active Supabase session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchSupabaseProfile(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchSupabaseProfile(session.user.id);
      } else {
        setCurrentUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isDemoMode]);

  const fetchSupabaseProfile = async (userId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      console.error('Failed to fetch profile:', error);
      return;
    }

    const profile: UserProfile = {
      id: data.id,
      memberId: data.member_id,
      fullName: data.full_name,
      fullNameEn: data.full_name_en || data.full_name,
      email: data.email,
      mobile: data.mobile,
      role: data.role,
      status: data.status,
      avatarUrl: data.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&h=400&q=80',
      address: data.address || '',
      addressEn: data.address_en || '',
      dateOfBirth: data.date_of_birth,
      bloodGroup: data.blood_group,
      occupation: data.occupation,
      joinedDate: data.joined_date || '',
      joinedDateEn: data.joined_date || '',
      designation: data.designation,
      designationEn: data.designation_en,
    };

    setCurrentUser(profile);
  };

  const currentRole: UserRole = currentUser ? currentUser.role : 'guest';

  const login = async (identifier: string, password?: string): Promise<{ success: boolean; error?: string }> => {
    const cleanId = identifier.trim();

    // Production flow: Authenticate with Supabase Auth
    if (!isDemoMode && supabase) {
      if (!password) {
        return { success: false, error: 'পাসওয়ার্ড প্রদান করুন।' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanId,
        password: password,
      });

      if (error) {
        return {
          success: false,
          error: error.message || 'লগইন ব্যর্থ হয়েছে। ইমেইল ও পাসওয়ার্ড যাচাই করুন।',
        };
      }

      if (data.user) {
        await fetchSupabaseProfile(data.user.id);
      }
      return { success: true };
    }

    // Demo Mode Flow
    const members = dataService.getMembersSync();
    const found = members.find(
      m => m.memberId.toLowerCase() === cleanId.toLowerCase() ||
           m.email.toLowerCase() === cleanId.toLowerCase() ||
           m.mobile === cleanId
    );

    if (!found) {
      return {
        success: false,
        error: 'সদস্য আইডি, ইমেইল বা মোবাইল নম্বরটি পাওয়া যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
      };
    }

    setCurrentUser(found);
    localStorage.setItem(CURRENT_USER_KEY, found.id);
    return { success: true };
  };

  /**
   * CRITICAL SECURITY:
   * Demo role switching is restricted STRICTLY to Demo Mode.
   * In production mode, this function is forbidden to prevent privilege escalation.
   */
  const loginAsDemoUser = (role: UserRole) => {
    if (!isDemoMode) {
      console.warn('Security Alert: Demo role switching is strictly forbidden in production mode.');
      throw new Error('Security Notice: Demo role switching is disabled in production mode. Real roles are enforced by database authorization.');
    }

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
    // Production registration via Supabase
    if (!isDemoMode && supabase) {
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: data.email,
        password: data.password || 'TemporaryPassword123!',
      });

      if (authErr) {
        throw new Error(authErr.message);
      }

      if (!authData.user) {
        throw new Error('Registration failed to create user.');
      }

      const generatedId = data.proposedMemberId || `CRK-${Math.floor(100 + Math.random() * 900)}`;

      // Insert profile with strictly 'Pending' status and 'guest'/'member' base role
      const { data: profileData, error: profErr } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          member_id: generatedId,
          full_name: data.fullName,
          full_name_en: data.fullNameEn,
          mobile: data.mobile,
          email: data.email,
          address: data.address,
          address_en: data.addressEn,
          date_of_birth: data.dateOfBirth,
          avatar_url: data.avatarUrl,
          role: 'guest',
          status: 'Pending', // Strictly pending!
        })
        .select()
        .single();

      if (profErr) {
        throw new Error(`Failed to create member record: ${profErr.message}`);
      }

      const newProfile: UserProfile = {
        id: profileData.id,
        memberId: profileData.member_id,
        fullName: profileData.full_name,
        fullNameEn: profileData.full_name_en,
        mobile: profileData.mobile,
        email: profileData.email,
        address: profileData.address,
        addressEn: profileData.address_en,
        role: 'guest',
        status: 'Pending',
        avatarUrl: profileData.avatar_url,
        joinedDate: 'আজ, ২০২৬',
        joinedDateEn: 'Today, 2026',
      };

      setCurrentUser(newProfile);
      return newProfile;
    }

    // Demo Mode Registration
    const newMember = dataService.registerMember(data);
    setCurrentUser(newMember);
    localStorage.setItem(CURRENT_USER_KEY, newMember.id);
    return newMember;
  };

  const logout = async () => {
    if (!isDemoMode && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
  };

  const updateCurrentUserProfile = (data: Partial<UserProfile>) => {
    if (!currentUser) return;
    try {
      // Pass the actor role and id to enforce authorization in dataService
      const updated = dataService.updateMemberProfile(
        { id: currentUser.id, ...data },
        currentUser.role,
        currentUser.id
      );
      if (updated) {
        setCurrentUser(updated);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed';
      alert(msg);
    }
  };

  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!currentUser) {
      return allowedRoles.includes('guest');
    }
    // Only active members can exercise role privileges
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
        isDemoMode,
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
