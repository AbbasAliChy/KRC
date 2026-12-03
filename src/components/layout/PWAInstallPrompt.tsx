import React, { useState } from 'react';
import { usePWAInstall } from '../../services/usePWAInstall';
import { Download, Smartphone, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showManualHint, setShowManualHint] = useState(false);
  const { language } = useLanguage();
  const isBn = language === 'bn';

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-xs">
        <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="font-semibold">{isBn ? 'অ্যাপটি ইতোমধ্যে ইনস্টল করা আছে' : 'App is already installed'}</span>
      </div>
    );
  }

  return (
    <>
      <div className="p-3.5 bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl text-white shadow-md border border-blue-700/50 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-xl">
              <Smartphone className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h5 className="font-bold text-xs text-white leading-tight">
                {isBn ? 'মোবাইল অ্যাপ ইনস্টল করুন' : 'Install Mobile App'}
              </h5>
              <p className="text-[10px] text-blue-200 mt-0.5">
                {isBn ? 'অফলাইনে ব্যবহার ও দ্রুত গতির অভিজ্ঞতা' : 'Offline access & fast loading'}
              </p>
            </div>
          </div>

          {isIOS ? (
            <button
              onClick={() => setShowIOSGuide(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition shadow-xs cursor-pointer shrink-0"
            >
              {isBn ? 'ইনস্টল নির্দেশিকা' : 'How to Install'}
            </button>
          ) : (
            <button
              onClick={async () => {
                if (isInstallable) {
                  await install();
                } else {
                  setShowManualHint(prev => !prev);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition shadow-xs cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isBn ? 'ইনস্টল' : 'Install'}</span>
            </button>
          )}
        </div>

        {showManualHint && (
          <p className="text-[11px] bg-white/10 border border-white/15 rounded-xl px-2.5 py-2 text-amber-200">
            {isBn
              ? 'ব্রাউজার মেনু (⋮) থেকে "Add to Home Screen" বা "Install app" নির্বাচন করুন।'
              : 'Open your browser menu (⋮) and tap "Add to Home Screen" or "Install app".'}
          </p>
        )}
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-100 text-slate-800 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isBn ? 'আইফোনে (iOS) অ্যাপ ইনস্টল করুন' : 'Install on iPhone / iPad'}
              </h3>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                  ১
                </span>
                <p>
                  {isBn
                    ? 'Safari ব্রাউজারের নিচের টুলবারে থাকা Share বাটনে ট্যাপ করুন।'
                    : 'Tap the Share icon at the bottom of Safari browser.'}
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                  ২
                </span>
                <p>
                  {isBn
                    ? 'তালিকায় স্ক্রল করে "Add to Home Screen" সিলেক্ট করুন।'
                    : 'Scroll down and tap "Add to Home Screen".'}
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0">
                  ৩
                </span>
                <p>
                  {isBn
                    ? 'উপরে "Add" চাপলে আপনার মোবাইল স্ক্রিনে ক্লাব অ্যাপ তৈরি হয়ে যাবে।'
                    : 'Tap "Add" in the top right to install the club app.'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-blue-800 py-2.5 text-xs font-bold text-white hover:bg-blue-900 transition"
            >
              {isBn ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
