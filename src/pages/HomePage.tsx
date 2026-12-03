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
  Sparkles,
  Clock,
  Droplet,
  Plus,
  ShieldCheck,
  BookOpen,
  HeartHandshake,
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
  const { hasPermission, isPendingApproval, currentUser } = useAuth();
  const isBn = language === 'bn';
  const isAdminOrDev = hasPermission(['super_admin', 'admin']);

  const quickActions = [
    { id: 'bloodBank', label: isBn ? 'রক্তদান' : 'Blood Bank', icon: Droplet, color: 'bg-rose-50 text-rose-600' },
    { id: 'members', label: isBn ? 'সদস্যবৃন্দ' : 'Members', icon: Users, color: 'bg-blue-50 text-blue-700' },
    { id: 'events', label: isBn ? 'অনুষ্ঠান' : 'Events', icon: Calendar, color: 'bg-emerald-50 text-emerald-700' },
    { id: 'notices', label: isBn ? 'নোটিশ' : 'Notices', icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { id: 'gallery', label: isBn ? 'গ্যালারি' : 'Gallery', icon: ImageIcon, color: 'bg-purple-50 text-purple-700' },
    { id: 'committee', label: isBn ? 'কমিটি' : 'Committee', icon: Users2, color: 'bg-sky-50 text-sky-700' },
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
      {/* Pending Approval Gate Notice (Google / Email new registrants) */}
      {isPendingApproval && currentUser && (
        <div
          onClick={() => onNavigate('myProfile')}
          className="mx-1 sm:mx-0 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 shadow-xs cursor-pointer hover:bg-amber-100/70 transition"
        >
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 text-xs space-y-0.5">
            <div className="font-black text-amber-900 flex items-center justify-between gap-2">
              <span>{isBn ? 'সদস্যপদ অনুমোদনের অপেক্ষায় (Pending)' : 'Membership Pending Approval'}</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-amber-200 text-amber-900">
                {currentUser.memberId}
              </span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              {isBn
                ? 'আপনার অ্যাকাউন্টটি নিবন্ধিত হয়েছে, তবে অ্যাডমিন অনুমোদন না হওয়া পর্যন্ত সদস্য ডিরেক্টরি, রক্তদাতা তথ্য ও সভার বিবরণী সীমিত থাকবে।'
                : 'Your account is pending Admin approval. Full member directory, blood donor contacts, and meetings remain restricted until approved.'}
            </p>
          </div>
        </div>
      )}

      {/* 1. HERO BANNER */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900 mx-1 sm:mx-0">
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
              {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব ডিজিটাল প্ল্যাটফর্ম' : 'Kanchana Renaissance Club Official Platform'}
            </p>
          </div>
        </div>
      </div>

      {/* 2. EMERGENCY BLOOD DONOR HUB CALLOUT BANNER */}
      <div
        onClick={() => onNavigate('bloodBank')}
        className="p-3.5 sm:p-4 bg-gradient-to-r from-rose-700 via-rose-800 to-red-950 text-white rounded-3xl shadow-md border border-rose-600/40 flex items-center justify-between cursor-pointer hover:shadow-lg transition mx-1 sm:mx-0 group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-2xl bg-white/20 backdrop-blur-xs text-white shrink-0 group-hover:scale-105 transition">
            <Droplet className="w-5 h-5 fill-white text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-sm truncate">{isBn ? 'কাঞ্চনা জরুরি রক্তদান সেবা' : 'Emergency Blood Donors'}</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black uppercase shrink-0">
                {isBn ? 'জরুরি' : 'Live'}
              </span>
            </div>
            <p className="text-[11px] text-rose-100 truncate mt-0.5">
              {isBn ? 'কাঞ্চনা ও সাতকানিয়া এলাকার রক্তদাতা খুঁজুন বা রক্তদাতা হিসেবে যুক্ত হোন →' : 'Find blood donors across Satkania & Kanchana instantly →'}
            </p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-white shrink-0 ml-2" />
      </div>

      {/* 3. QUICK ACTIONS GRID */}
      <div className="px-1 sm:px-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isBn ? 'ক্লাব সেবা ও মেনু' : 'Club Services'}
          </h3>
          <button
            onClick={() => onNavigate('more')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {t('viewAll')}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {quickActions.map(action => {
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

      {/* 4. UPCOMING EVENT SECTION (Clean Real State) */}
      <div className="px-1 sm:px-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isBn ? 'আসন্ন অনুষ্ঠান ও কার্যক্রম' : 'Upcoming Event'}
          </h3>
          <button
            onClick={() => onNavigate('events')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {t('viewAll')}
          </button>
        </div>

        {upcomingEvent ? (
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
        ) : (
          <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-slate-800">
                  {isBn ? 'বর্তমানে কোনো নির্ধারিত ইভেন্ট নেই' : 'No upcoming events scheduled'}
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {isBn ? 'নতুন ইভেন্ট ঘোষিত হলে এখানে নোটিফিকেশন পাবেন।' : 'New events will be posted here.'}
                </p>
              </div>
            </div>
            {isAdminOrDev && (
              <button
                onClick={() => onNavigate('admin')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shrink-0 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'ইভেন্ট যোগ' : 'Add'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 5. LATEST NOTICE SECTION (Clean Real State) */}
      <div className="px-1 sm:px-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {isBn ? 'জরুরি নোটিশ বোর্ড' : 'Notice Board'}
          </h3>
          <button
            onClick={() => onNavigate('notices')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {t('viewAll')}
          </button>
        </div>

        {latestNotice ? (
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
        ) : (
          <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-slate-800">
                  {isBn ? 'সকল তথ্য আপ-টু-ডেট রয়েছে' : 'All notices are up to date'}
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {isBn ? 'নতুন কোনো নোটিশ এখন অপেক্ষমাণ নেই।' : 'No new notices published yet.'}
                </p>
              </div>
            </div>
            {isAdminOrDev && (
              <button
                onClick={() => onNavigate('admin')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'নোটিশ দিন' : 'Notice'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 6. CLUB OVERVIEW & MISSION CARD */}
      <div className="px-1 sm:px-0">
        <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-4 sm:p-5 text-white shadow-md border border-blue-800/80">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              {isBn ? 'আমাদের অঙ্গীকার ও পরিচিতি' : 'About KRC'}
            </span>
          </div>

          <h3 className="font-bold text-sm sm:text-base text-white leading-snug">
            {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
          </h3>

          <p className="text-xs text-blue-100/90 mt-1.5 leading-relaxed">
            {isBn
              ? 'চট্টগ্রাম জেলার সাতকানিয়া উপজেলার ঐতিহ্যবাহী কাঞ্চনা এলাকার যুবসমাজ ও গণমানুষের ঐক্য, শিক্ষা, সংস্কৃতি, রক্তদান ও সমাজসেবামূলক কর্মকাণ্ডের অন্যতম মিলনমেলা।'
              : 'Dedicated community club in Kanchana, Satkania, Chittagong, serving through education, blood donation, culture, and social welfare.'}
          </p>

          <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between">
            <span className="text-[11px] text-blue-200">
              {isBn ? 'সাতকানিয়া, চট্টগ্রাম' : 'Satkania, Chittagong'}
            </span>
            <button
              onClick={() => onNavigate('about')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
            >
              <span>{isBn ? 'গঠনতন্ত্র ও বিবরণ' : 'Read Constitution'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
