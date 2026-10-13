import React, { useState } from 'react';
import { Menu, Bell, Globe, ChevronDown, Shield, User } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { ClubLogo } from '../common/ClubLogo';
import { UserRole } from '../../types';

interface HeaderProps {
  onOpenDrawer: () => void;
  onOpenNotifications: () => void;
  unreadCount: number;
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenDrawer,
  onOpenNotifications,
  unreadCount,
  onNavigate,
}) => {
  const { language, toggleLanguage } = useLanguage();
  const { currentUser, currentRole, loginAsDemoUser, isDemoMode } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const isBn = language === 'bn';

  const roleLabels: Record<UserRole, { bn: string; en: string; color: string }> = {
    super_admin: { bn: 'সুপার অ্যাডমিন', en: 'Super Admin', color: 'bg-purple-100 text-purple-800 border-purple-300' },
    admin: { bn: 'অ্যাডমিন', en: 'Admin', color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    secretary: { bn: 'সাধারণ সম্পাদক', en: 'Secretary', color: 'bg-blue-100 text-blue-800 border-blue-300' },
    treasurer: { bn: 'অর্থ সম্পাদক', en: 'Treasurer', color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    committee_member: { bn: 'কমিটি সদস্য', en: 'Committee', color: 'bg-teal-100 text-teal-800 border-teal-300' },
    member: { bn: 'সাধারণ সদস্য', en: 'Member', color: 'bg-sky-100 text-sky-800 border-sky-300' },
    guest: { bn: 'অতিথি / আবেদনকারী', en: 'Guest / Pending', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
      <div className="max-w-5xl mx-auto px-3 sm:px-4 h-15 flex items-center justify-between gap-2">
        {/* Left: Hamburger & Logo */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenDrawer}
            className="p-2 text-slate-700 hover:text-blue-900 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            aria-label="Open Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left transition hover:opacity-90 cursor-pointer"
          >
            <ClubLogo size="sm" />
            <div className="flex flex-col">
              <span className="font-bold text-sm sm:text-base text-slate-900 leading-tight tracking-tight">
                {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
              </span>
              <span className="text-[10px] text-slate-500 font-medium leading-none hidden xs:inline-block">
                {isBn ? 'একটি সামাজিক ও আলোকিত সংগঠন' : 'Unity • Development • Service'}
              </span>
            </div>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Role Display & Demo Switcher */}
          <div className="relative">
            {isDemoMode ? (
              <>
                <button
                  onClick={() => setShowRoleMenu(!showRoleMenu)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                    roleLabels[currentRole].color
                  }`}
                  title={isBn ? "ডেমো ভূমিকা পরিবর্তন" : "Switch Demo Role"}
                >
                  <Shield className="w-3 h-3 shrink-0" />
                  <span className="max-w-[75px] sm:max-w-none truncate">
                    {isBn ? roleLabels[currentRole].bn : roleLabels[currentRole].en}
                  </span>
                  <span className="text-[9px] px-1 py-0.2 bg-amber-200 text-amber-900 rounded font-black tracking-tight">DEMO</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>

                {showRoleMenu && (
                  <div
                    className="absolute right-0 mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 text-xs animate-in fade-in duration-150"
                    onClick={() => setShowRoleMenu(false)}
                  >
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-amber-800 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
                      <span>{isBn ? 'ডেমো মোড: ভূমিকা পরীক্ষা' : 'Demo Mode Role Testing'}</span>
                      <span className="text-[8px] bg-amber-200 px-1 rounded">Sandbox</span>
                    </div>
                    {(Object.keys(roleLabels) as UserRole[]).map(r => (
                      <button
                        key={r}
                        onClick={() => loginAsDemoUser(r)}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer ${
                          currentRole === r ? 'font-bold text-blue-700 bg-blue-50/50' : 'text-slate-700'
                        }`}
                      >
                        <span>{isBn ? roleLabels[r].bn : roleLabels[r].en}</span>
                        {currentRole === r && <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                  roleLabels[currentRole].color
                }`}
                title={isBn ? "ডাটাবেজ সংরক্ষিত ভূমিকা" : "Database Verified Role"}
              >
                <Shield className="w-3 h-3 shrink-0 text-emerald-600" />
                <span className="max-w-[75px] sm:max-w-none truncate">
                  {isBn ? roleLabels[currentRole].bn : roleLabels[currentRole].en}
                </span>
              </div>
            )}
          </div>

          {/* Language Switcher */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{language === 'bn' ? 'EN' : 'বাং'}</span>
          </button>

          {/* Notification Bell with Badge */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 text-slate-600 hover:text-blue-900 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-xs animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* User Avatar */}
          {currentUser ? (
            <button
              onClick={() => onNavigate('myProfile')}
              className="relative w-8 h-8 rounded-full overflow-hidden border border-blue-600/40 hover:ring-2 hover:ring-blue-500 transition cursor-pointer shrink-0"
              title={currentUser.fullName}
            >
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.fullName}
                className="w-full h-full object-cover"
              />
            </button>
          ) : (
            <button
              onClick={() => onNavigate('login')}
              className="p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              <User className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
