import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { UserProfile } from '../types';
import { Badge } from '../components/common/Badge';
import { MemberAvatar } from '../components/common/MemberAvatar';
import { DigitalMemberCard } from '../components/common/DigitalMemberCard';
import { EditProfileModal } from '../components/forms/EditProfileModal';
import {
  ArrowLeft,
  Edit3,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  Briefcase,
  Award,
  FileText,
  Activity,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface MemberProfilePageProps {
  member: UserProfile;
  onBack: () => void;
  onUpdateMember: (updated: Partial<UserProfile>) => void;
}

export const MemberProfilePage: React.FC<MemberProfilePageProps> = ({
  member,
  onBack,
  onUpdateMember,
}) => {
  const { language } = useLanguage();
  const { currentUser, hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'card' | 'documents' | 'activity'>('profile');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const canEdit =
    currentUser?.id === member.id || hasPermission(['super_admin', 'admin', 'secretary']);
  const canViewPrivate =
    currentUser?.id === member.id || hasPermission(['super_admin', 'admin', 'secretary']);

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header with Back & Edit */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-800 p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'সদস্য তালিকা' : 'Back to Members'}</span>
        </button>

        {canEdit && (
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}</span>
          </button>
        )}
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm text-center relative overflow-hidden">
        {/* Decorative Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-700 via-indigo-600 to-emerald-600"></div>

        {/* Profile Avatar */}
        <div className="relative w-24 h-24 mx-auto rounded-full p-1 bg-white shadow-md border-2 border-amber-400 mt-2">
          <MemberAvatar
            src={member.avatarUrl}
            name={member.fullName}
            className="w-full h-full object-cover rounded-full text-xl"
          />
          <span
            className={`absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-white ${
              member.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Member Name & Status */}
        <div className="mt-3 space-y-1">
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {isBn ? member.fullName : member.fullNameEn}
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            {isBn ? member.fullNameEn : member.fullName}
          </p>
          <div className="pt-1">
            <Badge status={member.status} type="status" size="md" />
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-5 grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              {isBn ? 'সভা উপস্থিতি' : 'Meetings'}
            </span>
            <span className="text-base font-black text-blue-900">
              {member.stats?.meetingsAttended ?? 0}
            </span>
          </div>

          <div className="border-x border-slate-200">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              {isBn ? 'কার্যক্রম' : 'Activities'}
            </span>
            <span className="text-base font-black text-emerald-800">
              {member.stats?.activitiesCount ?? 0}
            </span>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              {isBn ? 'চাঁদা পরিশোধ' : 'Fee Dues'}
            </span>
            <span className="text-base font-black text-amber-700 font-mono">
              {member.stats?.feePayments || (isBn ? 'নিরীক্ষাধীন' : 'Pending')}
            </span>
          </div>
        </div>

        {/* Sub-tab Navigation */}
        <div className="mt-5 flex items-center justify-center gap-2 border-t border-slate-100 pt-4">
          <button
            onClick={() => setActiveSubTab('profile')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'profile'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'ব্যক্তিগত তথ্য' : 'Profile'}
          </button>

          <button
            onClick={() => setActiveSubTab('card')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'card'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'ডিজিটাল আইডি কার্ড' : 'Digital ID'}
          </button>

          <button
            onClick={() => setActiveSubTab('activity')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeSubTab === 'activity'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isBn ? 'কার্যক্রম ইতিহাস' : 'Activity'}
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: PROFILE DETAILS */}
      {activeSubTab === 'profile' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3.5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              {isBn ? 'সদস্য পরিচিতি ও বিবরণ' : 'Membership Details'}
            </h3>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
              <span className="text-slate-500">{isBn ? 'সদস্য আইডি' : 'Member ID'}</span>
              <span className="font-mono font-bold text-blue-800">{member.memberId}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
              <span className="text-slate-500">{isBn ? 'যোগদানের তারিখ' : 'Member Since'}</span>
              <span className="font-semibold text-slate-800">{isBn ? member.joinedDate : member.joinedDateEn}</span>
            </div>

            {canViewPrivate ? (
              <>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
                  <span className="text-slate-500">{isBn ? 'মোবাইল নম্বর' : 'Mobile'}</span>
                  {member.mobile ? (
                    <a
                      href={`tel:${member.mobile}`}
                      className="font-mono font-bold text-blue-700 hover:underline flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{member.mobile}</span>
                    </a>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
                  <span className="text-slate-500">{isBn ? 'ইমেইল' : 'Email'}</span>
                  {member.email ? (
                    <a
                      href={`mailto:${member.email}`}
                      className="font-mono text-slate-700 hover:underline flex items-center gap-1"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{member.email}</span>
                    </a>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>

                <div className="flex items-start justify-between py-1.5 border-b border-slate-100 text-xs">
                  <span className="text-slate-500 shrink-0">{isBn ? 'ঠিকানা' : 'Address'}</span>
                  <span className="text-right text-slate-800 font-medium ml-4">
                    {(isBn ? member.address : member.addressEn) || '—'}
                  </span>
                </div>
              </>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>
                  {isBn
                    ? 'ব্যক্তিগত মোবাইল নম্বর, ইমেইল ও ঠিকানা সুরক্ষিত (শুধু নিজস্ব অ্যাকাউন্ট ও অনুমোদিত প্রশাসকদের জন্য)।'
                    : 'Contact phone, email, and address are protected (visible only to account owner and administrators).'}
                </span>
              </div>
            )}

            {member.occupation && (
              <div className="flex items-center justify-between py-1.5 text-xs">
                <span className="text-slate-500">{isBn ? 'পেশা' : 'Occupation'}</span>
                <span className="font-semibold text-slate-800">
                  {isBn ? member.occupation : member.occupationEn || member.occupation}
                </span>
              </div>
            )}
          </div>

          {/* Committee History */}
          {member.committeeHistory && member.committeeHistory.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isBn ? 'কমিটি পদের ইতিহাস' : 'Committee History'}
              </h3>

              <div className="space-y-2">
                {member.committeeHistory.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <span className="font-bold text-slate-700 font-mono">{item.term}</span>
                    <span className="font-semibold text-blue-800">{isBn ? item.role : item.roleEn}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Achievements */}
          {member.achievements && member.achievements.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {isBn ? 'সম্মাননা ও অর্জন' : 'Achievements & Awards'}
              </h3>

              <div className="space-y-2">
                {member.achievements.map((ach, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200 text-xs font-semibold text-amber-900"
                  >
                    <Award className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{ach}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: DIGITAL MEMBER CARD */}
      {activeSubTab === 'card' && (
        <div className="animate-in fade-in duration-200">
          <DigitalMemberCard member={member} />
        </div>
      )}

      {/* SUB-TAB 3: ACTIVITY HISTORY */}
      {activeSubTab === 'activity' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            {isBn ? 'ক্লাব কার্যক্রমে অংশগ্রহণ' : 'Participation History'}
          </h3>

          {member.achievements && member.achievements.length > 0 ? (
            <div className="space-y-2 text-xs">
              {member.achievements.map((ach, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-950 font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{ach}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
              {isBn ? 'এখনও কোনো রেকর্ডকৃত কার্যক্রম যুক্ত হয়নি।' : 'No recorded club activities yet.'}
            </div>
          )}
        </div>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        member={member}
        onSave={onUpdateMember}
      />
    </div>
  );
};
