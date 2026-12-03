import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/common/Badge';
import { MemberAvatar } from '../components/common/MemberAvatar';
import { DigitalMemberCard } from '../components/common/DigitalMemberCard';
import { EditProfileModal } from '../components/forms/EditProfileModal';
import { dataService } from '../services/dataService';
import {
  User,
  CreditCard,
  History,
  Bell,
  Lock,
  LogOut,
  ChevronRight,
  CheckCircle2,
  Smartphone,
  Send,
  AlertCircle,
  Loader2,
  Award,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';

interface MyProfilePageProps {
  onLogout: () => void;
  onNavigateLogin: () => void;
}

export const MyProfilePage: React.FC<MyProfilePageProps> = ({ onLogout, onNavigateLogin }) => {
  const { language } = useLanguage();
  const { currentUser, firebaseUser, updateCurrentUserProfile, changePassword } = useAuth();
  const isBn = language === 'bn';

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [notifSound, setNotifSound] = useState(true);
  const [notifEmail, setNotifEmail] = useState(true);

  // Fee payment submission states
  const [payAmount, setPayAmount] = useState('500');
  const [payCategory, setPayCategory] = useState('মাসিক সদস্য চাঁদা');
  const [payPhone, setPayPhone] = useState(currentUser?.mobile || '');
  const [payTrxId, setPayTrxId] = useState('');
  const [paymentErrorMsg, setPaymentErrorMsg] = useState('');
  const [paymentSuccessMsg, setPaymentSuccessMsg] = useState('');

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    if (currentUser?.mobile) {
      setPayPhone(currentUser.mobile);
    }
  }, [currentUser?.mobile]);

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

  const hasPasswordProvider = Boolean(
    firebaseUser?.providerData?.some(p => p.providerId === 'password')
  );

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentErrorMsg('');
    setPaymentSuccessMsg('');

    const parsedAmount = Number(payAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setPaymentErrorMsg(isBn ? 'অনুগ্রহ করে সঠিক পরিমাণ লিখুন।' : 'Please enter a valid positive amount.');
      return;
    }
    if (!payTrxId.trim() || payTrxId.trim().length < 4) {
      setPaymentErrorMsg(isBn ? 'সঠিক TrxID লিখুন (কমপক্ষে ৪ অক্ষর)।' : 'Please enter a valid transaction ID.');
      return;
    }

    dataService.addNotification({
      title: `অনলাইন চাঁদা জমার ট্রানজেকশন: ${currentUser.fullName}`,
      titleEn: `Online Fee Payment Submitted: ${currentUser.fullNameEn}`,
      message: `${currentUser.memberId} কর্তৃক ${payCategory} বাবদ ৳ ${parsedAmount} (প্রেরক: ${payPhone}, TrxID: ${payTrxId.trim()}) জমা দেওয়া হয়েছে। কোষাধ্যক্ষ যাচাই প্রয়োজন।`,
      messageEn: `${currentUser.memberId} submitted ৳ ${parsedAmount} for ${payCategory} (TrxID: ${payTrxId.trim()}).`,
      type: 'info',
      linkScreen: 'finance',
    });

    setPaymentSuccessMsg(
      isBn
        ? 'ধন্যবাদ! আপনার পেমেন্ট তথ্য কোষাধ্যক্ষের যাচাইয়ের জন্য পাঠানো হয়েছে।'
        : 'Payment details submitted to the Treasurer for verification.'
    );
    setPayTrxId('');
    setTimeout(() => {
      setPaymentSuccessMsg('');
      setActiveModal(null);
    }, 3000);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrorMsg('');
    setPasswordSuccessMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordErrorMsg(isBn ? 'সবগুলো ঘর পূরণ করুন।' : 'Please fill in all fields.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordErrorMsg(isBn ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordErrorMsg(isBn ? 'নতুন পাসওয়ার্ড এবং নিশ্চিতকরণ মিলছে না।' : 'New password and confirmation do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    const result = await changePassword(currentPassword, newPassword);
    setIsUpdatingPassword(false);

    if (result.success) {
      setPasswordSuccessMsg(
        isBn ? 'পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে!' : 'Password changed successfully!'
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setPasswordSuccessMsg('');
        setActiveModal(null);
      }, 2200);
    } else {
      setPasswordErrorMsg(
        result.error || (isBn ? 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।' : 'Failed to change password.')
      );
    }
  };

  const closePasswordModal = () => {
    setPasswordErrorMsg('');
    setPasswordSuccessMsg('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setActiveModal(null);
  };

  const feeSummaryLabel = currentUser.stats?.feePayments
    ? `${currentUser.stats.feePayments} • ${isBn ? 'অনলাইন পেমেন্ট' : 'Online Pay'}`
    : (isBn ? 'হিসাব যাচাই ও অনলাইন পেমেন্ট' : 'View Dues & Online Pay');

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-xs text-center space-y-3 relative overflow-hidden">
        <div className="relative w-20 h-20 mx-auto rounded-full p-1 bg-white shadow-md border-2 border-blue-600">
          <MemberAvatar
            src={currentUser.avatarUrl}
            name={currentUser.fullName}
            className="w-full h-full object-cover rounded-full text-lg"
          />
          <span
            className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border border-white ${
              currentUser.status === 'Active' ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          ></span>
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

      {/* Menu Options List */}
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
              {isBn ? 'ব্যক্তিগত তথ্য ও যোগাযোগ' : 'Personal Information'}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* 2. Fee payment & dues */}
        <button
          onClick={() => setActiveModal('fees')}
          className="w-full p-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                {isBn ? 'চাঁদা ও অনুদান পরিশোধ (বিকাশ / নগদ)' : 'Membership Dues & Donation'}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold">
                {feeSummaryLabel}
              </span>
            </div>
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
              {isBn ? 'অংশগ্রহণের ইতিহাস ও অর্জন' : 'Participation History & Badges'}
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

      {/* Logout Button */}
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
              <span className="text-slate-500">{isBn ? 'নাম:' : 'Name:'}</span>
              <span className="font-bold text-slate-800">{currentUser.fullName}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">{isBn ? 'ইংরেজি নাম:' : 'English Name:'}</span>
              <span className="font-semibold text-slate-700">{currentUser.fullNameEn}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">{isBn ? 'সদস্য আইডি:' : 'Member ID:'}</span>
              <span className="font-mono font-bold text-blue-700">{currentUser.memberId}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">{isBn ? 'মোবাইল:' : 'Mobile:'}</span>
              <span className="font-mono font-bold text-slate-800">{currentUser.mobile}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">{isBn ? 'ইমেইল:' : 'Email:'}</span>
              <span className="font-mono text-slate-800">{currentUser.email}</span>
            </div>
            <div className="flex justify-between border-b pb-1.5">
              <span className="text-slate-500">{isBn ? 'রক্তের গ্রুপ:' : 'Blood Group:'}</span>
              <span className="font-bold text-rose-600">
                {currentUser.bloodGroup || (isBn ? 'নির্ধারিত নয়' : 'Not set')}
              </span>
            </div>
            <div className="flex justify-between pb-1">
              <span className="text-slate-500">{isBn ? 'ঠিকানা:' : 'Address:'}</span>
              <span className="text-right font-medium text-slate-700">{currentUser.address}</span>
            </div>
          </div>
        </Modal>
      )}

      {/* 2. Fee dues & Online payment modal */}
      {activeModal === 'fees' && (
        <Modal
          isOpen={true}
          onClose={() => {
            setPaymentErrorMsg('');
            setPaymentSuccessMsg('');
            setActiveModal(null);
          }}
          title={isBn ? 'চাঁদা ও অনুদান পরিশোধ (বিকাশ / নগদ)' : 'Membership Dues & Online Pay'}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-950 border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="font-bold block text-emerald-900">
                  {isBn ? 'চলতি সদস্য চাঁদার অবস্থা:' : 'Current Fee Status:'}
                </span>
                <span>
                  {currentUser.stats?.feePayments
                    ? (isBn ? `পরিশোধিত রেকর্ড: ${currentUser.stats.feePayments}` : `Recorded: ${currentUser.stats.feePayments}`)
                    : (isBn ? 'অনলাইনে চাঁদা পরিশোধ করে কোষাধ্যক্ষের যাচাইয়ের জন্য পাঠান।' : 'Submit payment proof below for Treasurer verification.')}
                </span>
              </div>
              <span className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-xl text-[11px] shrink-0">
                {currentUser.stats?.feePayments || (isBn ? 'সক্রিয়' : 'Active')}
              </span>
            </div>

            {paymentErrorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{paymentErrorMsg}</span>
              </div>
            )}

            {paymentSuccessMsg && (
              <div className="p-3 bg-emerald-100 text-emerald-900 rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{paymentSuccessMsg}</span>
              </div>
            )}

            {/* bKash / Nagad Number Callout */}
            <div className="p-3.5 rounded-2xl bg-pink-50 border border-pink-200 text-pink-950 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-pink-900 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-pink-700" />
                  <span>{isBn ? 'ক্লাবের অফিশিয়াল বিকাশ ও নগদ তথ্য:' : 'Club Official bKash/Nagad:'}</span>
                </span>
                <span className="text-[10px] bg-pink-200 text-pink-900 px-2 py-0.5 rounded-full font-bold">
                  Send Money
                </span>
              </div>
              <p className="text-[11px] text-pink-900 font-semibold leading-relaxed">
                {isBn
                  ? 'ক্লাব কোষাধ্যক্ষের নির্ধারিত নম্বরে টাকা পাঠিয়ে নিচের ফরমে TrxID ও প্রেরক নম্বর সাবমিট করুন। কোষাধ্যক্ষ যাচাই করে লেজার আপডেট করবেন।'
                  : 'Send funds to the Treasurer official wallet and submit your TrxID below for ledger verification.'}
              </p>
            </div>

            {/* Payment submission form */}
            <form onSubmit={handlePaymentSubmit} className="space-y-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50">
              <h4 className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                {isBn ? 'পেমেন্ট ভেরিফিকেশন ফরম:' : 'Submit Payment Verification:'}
              </h4>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isBn ? 'খাত / উদ্দেশ্য' : 'Payment Purpose'}
                  </label>
                  <select
                    value={payCategory}
                    onChange={e => setPayCategory(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-xs font-semibold"
                  >
                    <option value="মাসিক সদস্য চাঁদা">মাসিক সদস্য চাঁদা (৳ ৫০০)</option>
                    <option value="বার্ষিক ক্রীড়া অনুদান">বার্ষিক ক্রীড়া অনুদান</option>
                    <option value="দরিদ্র সহায়তা ও রক্তদান তহবিল">দরিদ্র সহায়তা ও রক্তদান তহবিল</option>
                    <option value="ক্লাব ভবন উন্নয়ন অনুদান">ক্লাব ভবন উন্নয়ন অনুদান</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isBn ? 'পরিমাণ (টাকা)' : 'Amount (BDT)'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-mono font-bold text-emerald-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isBn ? 'প্রেরক মোবাইল নম্বর' : 'Sender Phone'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={payPhone}
                    onChange={e => setPayPhone(e.target.value)}
                    placeholder="018xx-xxxxxx"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isBn ? 'bKash/Nagad TrxID' : 'Transaction ID'}
                  </label>
                  <input
                    type="text"
                    required
                    value={payTrxId}
                    onChange={e => setPayTrxId(e.target.value)}
                    placeholder="যেমন: 9K7M2X1"
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-xl bg-white font-mono uppercase text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer mt-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isBn ? 'পেমেন্ট তথ্য সাবমিট করুন' : 'Submit Payment Proof'}</span>
              </button>
            </form>
          </div>
        </Modal>
      )}

      {/* 3. History modal */}
      {activeModal === 'history' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'অংশগ্রহণের ইতিহাস ও অর্জন' : 'Participation History & Achievements'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-center">
                <span className="text-[10px] text-purple-700 font-bold block">
                  {isBn ? 'সভা উপস্থিতি' : 'Meetings'}
                </span>
                <span className="text-lg font-black text-purple-950 font-mono">
                  {currentUser.stats?.meetingsAttended ?? 0}
                </span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-center">
                <span className="text-[10px] text-blue-700 font-bold block">
                  {isBn ? 'কার্যক্রমে অংশগ্রহণ' : 'Activities'}
                </span>
                <span className="text-lg font-black text-blue-950 font-mono">
                  {currentUser.stats?.activitiesCount ?? 0}
                </span>
              </div>
            </div>

            {currentUser.achievements && currentUser.achievements.length > 0 ? (
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-500 block">
                  {isBn ? 'সম্মাননা ও অর্জন:' : 'Achievements:'}
                </span>
                {currentUser.achievements.map((ach, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center gap-2 text-amber-950 font-semibold"
                  >
                    <Award className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{ach}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center text-slate-500">
                {isBn
                  ? 'এখনও কোনো আনুষ্ঠানিক সম্মাননা বা কার্যক্রমের রেকর্ড যুক্ত করা হয়নি।'
                  : 'No recorded achievements or event history yet.'}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* 4. Notifications settings modal */}
      {activeModal === 'settings' && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModal(null)}
          title={isBn ? 'নোটিফিকেশন সেটিংস' : 'Notification Settings'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 cursor-pointer">
              <span>{isBn ? 'জরুরি সভার নোটিফিকেশন' : 'Urgent Meeting Notifications'}</span>
              <input
                type="checkbox"
                checked={notifSound}
                onChange={e => setNotifSound(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded-sm"
              />
            </label>

            <label className="flex items-center justify-between p-2 rounded-xl bg-slate-50 cursor-pointer">
              <span>{isBn ? 'ইমেইলে বার্ষিক অনুষ্ঠান ও নোটিশ আপডেট' : 'Email Notice Updates'}</span>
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

      {/* 5. Password change modal */}
      {activeModal === 'password' && (
        <Modal
          isOpen={true}
          onClose={closePasswordModal}
          title={isBn ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
          maxWidth="sm"
        >
          <div className="space-y-3 text-xs">
            {!hasPasswordProvider ? (
              <div className="p-3.5 bg-blue-50 border border-blue-200 text-blue-900 rounded-xl space-y-1.5 leading-relaxed">
                <p className="font-bold">
                  {isBn ? 'Google সাইন-ইন অ্যাকাউন্ট' : 'Google Sign-In Account'}
                </p>
                <p>
                  {isBn
                    ? 'আপনার অ্যাকাউন্টটি Google লগইনের মাধ্যমে যুক্ত। পাসওয়ার্ড বা নিরাপত্তা সেটিংস আপনার Google Account থেকেই পরিচালিত হয়।'
                    : 'This account uses Google Sign-In. Manage your password directly through your Google Account security settings.'}
                </p>
              </div>
            ) : passwordSuccessMsg ? (
              <div className="p-3 bg-emerald-100 text-emerald-900 rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{passwordSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-3">
                {passwordErrorMsg && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{passwordErrorMsg}</span>
                  </div>
                )}

                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder={isBn ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder={isBn ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)' : 'New Password (min 6 chars)'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder={isBn ? 'নতুন পাসওয়ার্ড নিশ্চিতকরণ' : 'Confirm New Password'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 text-white font-bold rounded-xl cursor-pointer flex items-center justify-center gap-2"
                >
                  {isUpdatingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isBn ? 'পাসওয়ার্ড আপডেট করুন' : 'Update Password'}</span>
                </button>
              </form>
            )}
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
