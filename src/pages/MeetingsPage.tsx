import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Meeting } from '../types';
import {
  CalendarCheck,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  FileText,
  Plus,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';

interface MeetingsPageProps {
  meetings: Meeting[];
  onCreateMeeting: (meeting: Omit<Meeting, 'id'>) => void;
}

export const MeetingsPage: React.FC<MeetingsPageProps> = ({ meetings, onCreateMeeting }) => {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [expandedMeetingId, setExpandedMeetingId] = useState<string | null>(meetings[0]?.id || null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const canManageMeetings = hasPermission(['super_admin', 'admin', 'secretary']);

  const [formData, setFormData] = useState({
    title: '',
    titleEn: '',
    type: 'monthly' as Meeting['type'],
    date: '',
    time: '',
    location: 'ক্লাব কার্যালয়, কাঞ্চনা',
    agendaText: '',
  });

  const toggleExpand = (id: string) => {
    setExpandedMeetingId(expandedMeetingId === id ? null : id);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onCreateMeeting({
      title: formData.title,
      titleEn: formData.titleEn || formData.title,
      type: formData.type,
      date: formData.date,
      dateEn: formData.date,
      time: formData.time,
      timeEn: formData.time,
      location: formData.location,
      locationEn: formData.location,
      status: 'upcoming',
      agenda: formData.agendaText.split('\n').filter(Boolean),
      agendaEn: formData.agendaText.split('\n').filter(Boolean),
      attendeesCount: 0,
    });
    setIsCreateModalOpen(false);
  };

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {isBn ? 'ক্লাবের সভাসমূহ' : 'Club Meetings'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'মাসিক ও সাধারণ সভার সিদ্ধান্ত ও কার্যবিবরণী' : 'Agendas, minutes & resolutions'}
          </p>
        </div>

        {canManageMeetings && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন সভা আহ্বান' : 'Call Meeting'}</span>
          </button>
        )}
      </div>

      {/* Meetings List (Matches Prototype Screen 12) */}
      <div className="space-y-3">
        {meetings.map(meeting => {
          const isExpanded = expandedMeetingId === meeting.id;

          return (
            <div
              key={meeting.id}
              className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:border-blue-300 transition"
            >
              {/* Meeting Card Header */}
              <div
                onClick={() => toggleExpand(meeting.id)}
                className="p-4 cursor-pointer hover:bg-slate-50/70 transition flex items-start justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        meeting.status === 'upcoming'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {meeting.status === 'upcoming'
                        ? (isBn ? 'আসন্ন' : 'Upcoming')
                        : (isBn ? 'সম্পন্ন' : 'Completed')}
                    </span>

                    <span className="text-[11px] font-mono text-slate-400">
                      {isBn ? meeting.date : meeting.dateEn}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 leading-snug">
                    {isBn ? meeting.title : meeting.titleEn}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isBn ? meeting.time : meeting.timeEn}</span>
                    </span>

                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span className="truncate">{isBn ? meeting.location : meeting.locationEn}</span>
                    </span>
                  </div>
                </div>

                <div className="p-1 rounded-full text-slate-400">
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="p-4 bg-slate-50/80 border-t border-slate-100 space-y-3.5 text-xs">
                  {/* Agendas */}
                  <div>
                    <h4 className="font-bold text-slate-600 uppercase tracking-wider text-[10px] mb-2">
                      {isBn ? 'সভার আলোচ্যসূচি (Agenda)' : 'Meeting Agenda'}
                    </h4>
                    <div className="space-y-1.5">
                      {(isBn ? meeting.agenda : meeting.agendaEn).map((ag, i) => (
                        <div key={i} className="flex items-start gap-2 bg-white p-2 rounded-xl border border-slate-200/60">
                          <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="text-slate-800">{ag}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Decisions */}
                  {meeting.decisions && meeting.decisions.length > 0 && (
                    <div>
                      <h4 className="font-bold text-slate-600 uppercase tracking-wider text-[10px] mb-2">
                        {isBn ? 'গৃহীত সিদ্ধান্তসমূহ (Resolutions)' : 'Decisions Taken'}
                      </h4>
                      <div className="space-y-1.5">
                        {(isBn ? meeting.decisions : meeting.decisionsEn || meeting.decisions).map((dec, i) => (
                          <div key={i} className="flex items-start gap-2 bg-emerald-50/60 p-2.5 rounded-xl border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="text-emerald-950 font-medium">{dec}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Minutes download button */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>{meeting.attendeesCount} {isBn ? 'জন সদস্য উপস্থিত' : 'Attendees'}</span>
                    </span>

                    <button
                      onClick={() => alert(isBn ? 'সভার অফিসিয়াল কার্যবিবরণী পিডিএফ ডাউনলোড শুরু হয়েছে!' : 'Minutes downloaded!')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 text-white font-bold text-xs hover:bg-blue-800 transition cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isBn ? 'কার্যবিবরণী (Minutes)' : 'Download Minutes'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Call Meeting Modal */}
      {isCreateModalOpen && (
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title={isBn ? 'নতুন সভা আহ্বান' : 'Call New Meeting'}
          maxWidth="md"
        >
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">{isBn ? 'সভার শিরোনাম *' : 'Title *'}</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                placeholder="মাসিক সাধারণ সভা (সেপ্টেম্বর ২০২৬)"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{isBn ? 'তারিখ *' : 'Date *'}</label>
                <input
                  type="text"
                  required
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  placeholder="৩০ সেপ্টেম্বর ২০২৬"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{isBn ? 'সময় *' : 'Time *'}</label>
                <input
                  type="text"
                  required
                  value={formData.time}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                  placeholder="সন্ধ্যা ৭:০০ টা"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{isBn ? 'স্থান *' : 'Location *'}</label>
              <input
                type="text"
                required
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">{isBn ? 'এজেন্ডা / সূচি (প্রতি লাইনে একটি)' : 'Agendas'}</label>
              <textarea
                rows={3}
                value={formData.agendaText}
                onChange={e => setFormData({ ...formData, agendaText: e.target.value })}
                placeholder="বিগত সভার অনুমোদন&#10;চলতি আয়-ব্যয় পর্যালোচনা"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-700 text-white font-bold rounded-xl"
              >
                {isBn ? 'আহ্বান করুন' : 'Submit'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
