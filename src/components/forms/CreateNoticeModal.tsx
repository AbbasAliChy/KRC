import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Notice, NoticePriority } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { isValidHttpUrl } from '../../services/dataService';

interface CreateNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (notice: Omit<Notice, 'id'>) => void;
}

const DEFAULT_FORM = {
  title: '',
  titleEn: '',
  content: '',
  contentEn: '',
  category: 'important' as NoticePriority,
  author: 'দপ্তর সম্পাদক',
  authorEn: 'Office Secretary',
  isPinned: false,
  attachmentName: '',
  attachmentUrl: '',
};

export const CreateNoticeModal: React.FC<CreateNoticeModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [urlError, setUrlError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    if (!formData.title.trim()) return;

    const trimmedAttachmentUrl = formData.attachmentUrl.trim();
    if (trimmedAttachmentUrl && !isValidHttpUrl(trimmedAttachmentUrl)) {
      setUrlError(isBn ? 'সংযুক্ত লিংকটি বৈধ https:// URL হতে হবে।' : 'Attachment URL must start with https:// or http://.');
      return;
    }

    const todayBn = new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });
    const todayEn = new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });

    onSave({
      title: formData.title.trim(),
      titleEn: formData.titleEn.trim() || formData.title.trim(),
      content: formData.content.trim(),
      contentEn: formData.contentEn.trim() || formData.content.trim(),
      category: formData.category,
      author: formData.author.trim() || 'দপ্তর সম্পাদক',
      authorEn: formData.authorEn.trim() || 'Office Secretary',
      publishDate: todayBn,
      publishDateEn: todayEn,
      isPinned: formData.isPinned,
      isNew: true,
      attachmentName: formData.attachmentName.trim() || undefined,
      attachmentUrl: trimmedAttachmentUrl || (formData.attachmentName.trim() ? '#' : undefined),
    });
    setFormData(DEFAULT_FORM);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBn ? 'নতুন নোটিশ প্রকাশ করুন' : 'Publish New Notice'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'নোটিশের শিরোনাম (বাংলায়) *' : 'Notice Title (Bangla) *'}
          </label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            placeholder={isBn ? 'যেমন: আগামী মাসিক সাধারণ সভা প্রসঙ্গে...' : 'e.g. Regarding monthly general meeting...'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'শিরোনাম (ইংরেজিতে)' : 'Title (English)'}
          </label>
          <input
            type="text"
            value={formData.titleEn}
            onChange={e => setFormData({ ...formData, titleEn: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'ক্যাটাগরি / গুরুত্ব' : 'Category / Priority'}
            </label>
            <select
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value as NoticePriority })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              <option value="urgent">{isBn ? 'জরুরি (Urgent)' : 'Urgent'}</option>
              <option value="important">{isBn ? 'গুরুত্বপূর্ণ (Important)' : 'Important'}</option>
              <option value="general">{isBn ? 'সাধারণ (General)' : 'General'}</option>
              <option value="meeting">{isBn ? 'সভা সংক্রান্ত (Meeting)' : 'Meeting'}</option>
              <option value="event">{isBn ? 'অনুষ্ঠান সংক্রান্ত (Event)' : 'Event'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'প্রকাশক / পক্ষ থেকে' : 'Author / Issued By'}
            </label>
            <input
              type="text"
              value={formData.author}
              onChange={e => setFormData({ ...formData, author: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'নোটিশের বিস্তারিত বিষয়বস্তু *' : 'Notice Content *'}
          </label>
          <textarea
            rows={4}
            required
            value={formData.content}
            onChange={e => setFormData({ ...formData, content: e.target.value })}
            placeholder={isBn ? 'নোটিশের সম্পূর্ণ বিবরণ এখানে লিখুন...' : 'Write detailed announcement here...'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'সংযুক্ত ফাইলের নাম (ঐচ্ছিক)' : 'Attachment File Name (Optional)'}
          </label>
          <input
            type="text"
            value={formData.attachmentName}
            onChange={e => setFormData({ ...formData, attachmentName: e.target.value })}
            placeholder="notice_official_order.pdf"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
          />
          {urlError && <p className="text-[11px] text-rose-600 mt-1 font-medium">{urlError}</p>}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="pinNotice"
            checked={formData.isPinned}
            onChange={e => setFormData({ ...formData, isPinned: e.target.checked })}
            className="w-4 h-4 text-blue-600 rounded-sm border-slate-300 focus:ring-blue-500"
          />
          <label htmlFor="pinNotice" className="text-xs font-medium text-slate-700 cursor-pointer">
            {isBn ? 'নোটিশটি সবার উপরে পিন (Pin to top) করে রাখুন' : 'Pin notice to the top'}
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-xs transition"
          >
            {isBn ? 'প্রকাশ করুন' : 'Publish Notice'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
