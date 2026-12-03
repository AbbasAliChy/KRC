import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { ClubLogo } from './ClubLogo';
import { MemberAvatar } from './MemberAvatar';
import { ShieldCheck, Download, Share2, Check, RefreshCw, Clock } from 'lucide-react';

interface DigitalMemberCardProps {
  member: UserProfile;
}

export const DigitalMemberCard: React.FC<DigitalMemberCardProps> = ({ member }) => {
  const { language } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showBack, setShowBack] = useState(false);
  const isBn = language === 'bn';

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${member.fullName} - কাঞ্চনা রেনেসাঁ ক্লাব সদস্য কার্ড`,
        text: `সদস্য আইডি: ${member.memberId}`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`কাঞ্চনা রেনেসাঁ ক্লাব সদস্য: ${member.fullName} (${member.memberId})`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-3">
      {/* Visual Identity Card Container */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-5 sm:p-6 text-white shadow-2xl border border-blue-600/40 min-h-[220px]">
        {/* Background decorative glow */}
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-blue-500/15 blur-2xl pointer-events-none"></div>
        <div className="absolute -left-10 -bottom-10 w-44 h-44 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none"></div>

        {!showBack ? (
          /* FRONT SIDE */
          <div>
            {/* Card Header */}
            <div className="flex items-center justify-between border-b border-blue-700/40 pb-3 relative z-10">
              <div className="flex items-center gap-2.5">
                <ClubLogo size="sm" />
                <div>
                  <h4 className="font-black text-sm leading-tight text-white tracking-tight">
                    কাঞ্চনা রেনেসাঁ ক্লাব
                  </h4>
                  <p className="text-[9px] text-amber-300 font-bold uppercase tracking-widest">
                    Kanchana Renaissance Club • Est. 1998
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border shadow-xs ${
                    member.status === 'Active'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                  }`}
                >
                  {member.status === 'Active' ? (
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Clock className="w-3 h-3 text-amber-300" />
                  )}
                  {member.status === 'Active'
                    ? (isBn ? 'ভেরিফাইড সদস্য' : 'Verified Member')
                    : member.status === 'Pending'
                    ? (isBn ? 'অনুমোদন অপেক্ষমাণ' : 'Pending Approval')
                    : member.status}
                </span>
              </div>
            </div>

            {/* Card Body */}
            <div className="mt-4 flex items-center gap-4 relative z-10">
              {/* Member Photo */}
              <div className="relative shrink-0">
                <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl overflow-hidden border-2 border-amber-400/90 shadow-lg bg-slate-900">
                  <MemberAvatar
                    src={member.avatarUrl}
                    name={member.fullName}
                    className="w-full h-full object-cover text-lg"
                  />
                </div>
                <span className="absolute -bottom-1.5 -right-1 bg-amber-400 text-slate-950 font-black text-[9px] px-1.5 py-0.2 rounded-md shadow-xs">
                  KRC
                </span>
              </div>

              {/* Member Details */}
              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="font-black text-base sm:text-lg text-white truncate leading-snug">
                  {member.fullName}
                </h3>
                <p className="text-xs text-blue-200/90 font-medium truncate">
                  {member.fullNameEn}
                </p>

                <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-1 text-[11px]">
                  <div>
                    <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider font-semibold">
                      {isBn ? 'সদস্য আইডি' : 'Member ID'}
                    </span>
                    <span className="font-black text-amber-300 font-mono tracking-wider text-xs">
                      {member.memberId}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider font-semibold">
                      {isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}
                    </span>
                    <span className="font-bold text-rose-300">
                      {member.bloodGroup || (isBn ? 'নির্ধারিত নয়' : 'N/A')}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider font-semibold">
                      {isBn ? 'পদবি / ভূমিকা' : 'Designation'}
                    </span>
                    <span className="font-medium text-slate-200 truncate block text-[11px]">
                      {isBn ? member.designation || 'সাধারণ সদস্য' : member.designationEn || 'Member'}
                    </span>
                  </div>
                </div>
              </div>

              {/* QR Code Graphic representation */}
              <div className="hidden sm:flex flex-col items-center justify-center p-2 bg-white rounded-xl shadow-md shrink-0">
                <svg className="w-14 h-14" viewBox="0 0 100 100" fill="none">
                  {/* Outer Frame */}
                  <rect width="100" height="100" rx="4" fill="white" />
                  {/* Top-Left Finder */}
                  <rect x="8" y="8" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="14" y="14" width="16" height="16" fill="white" />
                  <rect x="18" y="18" width="8" height="8" fill="#0f172a" />
                  {/* Top-Right Finder */}
                  <rect x="64" y="8" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="70" y="14" width="16" height="16" fill="white" />
                  <rect x="74" y="18" width="8" height="8" fill="#0f172a" />
                  {/* Bottom-Left Finder */}
                  <rect x="8" y="64" width="28" height="28" rx="3" fill="#0f172a" />
                  <rect x="14" y="70" width="16" height="16" fill="white" />
                  <rect x="18" y="74" width="8" height="8" fill="#0f172a" />
                  {/* Data Pattern */}
                  <rect x="42" y="12" width="6" height="6" fill="#0f172a" />
                  <rect x="52" y="12" width="6" height="6" fill="#0f172a" />
                  <rect x="42" y="24" width="6" height="6" fill="#0f172a" />
                  <rect x="46" y="38" width="8" height="8" rx="2" fill="#1e3a8a" />
                  <rect x="42" y="52" width="6" height="6" fill="#0f172a" />
                  <rect x="52" y="52" width="6" height="6" fill="#0f172a" />
                  <rect x="66" y="44" width="6" height="6" fill="#0f172a" />
                  <rect x="76" y="44" width="6" height="6" fill="#0f172a" />
                  <rect x="66" y="56" width="6" height="6" fill="#0f172a" />
                  <rect x="42" y="68" width="6" height="6" fill="#0f172a" />
                  <rect x="52" y="68" width="6" height="6" fill="#0f172a" />
                  <rect x="66" y="68" width="6" height="6" fill="#0f172a" />
                  <rect x="76" y="78" width="6" height="6" fill="#0f172a" />
                  <rect x="42" y="82" width="6" height="6" fill="#0f172a" />
                  <rect x="52" y="82" width="6" height="6" fill="#0f172a" />
                </svg>
                <span className="text-[7px] font-black text-slate-800 tracking-tighter mt-0.5">VERIFIED</span>
              </div>
            </div>

            {/* Card Footer */}
            <div className="mt-4 pt-3 border-t border-blue-700/40 flex items-center justify-between text-[10px] text-blue-200/80 relative z-10">
              <div>
                <span>{isBn ? 'যোগদান:' : 'Joined:'} </span>
                <span className="font-semibold text-white">{isBn ? member.joinedDate : member.joinedDateEn}</span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[9px] text-amber-300">
                <span>কাঞ্চনা • সাতকানিয়া • চট্টগ্রাম</span>
              </div>
            </div>
          </div>
        ) : (
          /* BACK SIDE */
          <div className="space-y-3 relative z-10 text-xs">
            <div className="flex items-center justify-between border-b border-blue-700/40 pb-2">
              <span className="font-black text-amber-300 uppercase tracking-widest text-[10px]">
                {isBn ? 'ক্লাব বিধিমালা ও নির্দেশনা' : 'Card Terms & Notice'}
              </span>
              <span className="text-[10px] text-blue-300">ID: {member.memberId}</span>
            </div>

            <div className="space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
              <p>১. এই কার্ডটি কাঞ্চনা রেনেসাঁ ক্লাবের অফিসিয়াল সম্পত্তি।</p>
              <p>২. ক্লাবের বার্ষিক অনুষ্ঠান, ক্রীড়া প্রতিযোগিতা ও সাধারণ সভায় এটি পরিচয়পত্র হিসেবে প্রদর্শনযোগ্য।</p>
              <p>৩. কার্ডটি হারিয়ে গেলে অবিলম্বে ক্লাব দপ্তর বা সাধারণ সম্পাদককে অবহিত করুন।</p>
            </div>

            <div className="mt-3 p-2.5 rounded-xl bg-slate-900/80 border border-blue-800/50 space-y-1">
              <div className="flex justify-between text-[10px]">
                <span className="text-blue-300">জরুরি যোগাযোগ / হটলাইন:</span>
                <span className="font-bold text-white font-mono">০১৮১৫-০০০০০০</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span className="text-blue-300">ক্লাব ঠিকানা:</span>
                <span className="text-white">কাঞ্চনা, সাতকানিয়া, চট্টগ্রাম</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
        <button
          onClick={() => setShowBack(!showBack)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold transition shadow-2xs cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
          <span>{showBack ? (isBn ? 'সামনের অংশ দেখুন' : 'View Front') : (isBn ? 'পেছনের অংশ দেখুন' : 'View Back')}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold transition shadow-2xs cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-slate-500" />}
            <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'শেয়ার' : 'Share')}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold transition shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রিন্ট / ডাউনলোড' : 'Print / Download'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
