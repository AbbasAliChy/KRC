import React, { useState, useEffect } from 'react';
import { Wifi, Battery } from 'lucide-react';

export const MobileStatusBar: React.FC = () => {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-slate-900 text-slate-200 px-5 pt-2 pb-1.5 flex items-center justify-between text-[11px] font-semibold select-none border-b border-slate-800">
      <div className="flex items-center gap-1.5">
        <span className="font-mono tracking-tight text-white">{time || '9:41 AM'}</span>
      </div>

      {/* Dynamic island or sensor notch subtle pill */}
      <div className="w-20 h-3.5 bg-black rounded-full mx-auto hidden sm:block opacity-60"></div>

      <div className="flex items-center gap-2 text-slate-300">
        {/* Signal Bars */}
        <div className="flex items-end gap-0.5 h-3">
          <div className="w-0.5 h-1 bg-slate-300 rounded-2xs"></div>
          <div className="w-0.5 h-1.5 bg-slate-300 rounded-2xs"></div>
          <div className="w-0.5 h-2.5 bg-slate-300 rounded-2xs"></div>
          <div className="w-0.5 h-3 bg-slate-300 rounded-2xs"></div>
        </div>

        {/* 5G & WiFi */}
        <span className="text-[10px] font-bold tracking-tighter text-blue-400">5G</span>
        <Wifi className="w-3.5 h-3.5" />

        {/* Battery */}
        <div className="flex items-center gap-0.5">
          <Battery className="w-4 h-4 text-emerald-400" />
        </div>
      </div>
    </div>
  );
};
