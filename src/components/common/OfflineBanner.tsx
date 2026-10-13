import React from 'react';
import { useOnlineStatus } from '../../services/usePWAInstall';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const isBn = language === 'bn';

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-white text-xs font-medium px-4 py-2 flex items-center justify-center gap-2 shadow-md animate-in slide-in-from-top">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {isBn
          ? 'আপনি বর্তমানে অফলাইনে আছেন — সংরক্ষিত ক্যাশ ডাটা প্রদর্শিত হচ্ছে।'
          : 'You are currently offline — Cached data is being displayed.'}
      </span>
    </div>
  );
};
