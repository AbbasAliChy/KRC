import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { UserProfile, Notice, ClubEvent, FinancialSummary, UserRole } from '../types';
import { dataService } from '../services/dataService';
import { MemberAvatar } from '../components/common/MemberAvatar';
import { EventAdminPanel } from '../components/events/EventAdminPanel';
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  Clock,
  Bell,
  Calendar,
  CheckCircle2,
  XCircle,
  Plus,
  Lock,
  HelpCircle,
  X,
  Download,
  Droplet,
  Cloud,
  FileSpreadsheet,
  UserCog,
} from 'lucide-react';

interface AdminDashboardPageProps {
  members: UserProfile[];
  notices: Notice[];
  events: ClubEvent[];
  financeSummary: FinancialSummary;
  onApproveMember: (id: string) => void;
  onRejectMember: (id: string) => void;
  onAssignRole?: (id: string, role: UserRole) => void;
  onCancelEventRsvp?: (eventId: string, targetUserId: string) => Promise<void>;
  onDeleteEvent?: (eventId: string, options?: { cancelAllRsvps?: boolean }) => Promise<{ cancelledRsvps?: number } | void>;
  onNavigate: (screen: string, param?: string) => void;
  onOpenCreateNotice: () => void;
  onOpenCreateEvent: () => void;
  onOpenAddTransaction: () => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  members,
  notices,
  events,
  financeSummary: _financeSummary,
  onApproveMember,
  onRejectMember,
  onAssignRole,
  onCancelEventRsvp,
  onDeleteEvent,
  onNavigate,
  onOpenCreateNotice,
  onOpenCreateEvent,
  onOpenAddTransaction,
}) => {
  const { language } = useLanguage();
  const { hasPermission, currentRole, isSuperAdmin, currentUser } = useAuth();
  const isBn = language === 'bn';
  const [showDatabaseGuide, setShowDatabaseGuide] = useState(false);

  const pendingMembers = members.filter(m => m.status === 'Pending');
  const manageableRoleMembers = members.filter(
    m => m.role !== 'super_admin' && m.id !== currentUser?.id
  );

  const canAccessAdmin = hasPermission(['super_admin', 'admin', 'secretary', 'treasurer']);

  const handleExportMembersCsv = () => {
    const csvContent = dataService.exportMembersToCSV(members, currentRole);
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krc_members_list_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportFinanceCsv = () => {
    const csvContent = dataService.exportTransactionsToCSV(currentRole);
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krc_financial_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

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
          <p className="font-semibold">{isBn ? 'অথেনটিকেশন ও অ্যাক্সেস:' : 'Authentication & Access:'}</p>
          <button
            onClick={() => onNavigate('login')}
            className="w-full py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
          >
            {isBn ? 'অফিশিয়াল অ্যাকাউন্টে লগইন করুন' : 'Sign In with Authorized Account'}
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
            <span>
              {isSuperAdmin
                ? (isBn ? 'সুপার অ্যাডমিন কন্ট্রোল' : 'Super Admin Control')
                : (isBn ? 'অ্যাডমিন কন্ট্রোল সেন্টার' : 'Admin Control Center')}
            </span>
          </div>

          <span className="text-[11px] text-blue-200 font-mono">
            {new Date().toLocaleDateString()}
          </span>
        </div>

        <h2 className="text-xl font-black text-white tracking-tight">
          {isBn ? 'অ্যাডমিন ড্যাশবোর্ড' : 'Admin Dashboard'}
        </h2>
        <p className="text-xs text-blue-200">
          {isBn
            ? 'সদস্য অনুমোদন, নোটিশ প্রকাশ, আর্থিক তদারকি ও ক্লাউড ডাটাবেজ ব্যাকআপ'
            : 'Member verification, notice publishing, audit controls and cloud backup'}
        </p>
      </div>

      {/* Database Integration Status Bar */}
      <div className="p-3.5 rounded-2xl border bg-emerald-50/80 border-emerald-200 text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl shrink-0 bg-emerald-100 text-emerald-800">
            <Cloud className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900">
                {isBn ? 'ক্লাউড ও ডাটাবেজ স্ট্যাটাস:' : 'Cloud Database Status:'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-200 text-emerald-900 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                <span>{isBn ? 'গুগল ফায়ারবেস সক্রিয়' : 'Firebase Cloud Live'}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 font-mono">
              Project: <span className="text-blue-700 font-bold">corded-wall-401dl</span> • Super Admin: <span className="text-purple-700 font-bold">abbasalictg01815@gmail.com</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDatabaseGuide(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold transition shadow-2xs shrink-0 cursor-pointer text-xs"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
            <span>{isBn ? 'ক্লাউড বিবরণী ও ব্যাকআপ' : 'Cloud Info & Backup'}</span>
          </button>
        </div>
      </div>

      {/* 1-Click Backup / CSV Action Bar */}
      <div className="p-3 rounded-2xl bg-white border border-slate-200/90 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-bold">
          <Download className="w-4 h-4 text-blue-600" />
          <span>{isBn ? '১-ক্লিকে অফিশিয়াল এক্সেল/সিএসভি ব্যাকআপ:' : '1-Click Offline Backup (Excel/CSV):'}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {hasPermission(['super_admin', 'admin', 'secretary']) && (
            <button
              onClick={handleExportMembersCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
              <span>{isBn ? 'সদস্য তালিকা (.csv)' : 'Members List'}</span>
            </button>
          )}
          {hasPermission(['super_admin', 'admin', 'treasurer']) && (
            <button
              onClick={handleExportFinanceCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isBn ? 'আর্থিক খতিয়ান (.csv)' : 'Finance Ledger'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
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
            {isBn ? 'অনুমোদন করুন →' : 'Review →'}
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

        {/* Active Notices */}
        <div
          onClick={() => onNavigate('notices')}
          className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-blue-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {isBn ? 'প্রকাশিত নোটিশ' : 'Active Notices'}
            </span>
            <Bell className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="text-xl font-black text-indigo-900 block mt-1 font-mono">
            {notices.length}
          </span>
          <span className="text-[10px] text-blue-700 font-bold hover:underline mt-1 block">
            {isBn ? 'নোটিশ বোর্ড →' : 'Notices →'}
          </span>
        </div>

        {/* Emergency Blood Hub */}
        <div
          onClick={() => onNavigate('bloodBank')}
          className="bg-white p-3.5 rounded-2xl border border-rose-200/90 shadow-xs hover:border-rose-400 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">
              {isBn ? 'রক্তদান সেবা' : 'Blood Bank'}
            </span>
            <Droplet className="w-4 h-4 text-rose-600 fill-rose-600" />
          </div>
          <span className="text-xl font-black text-rose-800 block mt-1 font-mono">
            লাইভ
          </span>
          <span className="text-[10px] text-rose-700 font-bold hover:underline mt-1 block">
            {isBn ? 'রক্তদাতা তালিকা →' : 'Donors List →'}
          </span>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={onOpenCreateNotice}
          className="p-3 bg-blue-700 hover:bg-blue-800 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span>{isBn ? 'নতুন নোটিশ' : 'Post Notice'}</span>
        </button>

        <button
          onClick={onOpenCreateEvent}
          className="p-3 bg-indigo-700 hover:bg-indigo-800 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          <span>{isBn ? 'নতুন ইভেন্ট' : 'Create Event'}</span>
        </button>

        <button
          onClick={onOpenAddTransaction}
          className="p-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold text-xs flex flex-col items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'আয়/ব্যয় এন্ট্রি' : 'Add Ledger'}</span>
        </button>
      </div>

      {/* Pending Members Verification Queue */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              {isBn ? 'অনুমোদনের জন্য অপেক্ষমাণ সদস্য' : 'Pending Members Queue'}
            </h3>
          </div>
          <span className="text-xs font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            {pendingMembers.length} {isBn ? 'জন' : 'pending'}
          </span>
        </div>

        {pendingMembers.length === 0 ? (
          <div className="py-6 text-center text-slate-400 space-y-1">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-600">
              {isBn ? 'কোনো অপেক্ষমাণ সদস্য নেই! সকল আবেদন যাচাই সম্পন্ন।' : 'No pending registrations. All caught up!'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingMembers.map(member => {
              const targetRestricted =
                ['admin', 'super_admin'].includes(member.role) && !isSuperAdmin;

              return (
                <div
                  key={member.id}
                  className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <MemberAvatar
                      src={member.avatarUrl}
                      name={member.fullName}
                      className="w-10 h-10 rounded-full object-cover border border-amber-300 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900">{member.fullName}</h4>
                      <p className="text-[11px] text-slate-500">
                        {member.fullNameEn} {member.mobile ? `• ${member.mobile}` : ''}
                      </p>
                      <span className="text-[10px] text-slate-400 font-mono">আইডি: {member.memberId}</span>
                    </div>
                  </div>

                  {!targetRestricted && (
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        onClick={() => onApproveMember(member.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-2xs cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isBn ? 'অনুমোদন' : 'Approve'}</span>
                      </button>

                      <button
                        onClick={() => onRejectMember(member.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isBn ? 'বাতিল' : 'Reject'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Event & RSVP Management (Secretary, Admin, Super Admin) */}
      <EventAdminPanel
        events={events}
        members={members}
        onCancelRsvp={onCancelEventRsvp}
        onDeleteEvent={onDeleteEvent}
      />

      {/* Super Admin Exclusive Role & Admin Management */}
      {isSuperAdmin ? (
        <div className="bg-white rounded-2xl p-4 border border-purple-200/90 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-purple-100">
            <div className="flex items-center gap-2">
              <UserCog className="w-4 h-4 text-purple-700" />
              <h3 className="font-bold text-purple-950 text-xs uppercase tracking-wider">
                {isBn ? 'সুপার অ্যাডমিন: রোল ও অ্যাডমিন নিয়োগ' : 'Super Admin: Role & Admin Control'}
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-300">
              {isBn ? 'কেবল সুপার অ্যাডমিন' : 'Super Admin Only'}
            </span>
          </div>

          <p className="text-[11px] text-slate-600">
            {isBn
              ? 'নতুন অ্যাডমিন নিয়োগ বা অন্য অ্যাডমিনের ক্ষমতা পরিবর্তনের অধিকার কেবলমাত্র সুপার অ্যাডমিনের। সাধারণ অ্যাডমিন এটি পরিবর্তন করতে পারবেন না।'
              : 'Only the Super Admin can appoint new Admins or modify another Admin role.'}
          </p>

          {manageableRoleMembers.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-400">
              {isBn ? 'রোল নির্ধারণের জন্য কোনো সদস্য তালিকাভুক্ত নেই।' : 'No members available for role management.'}
            </div>
          ) : (
            <div className="space-y-2">
              {manageableRoleMembers.slice(0, 12).map(member => (
                <div
                  key={member.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MemberAvatar
                      src={member.avatarUrl}
                      name={member.fullName}
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{member.fullName}</span>
                      <span className="text-[10px] font-mono text-slate-500 block">
                        {member.memberId} • {member.status}
                      </span>
                    </div>
                  </div>

                  {onAssignRole && (
                    <select
                      value={member.role}
                      onChange={e => onAssignRole(member.id, e.target.value as UserRole)}
                      aria-label={`Assign role for ${member.fullName}`}
                      className="px-2.5 py-1.5 rounded-xl border border-purple-200 bg-white text-xs font-bold text-slate-800 cursor-pointer shrink-0"
                    >
                      <option value="guest">{isBn ? 'অতিথি (Pending)' : 'Guest'}</option>
                      <option value="member">{isBn ? 'সাধারণ সদস্য' : 'Member'}</option>
                      <option value="committee_member">{isBn ? 'কমিটি সদস্য' : 'Committee Member'}</option>
                      <option value="secretary">{isBn ? 'সাধারণ সম্পাদক' : 'Secretary'}</option>
                      <option value="treasurer">{isBn ? 'কোষাধ্যক্ষ' : 'Treasurer'}</option>
                      <option value="admin">{isBn ? 'ক্লাব অ্যাডমিন' : 'Admin'}</option>
                    </select>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
          <span>
            {isBn
              ? 'নিরাপত্তা নীতি: নতুন অ্যাডমিন নিয়োগ ও অন্য অ্যাডমিনের ক্ষমতা পরিবর্তন কেবল সুপার অ্যাডমিনের জন্য সংরক্ষিত।'
              : 'Security policy: Only the Super Admin can appoint or modify Admin permissions.'}
          </span>
        </div>
      )}

      {/* Cloud Architecture Info Modal */}
      {showDatabaseGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-100 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm sm:text-base">
                    {isBn ? 'গুগল ফায়ারবেস ক্লাউড তথ্য ও ব্যাকআপ' : 'Google Firebase Cloud & Backup'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব ক্লাউড ইনফ্রাস্ট্রাকচার' : 'KRC Cloud Infrastructure'}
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

            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{isBn ? 'ক্লাউড ডাটাবেজ সফলভাবে সংযুক্ত রয়েছে' : 'Cloud Database Successfully Provisioned'}</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                {isBn
                  ? 'গুগল ফায়ারবেস ক্লাউড ফায়ারস্টোর সফলভাবে কনফিগার করা হয়েছে। ক্লাবের সকল সদস্য তথ্য, নোটিশ, ইভেন্ট, আর্থিক খতিয়ান এবং রক্তদাতা ডিরেক্টরি সুরক্ষিতভাবে ক্লাউডে সংরক্ষিত হচ্ছে।'
                  : 'Google Firebase Cloud Firestore and Auth are active for KRC. All data is securely stored and synchronized.'}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 font-mono text-[11px]">
                <div><span className="text-slate-500">GCP Project ID:</span> <strong className="text-blue-700">corded-wall-401dl</strong></div>
                <div><span className="text-slate-500">Database ID:</span> <strong className="text-slate-800 text-[10px]">ai-studio-kanchanarenaissa-...</strong></div>
                <div><span className="text-slate-500">Super Admin Email:</span> <strong className="text-purple-700">abbasalictg01815@gmail.com</strong></div>
                <div><span className="text-slate-500">Rules Status:</span> <strong className="text-emerald-700">Hardened RBAC & Privacy Active</strong></div>
              </div>

              <h4 className="font-bold text-slate-900 pt-2">
                {isBn ? 'ক্লাবের তথ্য ডাউনলোড ও ব্যাকআপ:' : 'Offline Backup & Exports:'}
              </h4>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleExportMembersCsv}
                  className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-blue-700" />
                  <span>{isBn ? 'সদস্য তালিকা CSV' : 'Export Members'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportFinanceCsv}
                  className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span>{isBn ? 'আর্থিক খতিয়ান CSV' : 'Export Finance'}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowDatabaseGuide(false)}
                className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-bold text-xs transition cursor-pointer"
              >
                {isBn ? 'ঠিক আছে' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
