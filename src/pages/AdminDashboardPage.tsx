import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { UserProfile, Notice, ClubEvent, FinancialSummary } from '../types';
import { Badge } from '../components/common/Badge';
import {
  ShieldAlert,
  Users,
  Clock,
  Bell,
  Calendar,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  XCircle,
  Plus,
  ArrowRight,
  Activity,
  FileText,
  Lock,
  Database,
  HelpCircle,
  ExternalLink,
  X,
  Download,
  Copy,
  Check,
} from 'lucide-react';

interface AdminDashboardPageProps {
  members: UserProfile[];
  notices: Notice[];
  events: ClubEvent[];
  financeSummary: FinancialSummary;
  onApproveMember: (id: string) => void;
  onRejectMember: (id: string) => void;
  onNavigate: (screen: string, param?: string) => void;
  onOpenCreateNotice: () => void;
  onOpenCreateEvent: () => void;
  onOpenAddTransaction: () => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  members,
  notices,
  events,
  financeSummary,
  onApproveMember,
  onRejectMember,
  onNavigate,
  onOpenCreateNotice,
  onOpenCreateEvent,
  onOpenAddTransaction,
}) => {
  const { language } = useLanguage();
  const { hasPermission, loginAsDemoUser, isDemoMode } = useAuth();
  const isBn = language === 'bn';
  const [showDatabaseGuide, setShowDatabaseGuide] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isFixCopied, setIsFixCopied] = useState(false);

  const handleCopySql = async () => {
    try {
      const res = await fetch('/supabase-schema.sql');
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      alert(isBn ? 'কপি ব্যর্থ হয়েছে। নিচের ডাউনলোড বাটনে ক্লিক করুন।' : 'Copy failed. Please download the file.');
    }
  };

  const handleCopyFixSql = async () => {
    const fixSql = `-- =======================================================
-- KANCHANA RENAISSANCE CLUB - PERMISSION & RLS FIX SCRIPT
-- RUN THIS IN SUPABASE SQL EDITOR TO FIX 'permission denied for table profiles'
-- =======================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

-- Allow public and authenticated users to read member profiles
ALTER TABLE IF EXISTS profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Profiles are viewable by all users" ON profiles;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON profiles;
CREATE POLICY "Profiles are viewable by all users"
  ON profiles FOR SELECT TO anon, authenticated
  USING (true);

-- Allow public registration
DROP POLICY IF EXISTS "Users can insert initial pending profile" ON profiles;
CREATE POLICY "Users can insert initial pending profile"
  ON profiles FOR INSERT TO anon, authenticated
  WITH CHECK (
    (auth.uid() = id AND role = 'guest' AND status = 'Pending')
    OR (auth.uid() IS NULL AND role = 'guest' AND status = 'Pending')
    OR auth_has_role('admin', 'super_admin')
  );`;

    try {
      await navigator.clipboard.writeText(fixSql);
      setIsFixCopied(true);
      setTimeout(() => setIsFixCopied(false), 2500);
    } catch {
      alert(isBn ? 'কপি ব্যর্থ হয়েছে।' : 'Copy failed.');
    }
  };

  const pendingMembers = members.filter(m => m.status === 'Pending');
  const activeMembers = members.filter(m => m.status === 'Active');

  const canAccessAdmin = hasPermission(['super_admin', 'admin', 'secretary', 'treasurer']);

  if (!canAccessAdmin) {
    return (
      <div className="py-12 px-4 text-center max-w-sm mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">
            {isBn ? 'অ্যাডমিন অনুমতি আবশ্যক' : 'Admin Privileges Required'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn
              ? 'এই ড্যাশবোর্ড কেবল ক্লাব প্রশাসক, সাধারণ সম্পাদক ও সভাপতিমণ্ডলীর জন্য।'
              : 'This dashboard is restricted to system administrators and club officials.'}
          </p>
        </div>
        {isDemoMode ? (
          <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-xs text-blue-900 space-y-2">
            <p className="font-semibold">{isBn ? 'স্যান্ডবক্স ডেমো মোডে পরীক্ষার জন্য:' : 'Sandbox Demo Mode Testing:'}</p>
            <button
              onClick={() => loginAsDemoUser('super_admin')}
              className="w-full py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
            >
              👑 {isBn ? 'সুপার অ্যাডমিন (President) হিসেবে প্রবেশ করুন' : 'Test as Super Admin'}
            </button>
          </div>
        ) : (
          <div className="p-3 bg-slate-100 rounded-2xl border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold block text-slate-900">🔒 {isBn ? 'লাইভ প্রোডাকশন মোড' : 'Live Production Mode'}</span>
            <span>{isBn ? 'অনুগ্রহ করে অনুমোদিত অ্যাডমিনিস্ট্রেটর অ্যাকাউন্ট দিয়ে সাইন ইন করুন।' : 'Please sign in with an authorized club administrator account.'}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white p-5 rounded-3xl shadow-md border border-slate-800 space-y-1">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
            <ShieldAlert className="w-3 h-3" />
            <span>{isBn ? 'অ্যাডমিন কন্ট্রোল সেন্টার' : 'Admin Control Center'}</span>
          </div>

          <span className="text-[11px] text-blue-200 font-mono">
            {new Date().toLocaleDateString()}
          </span>
        </div>

        <h2 className="text-xl font-black text-white tracking-tight">
          {isBn ? 'অ্যাডমিন ড্যাশবোর্ড (Overview)' : 'Admin Dashboard (Overview)'}
        </h2>
        <p className="text-xs text-blue-200">
          {isBn
            ? 'সদস্য অনুমোদন, নোটিশ প্রকাশ, আর্থিক তদারকি ও সামগ্রিক নিয়ন্ত্রণ'
            : 'Member verification, notice publishing and audit controls'}
        </p>
      </div>

      {/* Database Integration Status Bar */}
      <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        isDemoMode
          ? 'bg-amber-50/70 border-amber-200 text-amber-950'
          : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl shrink-0 ${isDemoMode ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">
                {isBn ? 'ডাটাবেজ স্ট্যাটাস:' : 'Database Status:'}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isDemoMode ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
              }`}>
                {isDemoMode ? (isBn ? 'স্যান্ডবক্স ডেমো মোড' : 'Sandbox Demo Mode') : (isBn ? 'সুপাবেস লাইভ' : 'Supabase Live')}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {isDemoMode
                ? (isBn ? 'অ্যাপের সমস্ত ফিচার ডেমো ডাটা দিয়ে সম্পূর্ণ সচল ও সংরক্ষিত।' : 'All features active in sandbox test mode.')
                : (isBn ? 'লাইভ সুপাবেস ডাটাবেজের সাথে সংযুক্ত।' : 'Connected to live Supabase backend.')}
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowDatabaseGuide(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold transition shadow-2xs shrink-0 cursor-pointer text-xs"
        >
          <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
          <span>{isBn ? 'সহজ সংযোগ নির্দেশিকা' : 'Connection Guide'}</span>
        </button>
      </div>

      {/* Metric Cards Grid (Matches Prototype Admin Dashboard Overview) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {/* Pending Members */}
        <div
          onClick={() => onNavigate('members')}
          className="bg-white p-3.5 rounded-2xl border border-amber-200/90 shadow-xs hover:border-amber-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'অপেক্ষমাণ সদস্য' : 'Pending Members'}
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-xl font-black text-amber-600 block mt-1 font-mono">
            {pendingMembers.length}
          </span>
          <span className="text-[10px] text-blue-700 font-bold hover:underline mt-1 block">
            {isBn ? 'সব দেখুন →' : 'View All →'}
          </span>
        </div>

        {/* Total Members */}
        <div
          onClick={() => onNavigate('members')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-blue-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'মোট সদস্য' : 'Total Members'}
            </span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-xl font-black text-blue-900 block mt-1 font-mono">
            {members.length}
          </span>
          <span className="text-[10px] text-blue-700 font-bold hover:underline mt-1 block">
            {isBn ? 'সব দেখুন →' : 'View All →'}
          </span>
        </div>

        {/* Today's / Active Notices */}
        <div
          onClick={() => onNavigate('notices')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-blue-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'মোট নোটিশ' : "Notices"}
            </span>
            <Bell className="w-4 h-4 text-purple-600" />
          </div>
          <span className="text-xl font-black text-purple-900 block mt-1 font-mono">
            {notices.length}
          </span>
          <span className="text-[10px] text-blue-700 font-bold hover:underline mt-1 block">
            {isBn ? 'সব দেখুন →' : 'View All →'}
          </span>
        </div>

        {/* Upcoming Events */}
        <div
          onClick={() => onNavigate('events')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-blue-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'আসন্ন ইভেন্ট' : 'Upcoming Events'}
            </span>
            <Calendar className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-xl font-black text-emerald-900 block mt-1 font-mono">
            {events.filter(e => e.status === 'upcoming').length}
          </span>
          <span className="text-[10px] text-blue-700 font-bold hover:underline mt-1 block">
            {isBn ? 'সব দেখুন →' : 'View All →'}
          </span>
        </div>

        {/* Total Donations / Income */}
        <div
          onClick={() => onNavigate('finance')}
          className="bg-white p-3.5 rounded-2xl border border-emerald-200/90 shadow-xs hover:border-emerald-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'মোট অনুদান ও আয়' : 'Total Income'}
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-base sm:text-lg font-black text-emerald-800 block mt-1 font-mono">
            ৳ {financeSummary.totalIncome.toLocaleString()}
          </span>
          <span className="text-[10px] text-emerald-700 font-bold hover:underline mt-1 block">
            {isBn ? 'বিস্তারিত হিসাব →' : 'View Details →'}
          </span>
        </div>

        {/* Total Expenses */}
        <div
          onClick={() => onNavigate('finance')}
          className="bg-white p-3.5 rounded-2xl border border-rose-200/90 shadow-xs hover:border-rose-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'মোট ব্যয়' : 'Total Expenses'}
            </span>
            <TrendingDown className="w-4 h-4 text-rose-600" />
          </div>
          <span className="text-base sm:text-lg font-black text-rose-800 block mt-1 font-mono">
            ৳ {financeSummary.totalExpense.toLocaleString()}
          </span>
          <span className="text-[10px] text-rose-700 font-bold hover:underline mt-1 block">
            {isBn ? 'বিস্তারিত ব্যয় →' : 'View Details →'}
          </span>
        </div>
      </div>

      {/* Admin Quick Action Buttons Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          {isBn ? 'অ্যাডমিন দ্রুত অ্যাকশন' : 'Admin Quick Actions'}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            onClick={onOpenCreateNotice}
            className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নোটিশ তৈরি' : 'Create Notice'}</span>
          </button>

          <button
            onClick={onOpenCreateEvent}
            className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'ইভেন্ট যোগ' : 'Create Event'}</span>
          </button>

          <button
            onClick={onOpenAddTransaction}
            className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/50 hover:bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer col-span-2 sm:col-span-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'লেনদেন এন্ট্রি' : 'Add Transaction'}</span>
          </button>
        </div>
      </div>

      {/* PENDING MEMBERS VERIFICATION & APPROVAL LIST */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              {isBn ? 'সদস্যপদ আবেদন ও যাচাই তালিকা' : 'Pending Member Approvals'}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
              {pendingMembers.length} {isBn ? 'জন' : ''}
            </span>
          </div>

          <button
            onClick={() => onNavigate('members')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            {isBn ? 'সকল সদস্য' : 'All Members'}
          </button>
        </div>

        {pendingMembers.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <CheckCircle2 className="w-8 h-8 mx-auto mb-1 text-emerald-500 opacity-60" />
            <span>{isBn ? 'বর্তমানে কোনো অপেক্ষমাণ সদস্য আবেদন নেই।' : 'No pending member applications.'}</span>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingMembers.map(member => (
              <div
                key={member.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-slate-200 bg-slate-800">
                    <img src={member.avatarUrl} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-900 truncate">
                      {isBn ? member.fullName : member.fullNameEn}
                    </h4>
                    <span className="text-[11px] font-mono font-bold text-blue-700 block">
                      {member.memberId} • {member.mobile}
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">{member.email}</span>
                  </div>
                </div>

                {/* Approve & Reject Actions */}
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    onClick={() => onRejectMember(member.id)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 font-bold transition cursor-pointer shadow-xs"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{isBn ? 'প্রত্যাখ্যান' : 'Reject'}</span>
                  </button>

                  <button
                    onClick={() => onApproveMember(member.id)}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'অনুমোদন (Approve)' : 'Approve'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RECENT ACTIVITIES LOG (Matches Prototype Admin Recent Activities) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-slate-400" />
          <span>{isBn ? 'সাম্প্রতিক সিস্টেম অডিট লগ' : 'Recent Activities'}</span>
        </h3>

        <div className="space-y-2 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {isBn ? 'নতুন সদস্য আবেদন জমা হয়েছে: CRK-005 (মাহমুদুল হাসান)' : 'New member registration: CRK-005'}
            </span>
            <span className="text-[10px] text-slate-400">১০ মি. আগে</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {isBn ? 'কোষাধ্যক্ষ কর্তৃক চাঁদা আদায় লিপিবদ্ধ: ৳ ১০,০০০' : 'Expense / Income logged: ৳ 10,000'}
            </span>
            <span className="text-[10px] text-slate-400">১ ঘণ্টা আগে</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {isBn ? 'নতুন নোটিশ প্রকাশিত হয়েছে: মাসিক সাধারণ সভা' : 'New notice published'}
            </span>
            <span className="text-[10px] text-slate-400">আজ</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <span className="font-medium text-slate-700">
              {isBn ? 'ফটো অ্যালবাম আপডেট: বার্ষিক অনুষ্ঠান ২০২৬' : 'Photo album updated: Annual Program 2026'}
            </span>
            <span className="text-[10px] text-slate-400">গতকাল</span>
          </div>
        </div>
      </div>

      {/* Database Connection Guide Modal (সহজ বাংলা নির্দেশিকা) */}
      {showDatabaseGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-5 sm:p-6 space-y-4">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-blue-800 rounded-xl">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm sm:text-base">
                    {isBn ? 'সুপাবেস (Supabase) ডাটাবেজ নির্দেশিকা' : 'Supabase Database Setup Guide'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাবের ক্লাউড ডাটাবেজ সংযোগ' : 'Connecting cloud database for KRC'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowDatabaseGuide(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Answer: Why and Is it required right now? */}
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1">
              <div className="flex items-center gap-1.5 font-black text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{isBn ? 'খুশির খবর: এখনই কোনো কিছু করা বাধ্যতামূলক নয়!' : 'Great News: Setup is optional right now!'}</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                {isBn
                  ? 'আপনার অ্যাপটি এই মুহূর্তে "ডেমো মোড"-এ শতভাগ কার্যকর। আপনি নতুন সদস্য যোগ করা, সদস্য অনুমোদন, নোটিশ প্রকাশ, আর্থিক হিসাব দেখা ইত্যাদি সকল ফিচার নিশ্চিন্তে ব্যবহার করতে পারবেন।'
                  : 'Your app is fully functional in Demo Mode right now. You can test all features without any setup.'}
              </p>
            </div>

            {/* Detailed Explanation */}
            <div className="space-y-3 text-xs text-slate-700">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <span>❓</span>
                  <span>{isBn ? 'সুপাবেস (Supabase) আসলে কী?' : 'What is Supabase?'}</span>
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isBn
                    ? 'সুপাবেস হলো একটি সুরক্ষিত অনলাইন ক্লাউড ডাটাবেজ। এটি ব্যবহার করলে আপনি ও ক্লাবের সকল সদস্য যেকোনো কম্পিউটার বা মোবাইল ফোন থেকে ক্লাবের আসল তথ্য (সদস্য তালিকা, চাঁদা, নোটিশ) ইন্টারনেটে রিয়েল-টাইমে দেখতে পাবেন।'
                    : 'Supabase is a secure cloud database storing members, notices, and financial transactions online.'}
                </p>
              </div>

              <h4 className="font-bold text-slate-900 pt-1">
                {isBn ? 'যদি আপনি ইন্টারনেটে লাইভ করতে চান, তবে সহজ ৪টি ধাপ:' : '4 Simple Steps to Connect Supabase:'}
              </h4>

              {/* Step 1 */}
              <div className="p-3 rounded-2xl border border-slate-200 bg-white space-y-1">
                <span className="font-bold text-blue-700 text-[11px] block">
                  {isBn ? '১. বিনামূল্যে অ্যাকাউন্ট তৈরি:' : '1. Free Account:'}
                </span>
                <p className="text-[11px] text-slate-600">
                  {isBn
                    ? 'ইন্টারনেটে supabase.com এ যান এবং আপনার Gmail দিয়ে "Start your project"-এ ক্লিক করে সাইন-আপ করুন (এটি সম্পূর্ণ ফ্রি)।'
                    : 'Visit supabase.com and sign up for free.'}
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-3 rounded-2xl border border-slate-200 bg-white space-y-1">
                <span className="font-bold text-blue-700 text-[11px] block">
                  {isBn ? '২. একটি প্রজেক্ট তৈরি করুন:' : '2. Create a Project:'}
                </span>
                <p className="text-[11px] text-slate-600">
                  {isBn
                    ? 'ড্যাশবোর্ডে "New Project" বাটনে ক্লিক করুন। নাম দিন "kanchana-club" এবং যেকোনো একটি সুরক্ষিত পাসওয়ার্ড দিন।'
                    : 'Click "New Project", name it "kanchana-club", and set a database password.'}
                </p>
              </div>

              {/* Step 3: SQL Schema with direct download & copy */}
              <div className="p-3.5 rounded-2xl border border-blue-200 bg-blue-50/50 space-y-2.5">
                <div>
                  <span className="font-bold text-blue-900 text-xs block">
                    {isBn ? '৩. supabase-schema.sql ফাইল কোথায় পাবেন এবং কী করবেন?' : '3. Where to get supabase-schema.sql?'}
                  </span>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {isBn
                      ? 'আপনাকে কোথাও খুঁজতে হবে না! নিচের বাটনে চাপ দিয়ে সরাসরি সম্পূর্ণ ফাইলটি ডাউনলোড বা কপি করে নিতে পারবেন:'
                      : 'You do not need to search for it! Copy or download directly below:'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition shadow-xs cursor-pointer ${
                      isCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-700 hover:bg-blue-800 text-white'
                    }`}
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? (isBn ? 'সম্পূর্ণ SQL কপি হয়েছে!' : 'SQL Copied!') : (isBn ? 'এক ক্লিকে সম্পূর্ণ SQL কপি করুন' : 'Copy SQL to Clipboard')}</span>
                  </button>

                  <a
                    href="/supabase-schema.sql"
                    download="supabase-schema.sql"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs transition shadow-2xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>{isBn ? 'ফাইলটি ডাউনলোড করুন (.sql)' : 'Download .sql File'}</span>
                  </a>
                </div>

                <p className="text-[11px] text-slate-500 pt-1">
                  👉 <strong>করণীয়:</strong> Supabase ড্যাশবোর্ডে বাম পাশের <strong>"SQL Editor"</strong>-এ গিয়ে <strong>"New query"</strong>-এ ক্লিক করে এই কোডগুলো পেস্ট করে <strong>"Run"</strong> বাটনে চাপ দিন।
                </p>

                {/* Quick Permission Fix Callout for 'permission denied for table profiles' */}
                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-300 text-amber-950 space-y-2 mt-2">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-amber-900">
                    <span>⚡</span>
                    <span>{isBn ? "'permission denied for table profiles' ত্রুটির দ্রুত সমাধান:" : "Quick Fix for 'permission denied' Error:"}</span>
                  </div>
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    {isBn
                      ? 'যদি আপনার অ্যাপে "permission denied for table profiles" দেখায়, তবে নিচের ছোট ফিক্স কোডটি কপি করে Supabase SQL Editor-এ রান করে দিন। এটি পোস্টগ্রিসের পারমিশন সঙ্গে সঙ্গে ঠিক করে দেবে:'
                      : 'If you see "permission denied for table profiles", run this quick fix snippet in Supabase SQL Editor:'}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyFixSql}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition shadow-xs cursor-pointer ${
                      isFixCopied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-800 hover:bg-amber-900 text-white'
                    }`}
                  >
                    {isFixCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isFixCopied ? (isBn ? 'ফিক্স কোড কপি হয়েছে!' : 'Fix SQL Copied!') : (isBn ? 'পারমিশন ফিক্স কোড কপি করুন (১ ক্লিক)' : 'Copy Quick Fix SQL')}</span>
                  </button>
                </div>
              </div>

              {/* Step 4: Environment Variables */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2">
                <span className="font-bold text-blue-900 text-xs block">
                  {isBn ? '৪. Project URL এবং anon key কোড দুটি কোথায় বসাবেন?' : '4. Where to put Project URL and anon key?'}
                </span>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isBn
                    ? 'সুপাবেসে Settings > API এ গিয়ে Project URL এবং anon public key দুটি কপি করুন। এরপর আপনি এই চ্যাটেই আমাকে লিখে দিতে পারেন—আমি নিজে সরাসরি আপনার অ্যাপের কনফিগারেশনে বসিয়ে দেব!'
                    : 'Copy Project URL & anon key from Supabase Settings > API. You can also provide them directly in this chat and I will configure them for you!'}
                </p>
                <div className="bg-slate-900 text-slate-200 p-2.5 rounded-xl font-mono text-[10px] space-y-1">
                  <div className="text-slate-400"># ফরম্যাট:</div>
                  <div>VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co</div>
                  <div>VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1...</div>
                </div>
              </div>

              {/* Step 5: Initial Admin Account */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2">
                <span className="font-bold text-blue-900 text-xs block">
                  {isBn ? '৫. প্রথমবার মূল অ্যাডমিন বা সভাপতির অ্যাকাউন্ট কীভাবে করবেন?' : '5. How to create initial Super Admin account?'}
                </span>
                <div className="space-y-1.5 text-[11px] text-slate-600">
                  <p>
                    <strong>ক. ইউজার তৈরি:</strong> Supabase এর <strong>Authentication &gt; Users</strong> এ গিয়ে <strong>"Add user"</strong>-এ ক্লিক করে আপনার ইমেইল (যেমন: <code className="bg-slate-100 px-1 rounded text-blue-800">abbasalictg01815@gmail.com</code>) ও একটি পাসওয়ার্ড দিন।
                  </p>
                  <p>
                    <strong>খ. ভূমিকা নির্ধারণ:</strong> এরপর <strong>Table Editor &gt; profiles</strong> টেবিলে যান। আপনার নামের সারিতে <strong>role</strong> পরিবর্তন করে <code className="bg-purple-100 text-purple-900 px-1 rounded font-bold">super_admin</code> এবং <strong>status</strong> পরিবর্তন করে <code className="bg-emerald-100 text-emerald-900 px-1 rounded font-bold">Active</code> করে দিন। ব্যাস!
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowDatabaseGuide(false)}
                className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-bold text-xs transition cursor-pointer"
              >
                {isBn ? 'বুঝেছি, ধন্যবাদ!' : 'Got it, thanks!'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
