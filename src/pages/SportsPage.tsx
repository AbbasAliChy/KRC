import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { SportsCompetition } from '../types';
import {
  Trophy,
  Medal,
  Award,
  ArrowLeft,
  Calendar,
  Users,
  Search,
  Sparkles,
} from 'lucide-react';

interface SportsPageProps {
  sports: SportsCompetition[];
  onBack: () => void;
  onNavigateGallery: () => void;
}

export const SportsPage: React.FC<SportsPageProps> = ({
  sports,
  onBack,
  onNavigateGallery,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [activeTab, setActiveTab] = useState<'all' | 'results' | 'photos'>('all');

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-800 p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'বার্ষিক অনুষ্ঠান' : 'Annual Program'}</span>
        </button>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-5 text-white shadow-md space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
          <Trophy className="w-3 h-3" />
          <span>{isBn ? 'বার্ষিক ক্রীড়া ২০২৬' : 'Sports 2026'}</span>
        </div>
        <h2 className="text-xl font-black text-white tracking-tight">
          {isBn ? 'ক্রীড়া প্রতিযোগিতা ও ফলাফল' : 'Sports Competitions & Results'}
        </h2>
        <p className="text-xs text-emerald-100">
          {isBn
            ? 'কাঞ্চনা রেনেসাঁ ক্লাব বার্ষিক টুর্নামেন্ট ও চ্যাম্পিয়ন তালিকা'
            : 'Tournament winners, runner-ups & participants'}
        </p>
      </div>

      {/* Tabs (Matches Prototype Screen 4a: All Sports, Results, Photos) */}
      <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <button
          onClick={() => setActiveTab('all')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'all'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'সকল খেলা (All Sports)' : 'All Sports'}
        </button>

        <button
          onClick={() => setActiveTab('results')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'results'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'ফলাফল (Results)' : 'Results'}
        </button>

        <button
          onClick={() => {
            setActiveTab('photos');
            onNavigateGallery();
          }}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeTab === 'photos'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'ছবি (Photos)' : 'Photos'}
        </button>
      </div>

      {/* Sports List (Matches Prototype Screen 4a) */}
      <div className="space-y-3">
        {sports.map(item => (
          <div
            key={item.id}
            className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-sm transition"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {item.category}
                </span>
                <h3 className="font-bold text-sm text-slate-900 leading-snug">
                  {isBn ? item.name : item.nameEn}
                </h3>
              </div>

              {/* Trophy Badge */}
              <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 shrink-0 shadow-xs">
                {item.trophyType === 'gold' ? (
                  <Trophy className="w-5 h-5 fill-amber-400 text-amber-600" />
                ) : item.trophyType === 'silver' ? (
                  <Trophy className="w-5 h-5 fill-slate-300 text-slate-500" />
                ) : (
                  <Medal className="w-5 h-5 fill-amber-300 text-amber-600" />
                )}
              </div>
            </div>

            {/* Results Grid */}
            <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  {isBn ? 'চ্যাম্পিয়ন / বিজয়ী:' : 'Winner:'}
                </span>
                <span className="font-bold text-emerald-800 font-medium">
                  {isBn ? item.winner : item.winnerEn}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/70 pt-1.5">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  {isBn ? 'রানার-আপ:' : 'Runner-up:'}
                </span>
                <span className="font-semibold text-slate-700">
                  {isBn ? item.runnerUp : item.runnerUpEn}
                </span>
              </div>
            </div>

            {/* Footer meta */}
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{isBn ? item.date : item.dateEn}</span>
              </span>

              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>{item.participantsCount} {isBn ? 'জন প্রতিযোগী' : 'Participants'}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
