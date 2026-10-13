import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { DigitalMemberCard } from '../components/common/DigitalMemberCard';
import { EditProfileModal } from '../components/forms/EditProfileModal';
import {
  User,
  CreditCard,
  History,
  Bell,
  Lock,
  LogOut,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Smartphone,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';

interface MyProfilePageProps {
  onLogout: () => void;
  onNavigateLogin: () => void;
}

export const MyProfilePage: React.FC<MyProfilePageProps> = ({ onLogout, onNavigateLogin }) => {
  const { language } = useLanguage();
  const { currentUser, updateCurrentUserProfile } = useAuth();
  const isBn = language === 'bn';

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [notifSound, setNotifSound] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);

  if (!currentUser) {
    return (
      <div className="py-12 px-4 text-center max-w-sm mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto shadow-inner">
          <User className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-black text-slate-900">
            {isBn ? 'লগইন করা হয়নি' : 'Not Signed In'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'আপনার প্রোফাইল দেখতে অনুগ্রহ করে লগইন করুন।' : 'Please sign in to view your profile.'}
          </p>
        </div>
        <button
          onClick={onNavigateLogin}
          className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs"
        >
          {isBn ? 'লগইন করুন' : 'Sign In'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Profile Header Card (Matches Prototype Screen 14) */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs text-center space-y-3 relative overflow-hidden">
        <div className="relative w-20 h-20 mx-auto rounded-full p-1 bg-white shadow-md border-2 border-blue-600">
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.fullName}
            className="w-full h-full object-cover rounded-full"
          />
          <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border border-white"></span>
        </div>

        <div className="space-y-0.5">
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {isBn ? currentUser.fullName : currentUser.fullNameEn}
          </h2>
          <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md inline-block">
            {currentUser.memberId}
          </span>
          <div className="pt-1">
            <Badge status={currentUser.status} type="status" size="sm" />
          </div>
        </div>

        {/* Action Button: Edit profile */}
        <div className="pt-1">
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="px-4 py-1.5 rounded-xl border border-blue-300 bg-blue-50/60 text-blue-700 font-bold text-xs hover:bg-blue-100 transition cursor-pointer"
          >
            {isBn ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}
          </button>
        </div>
      </div>

      {/* Digital Member Card Preview */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          {isBn ? 'আপনার ডিজিটাল সদস্য কার্ড' : 'Your Digital Member Card'}
        </h3>
        <DigitalMemberCard member={currentUser} />
      </div>

      {/* Menu Options List (Matches Prototype Screen 14) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {/* 1. Personal Info */}
        <button
          onClick={() => setActiveModal('personal')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <User className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {isBn ? 'ব্যক্তিগত তথ্য' : 'Personal Information'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 2. Fee payment history */}
        <button
          onClick={() => setActiveModal('fees')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CreditCard className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {isBn ? 'চাঁদা পরিশোধের ইতিহাস' : 'Fee Payment History'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 3. Participation history */}
        <button
          onClick={() => setActiveModal('history')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <History className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {isBn ? 'অংশগ্রহণের ইতিহাস' : 'Participation History'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 4. Notification Settings */}
        <button
          onClick={() => setActiveModal('settings')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Bell className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {isBn ? 'নোটিফিকেশন সেটিংস' : 'Notification Settings'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 5. Change Password */}
        <button
          onClick={() => setActiveModal('password')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
              <Lock className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-slate-800">
              {isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* Logout Button (Matches Prototype Screen 14) */}
      <div className="pt-2">
        <button
          onClick={onLogout}
          className="w-full py-3 rounded-2xl border-2 border-rose-300 bg-rose-50/60 hover:bg-rose-100 text-rose-700 font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          <span>{isBn ? 'লগআউট' : 'Logout'}</span>
        </button>
      </div>

      {/* Modals */}
      {/* 1. Personal info modal */}
      {activeModal === 'personal' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'ব্যক্তিগত তথ্য' : 'Personal Information'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">নাম:</span>
              <span className="font-bold">{currentUser.fullName}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">আইডি:</span>
              <span className="font-mono font-bold text-blue-700">{currentUser.memberId}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">মোবাইল:</span>
              <span className="font-mono font-bold">{currentUser.mobile}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">ইমেইল:</span>
              <span className="font-mono">{currentUser.email}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">রক্তের গ্রুপ:</span>
              <span className="font-bold text-rose-600">{currentUser.bloodGroup || 'B+'}</span>
            </div>
            <div className="flex justify-between pb-1">
              <span className="text-slate-500">ঠিকানা:</span>
              <span className="text-right font-medium">{currentUser.address}</span>
            </div>
          </div>
        </Modal>
      )}

      {/* 2. Fee dues modal */}
      {activeModal === 'fees' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'চাঁদা পরিশোধের বিবরণ' : 'Membership Dues'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-emerald-50 rounded-xl text-emerald-900 border border-emerald-200">
              <span className="font-bold block">চলতি অর্থবছর ২০২৬:</span>
              <span>১০টি মাসের চাঁদা পরিশোধিত • অবশিষ্ট ২ মাস</span>
            </div>

            <div className="space-y-1.5">
              {['আগস্ট ২০২৬ - ৳ ৫০০ (পরিশোধিত)', 'জুলাই ২০২৬ - ৳ ৫০০ (পরিশোধিত)', 'জুন ২০২৬ - ৳ ৫০০ (পরিশোধিত)'].map((f, i) => (
                <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                  <span>{f}</span>
                  <span className="text-emerald-600 font-bold">✓</span>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {/* 3. Notifications settings modal */}
      {activeModal === 'settings' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'নোটিফিকেশন সেটিংস' : 'Notification Settings'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50">
              <span>জরুরি সভার নোটিফিকেশন</span>
              <input
                type="checkbox"
                checked={notifSound}
                onChange={e => setNotifSound(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded-sm"
              />
            </label>

            <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50">
              <span>ইমেইলে বার্ষিক অনুষ্ঠান আপডেট</span>
              <input
                type="checkbox"
                checked={notifEmail}
                onChange={e => setNotifEmail(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded-sm"
              />
            </label>
          </div>
        </Modal>
      )}

      {/* 4. Password change modal */}
      {activeModal === 'password' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <input type="password" placeholder="বর্তমান পাসওয়ার্ড" className="w-full px-3 py-2 border rounded-xl" />
            <input type="password" placeholder="নতুন পাসওয়ার্ড" className="w-full px-3 py-2 border rounded-xl" />
            <input type="password" placeholder="নতুন পাসওয়ার্ড নিশ্চিতকরণ" className="w-full px-3 py-2 border rounded-xl" />
            <button
              onClick={() => {
                alert(isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে!' : 'Password updated!');
                setActiveModal(null);
              }}
              className="w-full py-2 bg-blue-700 text-white font-bold rounded-xl"
            >
              সংরক্ষণ করুন
            </button>
          </div>
        </Modal>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        member={currentUser}
        onSave={updateCurrentUserProfile}
      />
    </div>
  );
};
