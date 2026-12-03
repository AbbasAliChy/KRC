import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Meeting } from '../types';
import { isValidHttpUrl } from '../services/dataService';
import {
  Clock,
  MapPin,
  CheckCircle2,
  FileText,
  Plus,
  Users,
  ChevronDown,
  ChevronUp,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '../components/common/Modal';

interface MeetingsPageProps {
  meetings: Meeting[];
  onCreateMeeting: (meeting: Omit<Meeting, 'id'>) => void;
  onNavigateLogin?: () => void;
}

export const MeetingsPage: React.FC<MeetingsPageProps> = ({
  meetings,
  onCreateMeeting,
  onNavigateLogin,
}) => {
  const { language } = useLanguage();
  const { isAuthenticated, isPendingApproval, hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [expandedMeetingId, setExpandedMeetingId] = useState<string | null>(meetings[0]?.id || null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');

  const canManageMeetings = hasPermission(['super_admin', 'admin', 'secretary']);
  const canViewMemberMeetings = hasPermission([
    'member',
    'committee_member',
    'treasurer',
    'secretary',
    'admin',
    'super_admin',
  ]);
  const canViewExecutiveMeetings = hasPermission([
    'committee_member',
    'treasurer',
    'secretary',
    'admin',
    'super_admin',
  ]);

  const [formData, setFormData] = useState({
    title: '',
    titleEn: '',
    type: 'monthly' as Meeting['type'],
    visibility: 'members' as NonNullable<Meeting['visibility']>,
    date: '',
    time: '',
    location: 'ক্লাব কার্যালয়, কাঞ্চনা',
    agendaText: '',
  });

  if (!isAuthenticated || !canViewMemberMeetings) {
    return (
      <div className="py-12 px-4 text-center max-w-sm mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-slate-900">
            {isBn ? 'সভার কার্যবিবরণী সংরক্ষিত' : 'Meetings & Minutes Restricted'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isPendingApproval
              ? isBn
                ? 'আপনার সদস্যপদ এখনও অ্যাডমিন অনুমোদনের অপেক্ষায় রয়েছে। অনুমোদিত হওয়ার পর ক্লাবের সভার সূচি ও কার্যবিবরণী দেখতে পারবেন।'
                : 'Your membership is pending approval. Meeting agendas and minutes are available only to active approved members.'
              : isBn
              ? 'ক্লাবের সভাসমূহ ও অভ্যন্তরীণ কার্যবিবরণী (Minutes) কেবলমাত্র অনুমোদিত ক্লাব সদস্যদের জন্য সংরক্ষিত। অনুগ্রহ করে লগইন করুন।'
              : 'Club meetings and internal minutes are restricted to approved active members. Please sign in.'}
          </p>
        </div>
        {!isAuthenticated && onNavigateLogin && (
          <button
            onClick={onNavigateLogin}
            className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-xs"
          >
            {isBn ? 'সদস্য অ্যাকাউন্টে লগইন করুন' : 'Sign In as Member'}
          </button>
        )}
      </div>
    );
  }

  const visibleMeetings = meetings.filter(m => {
    const vis = m.visibility || (m.type === 'executive' ? 'executive' : 'members');
    return vis === 'executive' ? canViewExecutiveMeetings : canViewMemberMeetings;
  });

  const toggleExpand = (id: string) => {
    setExpandedMeetingId(expandedMeetingId === id ? null : id);
  };

  const handleDownloadMinutes = (meeting: Meeting) => {
    const vis = meeting.visibility || (meeting.type === 'executive' ? 'executive' : 'members');
    if (vis === 'executive' && !canViewExecutiveMeetings) return;
    if (!canViewMemberMeetings) return;

    if (meeting.minutesUrl && isValidHttpUrl(meeting.minutesUrl)) {
      const link = document.createElement('a');
      link.href = meeting.minutesUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = `${meeting.id}_minutes`;
      link.click();
    } else {
      const lines = [
        `সভার শিরোনাম: ${meeting.title}`,
        `Title: ${meeting.titleEn}`,
        `তারিখ ও সময়: ${meeting.date} • ${meeting.time}`,
        `স্থান: ${meeting.location}`,
        `উপস্থিতি: ${meeting.attendeesCount ?? 0} জন`,
        '',
        'আলোচ্যসূচি (Agenda):',
        ...meeting.agenda.map((a, idx) => `${idx + 1}. ${a}`),
      ];
      if (meeting.decisions && meeting.decisions.length > 0) {
        lines.push('', 'গৃহীত সিদ্ধান্তসমূহ (Resolutions):', ...meeting.decisions.map((d, idx) => `${idx + 1}. ${d}`));
      }
      const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${meeting.id}_minutes.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }

    setDownloadNote(isBn ? `${meeting.title} এর কার্যবিবরণী ডাউনলোড হয়েছে।` : 'Meeting minutes downloaded.');
    setTimeout(() => setDownloadNote(''), 3000);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onCreateMeeting({
      title: formData.title.trim(),
      titleEn: formData.titleEn.trim() || formData.title.trim(),
      type: formData.type,
      visibility: formData.visibility,
      date: formData.date.trim(),
      dateEn: formData.date.trim(),
      time: formData.time.trim(),
      timeEn: formData.time.trim(),
      location: formData.location.trim(),
      locationEn: formData.location.trim(),
      status: 'upcoming',
      agenda: formData.agendaText.split('\n').map(s => s.trim()).filter(Boolean),
      agendaEn: formData.agendaText.split('\n').map(s => s.trim()).filter(Boolean),
      attendeesCount: 0,
    });
    setFormData({
      title: '',
      titleEn: '',
      type: 'monthly',
      visibility: 'members',
      date: '',
      time: '',
      location: 'ক্লাব কার্যালয়, কাঞ্চনা',
      agendaText: '',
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
            {isBn ? 'সদস্য সংরক্ষিত সভার সিদ্ধান্ত ও কার্যবিবরণী' : 'Protected member & executive minutes'}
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

      <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200 text-[11px] text-slate-700 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
        <span>
          {canViewExecutiveMeetings
            ? (isBn ? 'আপনি সাধারণ ও কার্যনির্বাহী — উভয় ধরনের সভার বিবরণী দেখার অনুমতিপ্রাপ্ত।' : 'You have access to both Member and Executive meetings.')
            : (isBn ? 'আপনি সক্রিয় সদস্য হিসেবে অনুমোদিত সাধারণ সভার কার্যবিবরণী দেখছেন।' : 'Showing member-accessible meetings.')}
        </span>
      </div>

      {downloadNote && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadNote}</span>
        </div>
      )}

      {/* Meetings List */}
      <div className="space-y-3">
        {visibleMeetings.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200 text-xs font-semibold">
            {isBn ? 'আপনার অ্যাক্সেস অনুযায়ী কোনো সভার তথ্য পাওয়া যায়নি।' : 'No accessible meetings recorded yet.'}
          </div>
        ) : (
          visibleMeetings.map(meeting => {
            const isExpanded = expandedMeetingId === meeting.id;
            const vis = meeting.visibility || (meeting.type === 'executive' ? 'executive' : 'members');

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
                    <div className="flex flex-wrap items-center gap-2">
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

                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          vis === 'executive'
                            ? 'bg-purple-100 text-purple-800 border border-purple-200'
                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                        }`}
                      >
                        {vis === 'executive'
                          ? (isBn ? 'কার্যনির্বাহী সংরক্ষিত' : 'Executive Only')
                          : (isBn ? 'সদস্য সংরক্ষিত' : 'Members Only')}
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
                        <span>{meeting.attendeesCount ?? 0} {isBn ? 'জন সদস্য উপস্থিত' : 'Attendees'}</span>
                      </span>

                      <button
                        onClick={() => handleDownloadMinutes(meeting)}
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
          })
        )}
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
                <label className="block font-bold text-slate-700 mb-1">{isBn ? 'সভার ধরন' : 'Type'}</label>
                <select
                  value={formData.type}
                  onChange={e => {
                    const nextType = e.target.value as Meeting['type'];
                    setFormData({
                      ...formData,
                      type: nextType,
                      visibility: nextType === 'executive' ? 'executive' : 'members',
                    });
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="monthly">{isBn ? 'মাসিক সভা' : 'Monthly'}</option>
                  <option value="executive">{isBn ? 'কার্যনির্বাহী সভা' : 'Executive'}</option>
                  <option value="annual_general">{isBn ? 'বার্ষিক সাধারণ সভা' : 'Annual General'}</option>
                  <option value="special">{isBn ? 'বিশেষ সভা' : 'Special'}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{isBn ? 'অ্যাক্সেস সীমা' : 'Visibility'}</label>
                <select
                  value={formData.visibility}
                  onChange={e => setFormData({ ...formData, visibility: e.target.value as 'members' | 'executive' })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
                >
                  <option value="members">{isBn ? 'সকল সক্রিয় সদস্য' : 'Active Members'}</option>
                  <option value="executive">{isBn ? 'কেবল কার্যনির্বাহী/অ্যাডমিন' : 'Executive / Admin Only'}</option>
                </select>
              </div>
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
