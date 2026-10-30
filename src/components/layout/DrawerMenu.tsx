import React from 'react';
import {
  Users2,
  Image,
  CalendarCheck,
  CircleDollarSign,
  HeartHandshake,
  Users,
  User,
  Settings,
  Info,
  PhoneCall,
  LogOut,
  LogIn,
  Trophy,
  Sparkles,
  FileText,
  ShieldAlert,
  Download,
  X,
  ChevronRight,
  Droplet,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { ClubLogo } from '../common/ClubLogo';
import { PWAInstallButton } from './PWAInstallPrompt';

interface DrawerMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (screen: string) => void;
  currentScreen: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  color?: string;
  highlight?: boolean;
  restricted?: boolean;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}


export const DrawerMenu: React.FC<DrawerMenuProps> = ({
  isOpen,
  onClose,
  onNavigate,
  currentScreen,
}) => {
  const { language } = useLanguage();
  const { currentUser, currentRole, logout, hasPermission } = useAuth();
  const isBn = language === 'bn';

  if (!isOpen) return null;

  const navigateTo = (screen: string) => {
    onNavigate(screen);
    onClose();
  };

  const menuSections: MenuSection[] = [
    {
      title: isBn ? 'ক্লাব সংগঠন ও নেতৃত্ব' : 'Club Organization',
      items: [
        { id: 'committee', label: isBn ? 'কার্যনির্বাহী কমিটি' : 'Executive Committee', icon: Users2, badge: '২০২৬–২৭' },
        { id: 'members', label: isBn ? 'সদস্য তালিকা ও ডিরেক্টরি' : 'Members Directory', icon: Users, badge: '১৫৬+' },
        { id: 'meetings', label: isBn ? 'ক্লাবের সভাসমূহ ও বিবরণী' : 'Meetings & Minutes', icon: CalendarCheck },
      ],
    },
    {
      title: isBn ? 'ইভেন্ট ও কার্যক্রম' : 'Programs & Activities',
      items: [
        { id: 'annualProgram', label: isBn ? 'বার্ষিক অনুষ্ঠান ২০২৬' : 'Annual Program 2026', icon: Sparkles, badge: isBn ? 'বিশেষ' : 'Special', color: 'text-amber-600' },
        { id: 'bloodBank', label: isBn ? 'জরুরি রক্তদান সেবা' : 'Emergency Blood Hub', icon: Droplet, badge: isBn ? 'জরুরি' : 'Live', color: 'text-rose-600' },
        { id: 'sports', label: isBn ? 'বার্ষিক ক্রীড়া প্রতিযোগিতা' : 'Sports Competitions', icon: Trophy, color: 'text-emerald-600' },
        { id: 'gallery', label: isBn ? 'ছবি ও অ্যালবাম গ্যালারি' : 'Photo Gallery', icon: Image },
        { id: 'activities', label: isBn ? 'সামাজিক সেবা ও কার্যক্রম' : 'Social Activities', icon: HeartHandshake },
      ],
    },
    {
      title: isBn ? 'প্রশাসন ও তথ্য' : 'Administration & Info',
      items: [
        {
          id: 'finance',
          label: isBn ? 'আর্থিক হিসাব ও বিবরণ' : 'Finance Dashboard',
          icon: CircleDollarSign,
          restricted: !hasPermission(['super_admin', 'admin', 'treasurer']),
          badge: isBn ? 'সুরক্ষিত' : 'Restricted',
        },
        { id: 'documents', label: isBn ? 'নথিপত্র ও গঠনতন্ত্র' : 'Documents & Bylaws', icon: FileText },
        {
          id: 'admin',
          label: isBn ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Control Panel',
          icon: ShieldAlert,
          highlight: true,
          badge: isBn ? 'প্রশাসক' : 'Admin',
        },
      ],
    },
    {
      title: isBn ? 'ব্যক্তিগত ও যোগাযোগ' : 'Account & Support',
      items: [
        { id: 'myProfile', label: isBn ? 'আমার প্রোফাইল' : 'My Profile', icon: User },
        { id: 'about', label: isBn ? 'ক্লাব সম্পর্কে' : 'About Club', icon: Info },
        { id: 'contact', label: isBn ? 'যোগাযোগ ও সহায়তা' : 'Contact Us', icon: PhoneCall },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <div className="relative w-full max-w-xs bg-white h-full shadow-2xl flex flex-col z-10 overflow-hidden transform transition-all duration-300">
        {/* Drawer Header with deep blue banner */}
        <div className="bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 p-5 text-white flex items-start justify-between">
          <div className="flex items-center gap-3">
            <ClubLogo size="md" />
            <div>
              <h3 className="font-bold text-base leading-tight">
                {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
              </h3>
              <p className="text-[11px] text-blue-200 mt-0.5">
                {isBn ? 'ঐক্য • উন্নয়ন • সেবা' : 'Unity • Development • Service'}
              </p>
              {currentUser && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-700/60 text-[10px] text-amber-300 border border-blue-600/60">
                  <span>{currentUser.memberId}</span>
                  <span>•</span>
                  <span className="font-medium truncate max-w-[100px]">{currentUser.fullName}</span>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full text-blue-200 hover:text-white hover:bg-white/10 transition"
            aria-label="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Menu List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {menuSections.map((section, idx) => (
            <div key={idx} className="space-y-1">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">
                {section.title}
              </h4>
              <div className="space-y-0.5">
                {section.items.map(item => {
                  const Icon = item.icon;
                  const isActive = currentScreen === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 text-blue-800'
                          : item.highlight
                          ? 'bg-amber-50/70 text-amber-900 hover:bg-amber-100/60'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 ${
                            isActive
                              ? 'text-blue-700'
                              : item.color || (item.highlight ? 'text-amber-600' : 'text-slate-500')
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {item.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              item.highlight
                                ? 'bg-amber-200 text-amber-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* PWA Install Area */}
          <div className="pt-2 px-1">
            <PWAInstallButton />
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          {currentUser ? (
            <button
              onClick={() => {
                logout();
                navigateTo('login');
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50/60 text-rose-700 hover:bg-rose-100 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{isBn ? 'লগআউট করুন' : 'Logout'}</span>
            </button>
          ) : (
            <button
              onClick={() => navigateTo('login')}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 text-white hover:bg-blue-800 text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{isBn ? 'লগইন করুন' : 'Login'}</span>
            </button>
          )}

          <div className="mt-3 text-center text-[10px] text-slate-400 font-medium">
            <span>কপিরাইট © ২০২৬ কাঞ্চনা রেনেসাঁ ক্লাব • ভার্সন ১.০</span>
          </div>
        </div>
      </div>
    </div>
  );
};
