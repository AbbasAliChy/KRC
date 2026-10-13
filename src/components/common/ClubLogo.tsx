import React from 'react';

interface ClubLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export const ClubLogo: React.FC<ClubLogoProps> = ({ className = '', size = 'md', showText = false }) => {
  const sizeMap = {
    xs: 'w-7 h-7',
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className={`relative shrink-0 rounded-full shadow-md overflow-hidden bg-white p-0.5 border-2 border-amber-400 ${sizeMap[size]}`}>
        <img
          src="/club-logo.svg"
          alt="কাঞ্চনা রেনেসাঁ ক্লাব লোগো"
          className="w-full h-full object-contain"
          onError={(e) => {
            // Fallback SVG if image loading encounters path issue
            const target = e.currentTarget as HTMLElement;
            target.style.display = 'none';
          }}
        />
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="font-bold text-base leading-tight text-slate-900 tracking-tight">
            কাঞ্চনা রেনেসাঁ ক্লাব
          </span>
          <span className="text-xs text-slate-500 font-medium">
            একটি সামাজিক, উন্নয়নমূলক ও আলোকিত সংগঠন
          </span>
        </div>
      )}
    </div>
  );
};
