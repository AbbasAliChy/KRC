import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { UserProfile } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { isValidHttpUrl } from '../../services/dataService';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: UserProfile;
  onSave: (updated: Partial<UserProfile>) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  member,
  onSave,
}) => {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';
  const isAdminActor = hasPermission(['super_admin', 'admin']);

  const [formData, setFormData] = useState({
    fullName: member.fullName,
    fullNameEn: member.fullNameEn,
    mobile: member.mobile,
    email: member.email,
    address: member.address,
    bloodGroup: member.bloodGroup || '',
    occupation: member.occupation || '',
    avatarUrl: member.avatarUrl,
  });
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData({
        fullName: member.fullName,
        fullNameEn: member.fullNameEn,
        mobile: member.mobile,
        email: member.email,
        address: member.address,
        bloodGroup: member.bloodGroup || '',
        occupation: member.occupation || '',
        avatarUrl: member.avatarUrl,
      });
      setUrlError('');
    }
  }, [isOpen, member]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');

    const trimmedUrl = formData.avatarUrl.trim();
    if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
      setUrlError(isBn ? 'অনুগ্রহ করে বৈধ https:// ছবির লিংক দিন।' : 'Please enter a valid https:// image URL.');
      return;
    }

    const payload: Partial<UserProfile> = {
      fullName: formData.fullName.trim(),
      fullNameEn: formData.fullNameEn.trim(),
      mobile: formData.mobile.trim(),
      address: formData.address.trim(),
      bloodGroup: formData.bloodGroup || undefined,
      occupation: formData.occupation.trim() || undefined,
      avatarUrl: trimmedUrl || member.avatarUrl,
    };

    if (isAdminActor && formData.email.trim()) {
      payload.email = formData.email.trim();
    }

    onSave(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBn ? 'প্রোফাইল তথ্য সম্পাদনা' : 'Edit Profile Information'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'পূর্ণ নাম (বাংলায়)' : 'Full Name (Bangla)'}
          </label>
          <input
            type="text"
            required
            value={formData.fullName}
            onChange={e => setFormData({ ...formData, fullName: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'নাম (ইংরেজিতে)' : 'Name (English)'}
          </label>
          <input
            type="text"
            required
            value={formData.fullNameEn}
            onChange={e => setFormData({ ...formData, fullNameEn: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'মোবাইল নম্বর' : 'Mobile Number'}
            </label>
            <input
              type="tel"
              required
              minLength={5}
              value={formData.mobile}
              onChange={e => setFormData({ ...formData, mobile: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}
            </label>
            <select
              value={formData.bloodGroup}
              onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              <option value="">{isBn ? 'নির্ধারিত নয়' : 'Not set'}</option>
              {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'ইমেইল অ্যাড্রেস' : 'Email Address'}
          </label>
          <input
            type="email"
            disabled={!isAdminActor}
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
            className={`w-full px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono ${
              !isAdminActor ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : 'focus:ring-2 focus:ring-blue-500 focus:outline-hidden'
            }`}
          />
          {!isAdminActor && (
            <p className="text-[10px] text-slate-400 mt-1">
              {isBn ? 'নিরাপত্তার স্বার্থে নিবন্ধিত ইমেইল পরিবর্তনযোগ্য নয়।' : 'Login email cannot be changed directly.'}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'পেশা' : 'Occupation'}
          </label>
          <input
            type="text"
            value={formData.occupation}
            onChange={e => setFormData({ ...formData, occupation: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'বর্তমান ঠিকানা' : 'Current Address'}
          </label>
          <textarea
            rows={2}
            value={formData.address}
            onChange={e => setFormData({ ...formData, address: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'প্রোফাইল ছবির লিংক (https:// URL)' : 'Profile Photo URL (https://)'}
          </label>
          <input
            type="url"
            value={formData.avatarUrl}
            onChange={e => setFormData({ ...formData, avatarUrl: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
          />
          {urlError && <p className="text-[11px] text-rose-600 mt-1 font-medium">{urlError}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-xs transition cursor-pointer"
          >
            {isBn ? 'সংরক্ষণ করুন' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
