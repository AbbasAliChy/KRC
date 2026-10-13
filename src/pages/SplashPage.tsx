import React, { useEffect } from 'react';
import { ClubLogo } from '../components/common/ClubLogo';
import { useLanguage } from '../context/LanguageContext';

interface SplashPageProps {
  onFinish: () => void;
}

export const SplashPage: React.FC<SplashPageProps> = ({ onFinish }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 1800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-gradient-to-b from-blue-950 via-blue-900 to-slate-950 text-white p-8">
      {/* Top spacer */}
      <div className="pt-8"></div>

      {/* Center Logo & Branding */}
      <div className="flex flex-col items-center text-center space-y-5 animate-in fade-in zoom-in-95 duration-500">
        <div className="p-3 bg-white/10 rounded-full backdrop-blur-md border border-white/20 shadow-2xl">
          <ClubLogo size="xl" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
            {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-200/90 font-medium max-w-xs mx-auto leading-relaxed">
            {isBn
              ? '“একটি সামাজিক, উন্নয়নমূলক ও আলোকিত সংগঠন”'
              : '“A social, developmental and enlightened organization”'}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[11px] text-amber-300 font-semibold tracking-wider border border-white/10">
          <span>ঐক্য • উন্নয়ন • সেবা</span>
        </div>
      </div>

      {/* Bottom Loading Indicator & Footer */}
      <div className="flex flex-col items-center space-y-3 pb-6">
        <div className="w-8 h-8 border-3 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-[11px] text-blue-300/70 tracking-widest uppercase font-semibold">
          {isBn ? 'লোড হচ্ছে...' : 'Loading Club App...'}
        </p>
      </div>
    </div>
  );
};
