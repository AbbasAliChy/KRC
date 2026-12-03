import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Notice } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { CreateNoticeModal } from '../components/forms/CreateNoticeModal';
import { isValidHttpUrl } from '../services/dataService';
import {
  Pin,
  User,
  Paperclip,
  Plus,
  Search,
  Trash2,
  FileText,
  CheckCircle2,
} from 'lucide-react';

interface NoticesPageProps {
  notices: Notice[];
  onCreateNotice: (notice: Omit<Notice, 'id'>) => void;
  onDeleteNotice: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export const NoticesPage: React.FC<NoticesPageProps> = ({
  notices,
  onCreateNotice,
  onDeleteNotice,
  onTogglePin,
}) => {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [downloadNote, setDownloadNote] = useState('');

  const canManageNotices = hasPermission(['super_admin', 'admin', 'secretary']);

  const handleDownloadAttachment = (notice: Notice) => {
    if (notice.attachmentUrl && isValidHttpUrl(notice.attachmentUrl)) {
      const link = document.createElement('a');
      link.href = notice.attachmentUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = notice.attachmentName || 'notice-attachment';
      link.click();
    } else {
      const summary = [
        notice.title,
        notice.titleEn,
        `Published: ${notice.publishDate} (${notice.author})`,
        '',
        notice.content,
      ].join('\n');
      const blob = new Blob(['\uFEFF' + summary], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(notice.attachmentName || notice.id).replace(/\.[^/.]+$/, '')}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }
    setDownloadNote(isBn ? 'সংযুক্ত নথি ডাউনলোড সম্পন্ন হয়েছে।' : 'Notice summary downloaded.');
    setTimeout(() => setDownloadNote(''), 3000);
  };

  const filteredNotices = notices.filter(n => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.titleEn.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (activeCategory === 'all') return true;
    return n.category === activeCategory;
  });

  // Sort pinned first
  const sortedNotices = [...filteredNotices].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {isBn ? 'ক্লাব নোটিশ বোর্ড' : 'Notice Board'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'জরুরি বিজ্ঞপ্তি ও সাংগঠনিক নির্দেশনাবলী' : 'Official club announcements'}
          </p>
        </div>

        {canManageNotices && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন নোটিশ' : 'New Notice'}</span>
          </button>
        )}
      </div>

      {/* Search & Category Filter Pills */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={isBn ? 'নোটিশ খুঁজুন...' : 'Search notices...'}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'all', label: isBn ? 'সকল নোটিশ' : 'All' },
            { id: 'urgent', label: isBn ? 'জরুরি' : 'Urgent' },
            { id: 'important', label: isBn ? 'গুরুত্বপূর্ণ' : 'Important' },
            { id: 'general', label: isBn ? 'সাধারণ' : 'General' },
            { id: 'meeting', label: isBn ? 'সভা সংক্রান্ত' : 'Meeting' },
            { id: 'event', label: isBn ? 'অনুষ্ঠান' : 'Event' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notices List */}
      <div className="space-y-3">
        {sortedNotices.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200">
            <p className="text-sm font-semibold">{isBn ? 'কোনো নোটিশ পাওয়া যায়নি।' : 'No notices found.'}</p>
          </div>
        ) : (
          sortedNotices.map(notice => (
            <div
              key={notice.id}
              onClick={() => {
                setDownloadNote('');
                setSelectedNotice(notice);
              }}
              className={`p-4 rounded-2xl border transition shadow-xs hover:shadow-sm cursor-pointer relative ${
                notice.isPinned
                  ? 'bg-gradient-to-r from-amber-50/70 to-orange-50/40 border-amber-300'
                  : 'bg-white border-slate-200/90 hover:border-blue-400'
              }`}
            >
              {/* Header Badges */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {notice.isPinned && (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
                      <Pin className="w-3 h-3 fill-amber-700 text-amber-700" />
                      <span>{isBn ? 'পিনকৃত' : 'Pinned'}</span>
                    </span>
                  )}
                  <Badge status={notice.category} type="priority" size="sm" />
                </div>

                <span className="text-[11px] text-slate-400 font-medium">
                  {isBn ? notice.publishDate : notice.publishDateEn}
                </span>
              </div>

              {/* Title & Excerpt */}
              <h3 className="font-bold text-sm text-slate-900 leading-snug">
                {isBn ? notice.title : notice.titleEn}
              </h3>

              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                {isBn ? notice.content : notice.contentEn}
              </p>

              {/* Footer Meta */}
              <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5 font-medium">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>{isBn ? notice.author : notice.authorEn}</span>
                </div>

                <div className="flex items-center gap-3">
                  {notice.attachmentName && (
                    <span className="flex items-center gap-1 text-blue-700 font-semibold">
                      <Paperclip className="w-3 h-3" />
                      <span>{isBn ? 'সংযুক্তি' : 'Attachment'}</span>
                    </span>
                  )}

                  {canManageNotices && (
                    <div
                      className="flex items-center gap-2"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onTogglePin(notice.id)}
                        className="text-slate-400 hover:text-amber-600 p-1"
                        title="Toggle Pin"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteNotice(notice.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Delete Notice"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Notice Detail Reader Modal */}
      {selectedNotice && (
        <Modal
          isOpen={Boolean(selectedNotice)}
          onClose={() => setSelectedNotice(null)}
          title={isBn ? 'নোটিশের বিস্তারিত' : 'Notice Details'}
          maxWidth="md"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <Badge status={selectedNotice.category} type="priority" size="md" />
              <span className="text-xs text-slate-500">
                {isBn ? selectedNotice.publishDate : selectedNotice.publishDateEn}
              </span>
            </div>

            <h2 className="text-base font-black text-slate-900 leading-snug">
              {isBn ? selectedNotice.title : selectedNotice.titleEn}
            </h2>

            <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500 flex items-center justify-between">
              <span>{isBn ? 'প্রকাশক:' : 'Published by:'} <strong>{isBn ? selectedNotice.author : selectedNotice.authorEn}</strong></span>
              <span>কাঞ্চনা রেনেসাঁ ক্লাব</span>
            </div>

            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line space-y-2">
              {isBn ? selectedNotice.content : selectedNotice.contentEn}
            </div>

            {selectedNotice.attachmentName && (
              <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/50 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-blue-900 font-semibold truncate">
                    <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                    <span className="truncate">{selectedNotice.attachmentName}</span>
                  </div>
                  <button
                    onClick={() => handleDownloadAttachment(selectedNotice)}
                    className="px-2.5 py-1 bg-blue-700 text-white font-bold rounded-lg shrink-0 cursor-pointer text-[11px]"
                  >
                    {isBn ? 'ডাউনলোড' : 'Download'}
                  </button>
                </div>
                {downloadNote && (
                  <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{downloadNote}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Create Notice Modal */}
      <CreateNoticeModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={onCreateNotice}
      />
    </div>
  );
};
