import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ClubLogo } from '../components/common/ClubLogo';
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Heart,
  ShieldCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export const AboutContactPage: React.FC = () => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  return (
    <div className="space-y-5 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Club Identity Banner */}
      <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white rounded-3xl p-6 text-center space-y-3 border border-blue-800 shadow-md">
        <div className="p-1 rounded-full bg-white/10 w-fit mx-auto shadow-lg backdrop-blur-md border border-amber-400">
          <ClubLogo size="lg" />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
          </h2>
          <p className="text-xs text-blue-200 mt-1 max-w-sm mx-auto">
            {isBn
              ? '“একটি সামাজিক, উন্নয়নমূলক ও আলোকিত সংগঠন”'
              : '“A social, developmental and enlightened organization”'}
          </p>
          <div className="mt-2 inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold border border-amber-400/30">
            <span>ঐক্য • উন্নয়ন • সেবা</span>
          </div>
        </div>
      </div>

      {/* History & Mission */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3 text-xs leading-relaxed text-slate-700">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {isBn ? 'ক্লাবের ইতিহাস ও লক্ষ্য' : 'History & Objectives'}
        </h3>
        <p>
          {isBn
            ? 'কাঞ্চনা রেনেসাঁ ক্লাব এলাকার তরুণ ও প্রবীণদের ঐক্যবদ্ধ প্রয়াসে প্রতিষ্ঠিত একটি অরাজনৈতিক, অলাভজনক ও সামাজিক উন্নয়নমূলক সংগঠন। শিক্ষার বিস্তার, দুঃস্থ মানুষের পাশে দাঁড়ানো, বৃক্ষরোপণ, স্বেচ্ছায় রক্তদান এবং ক্রীড়া সংস্কৃতির বিকাশে ক্লাবটি নিবেদিত।'
            : 'Kanchana Renaissance Club is a non-profit, non-political social organization working towards education, relief aid, environmental protection, youth sports, and cultural enrichment.'}
        </p>

        <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] font-semibold text-blue-900">
          <div className="p-2.5 rounded-xl bg-blue-50 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{isBn ? 'স্থাপিত: ২০২৩ খ্রি.' : 'Founded: 2023'}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 flex items-center gap-2 text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{isBn ? 'সামাজিক ও স্বেচ্ছাসেবী ক্লাব' : 'Verified Community Club'}</span>
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-3.5">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {isBn ? 'যোগাযোগের ঠিকানা' : 'Contact Information'}
        </h3>

        <div className="flex items-start gap-3 text-xs">
          <div className="p-2 rounded-xl bg-rose-50 text-rose-700 shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'কার্যালয়' : 'Head Office'}
            </span>
            <span className="font-semibold text-slate-800">
              কাঞ্চনা রেনেসাঁ ক্লাব ভবন, কাঞ্চনা বাজার, সোনারগাঁও, নারায়ণগঞ্জ।
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 text-xs border-t border-slate-100 pt-3">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'হটলাইন / মোবাইল' : 'Hotline'}
            </span>
            <a href="tel:01712-345678" className="font-mono font-bold text-blue-800 hover:underline">
              ০১৭১২-৩৪৫৬৭৮, ০১৭১১-১২৩৪৫৬
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3 text-xs border-t border-slate-100 pt-3">
          <div className="p-2 rounded-xl bg-purple-50 text-purple-700 shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'ইমেইল' : 'Email'}
            </span>
            <a href="mailto:info@kanchanarc.org" className="font-mono font-semibold text-slate-800 hover:underline">
              info@kanchanarc.org
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
