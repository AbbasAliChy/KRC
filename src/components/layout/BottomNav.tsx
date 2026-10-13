import React from 'react';
import { Home, Bell, Calendar, Users, MoreHorizontal } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface BottomNavProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
  onOpenMore: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate, onOpenMore }) => {
  const { t } = useLanguage();

  const navItems = [
    {
      id: 'home',
      label: t('home'),
      icon: Home,
      action: () => onNavigate('home'),
    },
    {
      id: 'notices',
      label: t('notices'),
      icon: Bell,
      action: () => onNavigate('notices'),
    },
    {
      id: 'events',
      label: t('events'),
      icon: Calendar,
      action: () => onNavigate('events'),
    },
    {
      id: 'members',
      label: t('members'),
      icon: Users,
      action: () => onNavigate('members'),
    },
    {
      id: 'more',
      label: t('more'),
      icon: MoreHorizontal,
      action: onOpenMore,
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 pb-safe shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
      <div className="max-w-md mx-auto px-3 flex items-center justify-around h-16">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = currentScreen === item.id || (item.id === 'more' && currentScreen === 'more');

          return (
            <button
              key={item.id}
              onClick={item.action}
              className={`flex flex-col items-center justify-center w-16 py-1 transition-all duration-150 cursor-pointer ${
                isActive ? 'text-blue-700 font-bold scale-105' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isActive ? 'stroke-[2.4px] text-blue-700' : 'stroke-[1.8px]'
                  }`}
                />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-blue-700"></span>
                )}
              </div>
              <span className={`text-[11px] mt-1 tracking-tight leading-none ${isActive ? 'font-bold text-blue-800' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
