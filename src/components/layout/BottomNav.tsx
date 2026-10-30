import React from 'react';
import { Home, Bell, Calendar, Droplet, User, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

interface BottomNavProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
  onOpenMore?: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate }) => {
  const { language } = useLanguage();
  const { currentUser, currentRole } = useAuth();
  const isBn = language === 'bn';

  const isProfileActive = currentScreen === 'myProfile' || currentScreen === 'login';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <div className="max-w-[430px] mx-auto px-2 flex items-center justify-around h-16">
        {/* 1. Home */}
        <button
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 cursor-pointer ${
            currentScreen === 'home' ? 'text-blue-700 font-bold scale-105' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <Home
              className={`w-5 h-5 transition-transform ${
                currentScreen === 'home' ? 'stroke-[2.5px] text-blue-700' : 'stroke-[1.8px]'
              }`}
            />
            {currentScreen === 'home' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-700"></span>
            )}
          </div>
          <span className={`text-[11px] mt-1 tracking-tight leading-none ${currentScreen === 'home' ? 'font-bold text-blue-800' : 'font-medium'}`}>
            {isBn ? 'হোম' : 'Home'}
          </span>
        </button>

        {/* 2. Notices */}
        <button
          onClick={() => onNavigate('notices')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 cursor-pointer ${
            currentScreen === 'notices' ? 'text-blue-700 font-bold scale-105' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <Bell
              className={`w-5 h-5 transition-transform ${
                currentScreen === 'notices' ? 'stroke-[2.5px] text-blue-700' : 'stroke-[1.8px]'
              }`}
            />
            {currentScreen === 'notices' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-700"></span>
            )}
          </div>
          <span className={`text-[11px] mt-1 tracking-tight leading-none ${currentScreen === 'notices' ? 'font-bold text-blue-800' : 'font-medium'}`}>
            {isBn ? 'নোটিশ' : 'Notices'}
          </span>
        </button>

        {/* 3. Blood Bank (Emergency Hub - Center Highlighted) */}
        <button
          onClick={() => onNavigate('bloodBank')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 cursor-pointer ${
            currentScreen === 'bloodBank' ? 'text-rose-600 font-bold scale-105' : 'text-slate-500 hover:text-rose-600'
          }`}
        >
          <div className="relative">
            <div className={`p-1 rounded-full transition ${currentScreen === 'bloodBank' ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-500' : ''}`}>
              <Droplet
                className={`w-5 h-5 transition-transform ${
                  currentScreen === 'bloodBank' ? 'fill-rose-600 text-rose-600' : 'stroke-[1.8px]'
                }`}
              />
            </div>
            {currentScreen === 'bloodBank' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-rose-600"></span>
            )}
          </div>
          <span className={`text-[11px] mt-0.5 tracking-tight leading-none ${currentScreen === 'bloodBank' ? 'font-black text-rose-700' : 'font-medium'}`}>
            {isBn ? 'রক্তদান' : 'Blood'}
          </span>
        </button>

        {/* 4. Events */}
        <button
          onClick={() => onNavigate('events')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 cursor-pointer ${
            currentScreen === 'events' ? 'text-blue-700 font-bold scale-105' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            <Calendar
              className={`w-5 h-5 transition-transform ${
                currentScreen === 'events' ? 'stroke-[2.5px] text-blue-700' : 'stroke-[1.8px]'
              }`}
            />
            {currentScreen === 'events' && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-700"></span>
            )}
          </div>
          <span className={`text-[11px] mt-1 tracking-tight leading-none ${currentScreen === 'events' ? 'font-bold text-blue-800' : 'font-medium'}`}>
            {isBn ? 'ইভেন্ট' : 'Events'}
          </span>
        </button>

        {/* 5. Profile / Account */}
        <button
          onClick={() => onNavigate(currentUser ? 'myProfile' : 'login')}
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all duration-150 cursor-pointer ${
            isProfileActive ? 'text-blue-700 font-bold scale-105' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <div className="relative">
            {currentUser && ['super_admin', 'admin'].includes(currentRole) ? (
              <ShieldCheck
                className={`w-5 h-5 transition-transform ${
                  isProfileActive ? 'stroke-[2.5px] text-blue-700' : 'stroke-[1.8px]'
                }`}
              />
            ) : (
              <User
                className={`w-5 h-5 transition-transform ${
                  isProfileActive ? 'stroke-[2.5px] text-blue-700' : 'stroke-[1.8px]'
                }`}
              />
            )}
            {isProfileActive && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-blue-700"></span>
            )}
          </div>
          <span className={`text-[11px] mt-1 tracking-tight leading-none ${isProfileActive ? 'font-bold text-blue-800' : 'font-medium'}`}>
            {currentUser ? (isBn ? 'প্রোফাইল' : 'Profile') : (isBn ? 'লগইন' : 'Login')}
          </span>
        </button>
      </div>
    </nav>
  );
};
