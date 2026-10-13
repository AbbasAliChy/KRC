import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { UserProfile, MemberStatus } from '../types';
import { Badge } from '../components/common/Badge';
import { Search, Filter, Phone, Mail, ArrowRight, UserPlus } from 'lucide-react';

interface MembersPageProps {
  members: UserProfile[];
  onSelectMember: (memberId: string) => void;
  onNavigateRegister: () => void;
}

export const MembersPage: React.FC<MembersPageProps> = ({
  members,
  onSelectMember,
  onNavigateRegister,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'former' | 'pending'>('all');

  const filteredMembers = members.filter(member => {
    // Search query filter
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      member.fullName.toLowerCase().includes(query) ||
      member.fullNameEn.toLowerCase().includes(query) ||
      member.memberId.toLowerCase().includes(query) ||
      member.mobile.includes(query);

    // Tab status filter
    if (!matchesSearch) return false;
    if (activeTab === 'all') return true;
    if (activeTab === 'active') return member.status === 'Active';
    if (activeTab === 'former') return member.status === 'Former';
    if (activeTab === 'pending') return member.status === 'Pending';
    return true;
  });

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Search & Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={
              isBn
                ? 'সদস্যের নাম বা সদস্য আইডি দিয়ে খুঁজুন (যেমন: CRK-001)...'
                : 'Search by name or Member ID (e.g. CRK-001)...'
            }
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-slate-400 hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'সকল সদস্য' : 'All Members'} ({members.length})
          </button>

          <button
            onClick={() => setActiveTab('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'active'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'সক্রিয় সদস্য' : 'Active'} ({members.filter(m => m.status === 'Active').length})
          </button>

          <button
            onClick={() => setActiveTab('former')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'former'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'প্রাক্তন সদস্য' : 'Former'} ({members.filter(m => m.status === 'Former').length})
          </button>

          <button
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'অপেক্ষমাণ' : 'Pending'} ({members.filter(m => m.status === 'Pending').length})
          </button>
        </div>
      </div>

      {/* Member Cards List (Matches Prototype Screen 2 & 6) */}
      <div className="space-y-2.5">
        {filteredMembers.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200">
            <p className="text-sm font-semibold">{isBn ? 'কোনো সদস্য পাওয়া যায়নি।' : 'No members found.'}</p>
            <p className="text-xs text-slate-400 mt-1">
              {isBn ? 'অনুগ্রহ করে ভিন্ন নাম বা আইডি দিয়ে খুঁজুন।' : 'Try searching with a different keyword.'}
            </p>
          </div>
        ) : (
          filteredMembers.map(member => (
            <div
              key={member.id}
              onClick={() => onSelectMember(member.memberId)}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* Member Avatar */}
                <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 shadow-xs bg-slate-800">
                  <img
                    src={member.avatarUrl}
                    alt={member.fullName}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Member Details */}
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 leading-snug truncate">
                    {isBn ? member.fullName : member.fullNameEn}
                  </h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded-md">
                      {member.memberId}
                    </span>
                    <span className="text-xs text-slate-500 truncate">
                      • {isBn ? member.designation || 'সদস্য' : member.designationEn || 'Member'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Badge & Arrow */}
              <div className="flex items-center gap-2 shrink-0">
                <Badge status={member.status} type="status" size="sm" />
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Total Members Count (Matches Prototype Footer) */}
      <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200/80 text-center">
        <span className="text-xs font-bold text-slate-600">
          {isBn ? `মোট নিবন্ধিত সদস্য: ${members.length} জন` : `Total Members: ${members.length}`}
        </span>
      </div>
    </div>
  );
};
