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
  const { hasPermission, loginAsDemoUser } = useAuth();
  const isBn = language === 'bn';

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
        <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-xs text-blue-900 space-y-2">
          <p className="font-semibold">{isBn ? 'পরীক্ষার জন্য অ্যাডমিন হিসেবে লগইন করুন:' : 'Switch to Admin to test:'}</p>
          <button
            onClick={() => loginAsDemoUser('super_admin')}
            className="w-full py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
          >
            👑 {isBn ? 'সুপার অ্যাডমিন (President) হিসেবে প্রবেশ করুন' : 'Test as Super Admin'}
          </button>
        </div>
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
    </div>
  );
};
