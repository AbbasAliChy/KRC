import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  Calendar,
  MapPin,
  ArrowRight,
  Users,
  Image as ImageIcon,
  Users2,
  CalendarCheck,
  CircleDollarSign,
  HeartHandshake,
  Sparkles,
  PhoneCall,
  Clock,
} from 'lucide-react';
import { ClubEvent, Notice, CommitteeTerm, ClubActivity } from '../types';

interface HomePageProps {
  onNavigate: (screen: string, param?: string) => void;
  upcomingEvent?: ClubEvent;
  latestNotice?: Notice;
  currentCommittee?: CommitteeTerm;
  activities: ClubActivity[];
}

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  upcomingEvent,
  latestNotice,
  currentCommittee,
  activities,
}) => {
  const { language, t } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';

  const quickActions = [
    { id: 'members', label: isBn ? 'সদস্যবৃন্দ' : 'Members', icon: Users, color: 'bg-blue-50 text-blue-700' },
    { id: 'events', label: isBn ? 'অনুষ্ঠান' : 'Events', icon: Calendar, color: 'bg-emerald-50 text-emerald-700' },
    { id: 'notices', label: isBn ? 'নোটিশ' : 'Notices', icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { id: 'gallery', label: isBn ? 'গ্যালারি' : 'Gallery', icon: ImageIcon, color: 'bg-purple-50 text-purple-700' },
    { id: 'committee', label: isBn ? 'কমিটি' : 'Committee', icon: Users2, color: 'bg-sky-50 text-sky-700' },
    { id: 'annualProgram', label: isBn ? 'বার্ষিক অনুষ্ঠান' : 'Annual Program', icon: Sparkles, color: 'bg-rose-50 text-rose-700' },
    { id: 'meetings', label: isBn ? 'সভাসমূহ' : 'Meetings', icon: CalendarCheck, color: 'bg-teal-50 text-teal-700' },
    {
      id: 'finance',
      label: isBn ? 'আর্থিক হিসাব' : 'Finance',
      icon: CircleDollarSign,
      color: 'bg-indigo-50 text-indigo-700',
      locked: !hasPermission(['super_admin', 'admin', 'treasurer']),
    },
  ];

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200">
      {/* 1. HERO BANNER (Matches Prototype Screen 1 & Screen 4) */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900 mx-3 sm:mx-0">
        <div className="h-44 sm:h-52 w-full relative">
          <img
            src="https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1000&q=80"
            alt="Kanchana Renaissance Club"
            className="w-full h-full object-cover brightness-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-blue-950 via-blue-900/40 to-transparent"></div>

          {/* Banner Text Overlay */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white flex flex-col justify-end">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider w-fit mb-1.5 shadow-xs">
              {isBn ? 'একটি আলোকিত সমাজ' : 'Enlightened Community'}
            </span>
            <h2 className="text-base sm:text-xl font-black text-white leading-tight tracking-tight">
              {isBn ? 'ঐক্য • উন্নয়ন • সেবা' : 'Unity • Development • Service'}
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 font-medium mt-0.5">
              {isBn ? 'একটি সুন্দর আগামী গড়ার প্রত্যয়ে' : 'Together for a Better Tomorrow'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. QUICK ACTIONS ROW */}
      <div className="px-3 sm:px-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isBn ? 'দ্রুত সেবা ও মেনু' : 'Quick Actions'}
          </h3>
          <button
            onClick={() => onNavigate('more')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {t('viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {quickActions.slice(0, 4).map(action => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => onNavigate(action.id)}
                className="flex flex-col items-center justify-center p-2.5 bg-white rounded-2xl border border-slate-100 shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer group"
              >
                <div className={`p-2.5 rounded-xl ${action.color} group-hover:scale-110 transition`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-800 mt-1.5 truncate max-w-full">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. UPCOMING EVENT CARD (Matches Prototype Screen 1 & Screen 4) */}
      {upcomingEvent && (
        <div className="px-3 sm:px-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isBn ? 'আসন্ন কার্যক্রম / ইভেন্ট' : 'Upcoming Event'}
            </h3>
            <button
              onClick={() => onNavigate('events')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              {t('viewAll')}
            </button>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:shadow-md transition">
            <div className="flex gap-3.5 items-start">
              <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-slate-100 bg-slate-800 shadow-xs">
                <img
                  src={upcomingEvent.coverImage}
                  alt={upcomingEvent.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-bold">
                  {isBn ? 'আসন্ন' : 'Upcoming'}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-slate-900 leading-snug line-clamp-1">
                  {isBn ? upcomingEvent.title : upcomingEvent.titleEn}
                </h4>

                <div className="mt-1.5 space-y-1 text-xs text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{isBn ? upcomingEvent.date : upcomingEvent.dateEn}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span className="truncate">{isBn ? upcomingEvent.location : upcomingEvent.locationEn}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {upcomingEvent.participantsCount} {isBn ? 'জন নিবন্ধিত' : 'RSVPed'}
                  </span>
                  <button
                    onClick={() => onNavigate('eventDetails', upcomingEvent.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition shadow-xs cursor-pointer"
                  >
                    <span>{t('viewDetails')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. LATEST NOTICE CARD (Matches Prototype Screen 1 & Screen 4) */}
      {latestNotice && (
        <div className="px-3 sm:px-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isBn ? 'গুরুত্বপূর্ণ নোটিশ' : 'Latest Notice'}
            </h3>
            <button
              onClick={() => onNavigate('notices')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              {t('viewAll')}
            </button>
          </div>

          <div
            onClick={() => onNavigate('notices')}
            className="p-4 bg-gradient-to-r from-amber-50 to-orange-50/60 rounded-2xl border border-amber-200/90 shadow-xs hover:border-amber-300 transition cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white shadow-xs">
                {isBn ? 'জরুরি নোটিশ' : 'Urgent Notice'}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {isBn ? latestNotice.publishDate : latestNotice.publishDateEn}
              </span>
            </div>

            <h4 className="font-bold text-sm text-slate-900 leading-snug">
              {isBn ? latestNotice.title : latestNotice.titleEn}
            </h4>

            <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {isBn ? latestNotice.content : latestNotice.contentEn}
            </p>

            <div className="mt-2.5 flex items-center justify-end text-xs font-bold text-blue-800">
              <span className="flex items-center gap-1">
                {isBn ? 'বিস্তারিত নোটিশ পড়ুন' : 'Read Notice'}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 5. CURRENT COMMITTEE PREVIEW (Matches Prototype Screen 1) */}
      {currentCommittee && (
        <div className="px-3 sm:px-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {isBn ? 'কার্যনির্বাহী কমিটি' : 'Current Committee'}
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">{currentCommittee.term}</span>
            </div>
            <button
              onClick={() => onNavigate('committee')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              {t('viewAll')}
            </button>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
            <div className="grid grid-cols-3 gap-2 text-center">
              {currentCommittee.members.slice(0, 3).map(mem => (
                <div
                  key={mem.id}
                  onClick={() => onNavigate('members', mem.memberId)}
                  className="flex flex-col items-center p-2 rounded-xl hover:bg-slate-50 transition cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-blue-600/60 shadow-xs mb-1.5">
                    <img src={mem.avatarUrl} alt={mem.name} className="w-full h-full object-cover" />
                  </div>
                  <h5 className="font-bold text-xs text-slate-900 leading-tight truncate max-w-full">
                    {isBn ? mem.name : mem.nameEn}
                  </h5>
                  <span className="text-[10px] font-semibold text-blue-700 mt-0.5">
                    {isBn ? mem.position : mem.positionEn}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-center">
              <button
                onClick={() => onNavigate('committee')}
                className="text-xs font-bold text-blue-800 hover:text-blue-900 flex items-center gap-1"
              >
                <span>{isBn ? 'পূর্ণাঙ্গ কমিটি তালিকা দেখুন' : 'View Full Committee (2026-2027)'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. RECENT ACTIVITIES PHOTO GRID (Matches Prototype Screen 4) */}
      <div className="px-3 sm:px-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isBn ? 'সাম্প্রতিক কার্যক্রম' : 'Latest Activities'}
          </h3>
          <button
            onClick={() => onNavigate('activities')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {t('viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {activities.slice(0, 2).map(act => (
            <div
              key={act.id}
              onClick={() => onNavigate('activities')}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-md transition cursor-pointer"
            >
              <div className="h-28 w-full relative">
                <img src={act.images[0]} alt="" className="w-full h-full object-cover" />
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[9px] font-semibold">
                  {isBn ? act.date : act.dateEn}
                </span>
              </div>
              <div className="p-2.5">
                <h5 className="font-bold text-xs text-slate-900 truncate">
                  {isBn ? act.title : act.titleEn}
                </h5>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                  {isBn ? act.location : act.locationEn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
