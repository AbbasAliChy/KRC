import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { ClubEvent, EventStatus } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { isValidHttpUrl } from '../../services/dataService';

interface CreateEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: Omit<ClubEvent, 'id' | 'participantsCount'>) => void;
}

const DEFAULT_EVENT_FORM = {
  title: '',
  titleEn: '',
  description: '',
  descriptionEn: '',
  date: '',
  time: '',
  location: '',
  locationEn: '',
  organizer: 'কাঞ্চনা রেনেসাঁ ক্লাব',
  organizerEn: 'Kanchana Renaissance Club',
  coverImage: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
  status: 'upcoming' as EventStatus,
  maxParticipants: 100,
};

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const [formData, setFormData] = useState(DEFAULT_EVENT_FORM);
  const [urlError, setUrlError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    if (!formData.title.trim()) return;

    const trimmedCover = formData.coverImage.trim();
    if (trimmedCover && !isValidHttpUrl(trimmedCover)) {
      setUrlError(isBn ? 'কভার ছবির লিংকটি বৈধ https:// URL হতে হবে।' : 'Cover image URL must start with https:// or http://.');
      return;
    }

    onSave({
      title: formData.title.trim(),
      titleEn: formData.titleEn.trim() || formData.title.trim(),
      description: formData.description.trim(),
      descriptionEn: formData.descriptionEn.trim() || formData.description.trim(),
      date: formData.date.trim(),
      dateEn: formData.date.trim(),
      time: formData.time.trim(),
      timeEn: formData.time.trim(),
      location: formData.location.trim(),
      locationEn: formData.locationEn.trim() || formData.location.trim(),
      organizer: formData.organizer.trim(),
      organizerEn: formData.organizerEn.trim() || formData.organizer.trim(),
      coverImage: trimmedCover || DEFAULT_EVENT_FORM.coverImage,
      status: formData.status,
      maxParticipants: Number(formData.maxParticipants),
    });
    setFormData(DEFAULT_EVENT_FORM);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBn ? 'নতুন ইভেন্ট / অনুষ্ঠান তৈরি' : 'Create New Event'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'অনুষ্ঠানের নাম (বাংলায়) *' : 'Event Title (Bangla) *'}
          </label>
          <input
            type="text"
            required
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
            placeholder={isBn ? 'যেমন: ফুটবল টুর্নামেন্ট ২০২৬' : 'e.g. Football Tournament 2026'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'তারিখ *' : 'Date *'}
            </label>
            <input
              type="text"
              required
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              placeholder="১২ অক্টোবর ২০২৬"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'সময়' : 'Time'}
            </label>
            <input
              type="text"
              value={formData.time}
              onChange={e => setFormData({ ...formData, time: e.target.value })}
              placeholder="সকাল ১০:০০ টা"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'স্থান ও ঠিকানা *' : 'Venue / Location *'}
          </label>
          <input
            type="text"
            required
            value={formData.location}
            onChange={e => setFormData({ ...formData, location: e.target.value })}
            placeholder="কাঞ্চনা হাই স্কুল মাঠ"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'বিবরণ *' : 'Description *'}
          </label>
          <textarea
            rows={3}
            required
            value={formData.description}
            onChange={e => setFormData({ ...formData, description: e.target.value })}
            placeholder="অনুষ্ঠানের বিস্তারিত বিবরণ..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'কভার ছবির লিংক (URL)' : 'Cover Image URL'}
          </label>
          <input
            type="url"
            value={formData.coverImage}
            onChange={e => setFormData({ ...formData, coverImage: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
          />
          {urlError && <p className="text-[11px] text-rose-600 mt-1 font-medium">{urlError}</p>}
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
            {isBn ? 'ইভেন্ট প্রকাশ করুন' : 'Publish Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
