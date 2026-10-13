import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { ClubLogo } from './ClubLogo';
import { ShieldCheck, Download, Share2, Check } from 'lucide-react';

interface DigitalMemberCardProps {
  member: UserProfile;
}

export const DigitalMemberCard: React.FC<DigitalMemberCardProps> = ({ member }) => {
  const { language } = useLanguage();
  const [copied, setCopied] = useState(false);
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
      {/* Visual Identity Card with deep blue gradient */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 p-5 text-white shadow-xl border border-blue-700/50">
        {/* Background decorative pattern */}
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-blue-500/10 blur-xl pointer-events-none"></div>
        <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-xl pointer-events-none"></div>

        {/* Card Header */}
        <div className="flex items-center justify-between border-b border-blue-700/50 pb-3 relative z-10">
          <div className="flex items-center gap-2.5">
            <ClubLogo size="sm" />
            <div>
              <h4 className="font-bold text-sm leading-tight text-white tracking-tight">
                কাঞ্চনা রেনেসাঁ ক্লাব
              </h4>
              <p className="text-[10px] text-blue-200 uppercase tracking-widest font-medium">
                Digital Identity Card
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              <ShieldCheck className="w-3 h-3" />
              {member.status === 'Active' ? (isBn ? 'সক্রিয় সদস্য' : 'Active Member') : member.status}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="mt-4 flex items-center gap-4 relative z-10">
          {/* Member Photo */}
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-amber-400/80 shadow-md bg-slate-800">
              <img
                src={member.avatarUrl}
                alt={member.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 bg-amber-500 text-slate-950 font-black text-[9px] px-1.5 py-0.5 rounded-md shadow-xs">
              ID
            </span>
          </div>

          {/* Member Details */}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base text-white truncate leading-snug">
              {member.fullName}
            </h3>
            <p className="text-xs text-blue-200/90 font-medium truncate">
              {member.fullNameEn}
            </p>
            
            <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
              <div>
                <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider">
                  {isBn ? 'সদস্য আইডি' : 'Member ID'}
                </span>
                <span className="font-bold text-amber-300 font-mono tracking-wider">
                  {member.memberId}
                </span>
              </div>
              <div>
                <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider">
                  {isBn ? 'পদবি / ভূমিকা' : 'Designation'}
                </span>
                <span className="font-medium text-slate-200 truncate block">
                  {isBn ? member.designation || 'সাধারণ সদস্য' : member.designationEn || 'Member'}
                </span>
              </div>
              <div>
                <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider">
                  {isBn ? 'মোবাইল' : 'Mobile'}
                </span>
                <span className="font-medium text-slate-200 font-mono">
                  {member.mobile}
                </span>
              </div>
              <div>
                <span className="text-blue-300/70 block text-[9px] uppercase tracking-wider">
                  {isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}
                </span>
                <span className="font-bold text-rose-300">
                  {member.bloodGroup || 'B+'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card Footer */}
        <div className="mt-4 pt-3 border-t border-blue-700/40 flex items-center justify-between text-[10px] text-blue-200/80 relative z-10">
          <div>
            <span>{isBn ? 'যোগদান:' : 'Joined:'} </span>
            <span className="font-medium text-slate-100">{isBn ? member.joinedDate : member.joinedDateEn}</span>
          </div>

          {/* Digital Barcode representation */}
          <div className="flex items-center gap-1 font-mono tracking-widest text-[9px] opacity-75">
            <span>||| || |||| | ||||</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition shadow-xs"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-slate-500" />}
          <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'কার্ড শেয়ার' : 'Share Card')}</span>
        </button>

        <button
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 transition shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isBn ? 'প্রিন্ট / ডাউনলোড' : 'Print / Download'}</span>
        </button>
      </div>
    </div>
  );
};
