import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  Users,
  Trophy,
  Award,
  GraduationCap,
  Medal,
  UtensilsCrossed,
  Image as ImageIcon,
  FileText,
  ChevronRight,
  ArrowLeft,
  Mic,
  CheckCircle2,
} from 'lucide-react';

interface AnnualProgramPageProps {
  onBack: () => void;
  onNavigateSports: () => void;
  onNavigateGallery: () => void;
}

export const AnnualProgramPage: React.FC<AnnualProgramPageProps> = ({
  onBack,
  onNavigateSports,
  onNavigateGallery,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [activeSection, setActiveSection] = useState<string | null>(null);

  const sections = [
    {
      id: 'schedule',
      title: isBn ? 'অনুষ্ঠান সময়সূচি' : 'Program Schedule',
      subtitle: isBn ? 'উদ্বোধন থেকে সাংস্কৃতিক সন্ধ্যার পূর্ণাঙ্গ সময়সারণী' : 'Timeline from inauguration to cultural eve',
      icon: Clock,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'guests',
      title: isBn ? 'আমন্ত্রিত অতিথিবৃন্দ' : 'Guests & Dignitaries',
      subtitle: isBn ? 'প্রধান অতিথি, বিশেষ অতিথি ও বরেণ্য ব্যক্তিবর্গ' : 'Chief guest and special dignitaries',
      icon: Users,
      color: 'bg-purple-50 text-purple-700',
    },
    {
      id: 'speakers',
      title: isBn ? 'সম্মানিত বক্তাবৃন্দ' : 'Distinguished Speakers',
      subtitle: isBn ? 'শিক্ষাবিদ, সমাজসেবক ও অতিথি আলোচক' : 'Educationists and guest speakers',
      icon: Mic,
      color: 'bg-indigo-50 text-indigo-700',
    },
    {
      id: 'sports',
      title: isBn ? 'বার্ষিক ক্রীড়া প্রতিযোগিতা' : 'Sports Competitions',
      subtitle: isBn ? 'ফুটবল, ক্রিকেট, দৌড় ও অন্যান্য টুর্নামেন্ট' : 'Football, cricket, race & tournaments',
      icon: Trophy,
      color: 'bg-emerald-50 text-emerald-700',
      action: onNavigateSports,
    },
    {
      id: 'awards',
      title: isBn ? 'পুরস্কার ও সম্মাননা তালিকা' : 'Awards & Prizes',
      subtitle: isBn ? 'চ্যাম্পিয়ন ট্রফি, মেডেল ও আকর্ষণীয় উপহার' : 'Trophies, medals & honor crests',
      icon: Award,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      id: 'students',
      title: isBn ? 'মেধাবী শিক্ষার্থী সংবর্ধনা' : 'Meritorious Students',
      subtitle: isBn ? 'এসএসসি, এইচএসসি ও পিএসসি জিপিএ-৫ প্রাপ্তদের সম্মাননা' : 'GPA-5 achievers recognition',
      icon: GraduationCap,
      color: 'bg-sky-50 text-sky-700',
    },
    {
      id: 'honors',
      title: isBn ? 'বিশেষ সম্মাননা ও ক্রেস্ট' : 'Special Honors',
      subtitle: isBn ? 'কাঞ্চনার কৃতী সমাজসেবকদের আজীবন সম্মাননা' : 'Lifetime achievement awards',
      icon: Medal,
      color: 'bg-rose-50 text-rose-700',
    },
    {
      id: 'food',
      title: isBn ? 'আপ্যায়ন ও প্রীতি ভোজ ব্যবস্থা' : 'Food Arrangement',
      subtitle: isBn ? 'মধ্যাহ্নভোজ ও ঐতিহ্যবাহী আপ্যায়ন বিবরণী' : 'Traditional feast & banquet info',
      icon: UtensilsCrossed,
      color: 'bg-orange-50 text-orange-700',
    },
    {
      id: 'gallery',
      title: isBn ? 'বার্ষিক অনুষ্ঠানের ছবি গ্যালারি' : 'Program Gallery',
      subtitle: isBn ? '১২০+ স্মরণীয় মুহূর্তের আলোকচিত্র' : '120+ captured high-res moments',
      icon: ImageIcon,
      color: 'bg-teal-50 text-teal-700',
      action: onNavigateGallery,
    },
    {
      id: 'report',
      title: isBn ? 'অনুষ্ঠান বিবরণী ও মূল্যায়ন রিপোর্ট' : 'Program Report',
      subtitle: isBn ? 'বার্ষিক সভার সারসংক্ষেপ ও ভবিষ্যৎ পরিকল্পনা' : 'Official summary & next roadmap',
      icon: FileText,
      color: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Back Button */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-800 p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'ফিরে যান' : 'Back'}</span>
        </button>
      </div>

      {/* Hero Banner (Matches Prototype Screen 4) */}
      <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-lg border border-blue-700/50 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isBn ? 'বার্ষিক মহোৎসব ২০২৬' : 'Grand Annual Festival 2026'}</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-black text-white leading-tight">
            {isBn ? 'বার্ষিক অনুষ্ঠান ২০২৬ (Annual Program)' : 'Annual Program 2026'}
          </h1>

          <div className="pt-2 flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs text-blue-200">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-300" />
              <span>{isBn ? '২৫ ডিসেম্বর ২০২৬' : '25 December 2026'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-rose-300" />
              <span>{isBn ? 'কাঞ্চনা উচ্চ বিদ্যালয় মাঠ, সোনারগাঁও' : 'Kanchana High School Field'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 10 Sub-sections List Menu (Matches Prototype Screen 4) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {sections.map(sec => {
          const Icon = sec.icon;
          const isSelected = activeSection === sec.id;

          return (
            <div key={sec.id}>
              <div
                onClick={() => {
                  if (sec.action) {
                    sec.action();
                  } else {
                    setActiveSection(isSelected ? null : sec.id);
                  }
                }}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className={`p-2.5 rounded-2xl ${sec.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-snug">
                      {sec.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{sec.subtitle}</p>
                  </div>
                </div>

                <ChevronRight
                  className={`w-4 h-4 text-slate-400 transition transform ${
                    isSelected ? 'rotate-90 text-blue-600' : ''
                  }`}
                />
              </div>

              {/* Accordion Content Details */}
              {isSelected && (
                <div className="p-4 bg-slate-50 text-xs text-slate-700 space-y-2 border-t border-slate-100 animate-in fade-in">
                  {sec.id === 'schedule' && (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="font-bold text-blue-800">সকাল ৯:০০ টা:</span> জাতীয় পতাকা উত্তোলন ও সমবেত জাতীয় সঙ্গীত পরিবেশন
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="font-bold text-blue-800">সকাল ১০:০০ টা:</span> বার্ষিক ক্রীড়া প্রতিযোগিতার বিভিন্ন পর্ব শুরু
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="font-bold text-blue-800">দুপুর ১:৩০ টা:</span> নামাজ ও মধ্যাহ্নভোজ বিরতি
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="font-bold text-blue-800">বিকাল ৩:০০ টা:</span> গুণীজন ও কৃতি শিক্ষার্থী সংবর্ধনা পর্ব
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                        <span className="font-bold text-blue-800">সন্ধ্যা ৬:০০ টা:</span> পুরস্কার বিতরণ ও সাংস্কৃতিক সন্ধ্যা
                      </div>
                    </div>
                  )}

                  {sec.id === 'guests' && (
                    <div className="space-y-2">
                      <div className="p-3 bg-white rounded-xl border border-slate-200">
                        <span className="font-bold text-purple-900 block">প্রধান অতিথি:</span>
                        <span>উপজেলা নির্বাহী কর্মকর্তা (ইউএনও), সোনারগাঁও</span>
                      </div>
                      <div className="p-3 bg-white rounded-xl border border-slate-200">
                        <span className="font-bold text-purple-900 block">বিশেষ অতিথি:</span>
                        <span>চেয়ারম্যান, কাঞ্চনা ইউনিয়ন পরিষদ এবং স্থানীয় শিক্ষার্থীবৃন্দ</span>
                      </div>
                    </div>
                  )}

                  {sec.id === 'speakers' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 leading-relaxed">
                      কাঞ্চনার বরেণ্য শিক্ষাবিদ ও অবসরপ্রাপ্ত প্রধান শিক্ষক জনাব একেএম সামসুল হক এবং ক্লাবের প্রতিষ্ঠাতা নেতৃবৃন্দ বক্তব্য রাখবেন।
                    </div>
                  )}

                  {sec.id === 'awards' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5">
                      <p>🏆 চ্যাম্পিয়ন দল: আকর্ষণীয় গোল্ডেন ট্রফি ও নগদ প্রাইজমানি</p>
                      <p>🥈 রানার-আপ: সিলভার ট্রফি ও সম্মাননা স্মারক</p>
                      <p>🏅 সকল অংশগ্রহণকারীর জন্য বিশেষ শুভেচ্ছা মেডেল</p>
                    </div>
                  )}

                  {sec.id === 'students' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 leading-relaxed">
                      কাঞ্চনা এলাকার ২৫ জন জিপিএ-৫ প্রাপ্ত এসএসসি ও এইচএসসি শিক্ষার্থীকে ক্লাবের পক্ষ থেকে ক্রেস্ট ও শিক্ষা সহায়তা উপহার প্রদান করা হবে।
                    </div>
                  )}

                  {sec.id === 'honors' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 leading-relaxed">
                      চিকিৎসা সেবা ও সমাজ সংস্কারে অনন্য অবদানের জন্য ২ জন বর্ষীয়ান নাগরিককে আজীবন সম্মাননা স্মারক প্রদান।
                    </div>
                  )}

                  {sec.id === 'food' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 leading-relaxed">
                      অনুষ্ঠানে আগত সকল সদস্য, আমন্ত্রিত অতিথি ও শুভাকাঙ্ক্ষীদের জন্য ঐতিহ্যবাহী মোরগ পোলাও, ফিরনি ও কোমল পানীয়ের সুব্যবস্থা থাকবে।
                    </div>
                  )}

                  {sec.id === 'report' && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 leading-relaxed">
                      বার্ষিক সাধারণ সভার নিরীক্ষিত হিসাব ও ক্লাব পরিচালনা পর্যালোচনার বিস্তারিত রিপোর্ট বুকলেট আকারে বিতরণ করা হবে।
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
