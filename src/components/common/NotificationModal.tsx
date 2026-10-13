import React from 'react';
import { Modal } from './Modal';
import { useLanguage } from '../../context/LanguageContext';
import { NotificationItem } from '../../types';
import { Bell, CheckCheck, Clock, ExternalLink } from 'lucide-react';

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllRead,
  onSelectNotification,
}) => {
  const { language, t } = useLanguage();
  const isBn = language === 'bn';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBn ? 'বিজ্ঞপ্তি ও নোটিফিকেশন' : 'Notifications & Alerts'}
      maxWidth="md"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {isBn ? `মোট বিজ্ঞপ্তি (${notifications.length})` : `Total Alerts (${notifications.length})`}
          </span>
          {notifications.some(n => !n.isRead) && (
            <button
              onClick={onMarkAllRead}
              className="flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {t('markAllRead')}
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-medium">
              {isBn ? 'কোনো নতুন বিজ্ঞপ্তি নেই' : 'No notifications found'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {notifications.map(notif => {
              const borderClass = notif.isRead
                ? 'bg-white border-slate-200'
                : 'bg-blue-50/50 border-blue-200';

              return (
                <div
                  key={notif.id}
                  onClick={() => {
                    onSelectNotification(notif);
                    onClose();
                  }}
                  className={`p-3.5 rounded-xl border transition cursor-pointer hover:shadow-xs hover:border-blue-300 ${borderClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!notif.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>
                      )}
                      <h4 className="font-semibold text-sm text-slate-800">
                        {isBn ? notif.title : notif.titleEn}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0">
                      <Clock className="w-3 h-3" />
                      <span>{isBn ? notif.timestamp : notif.timestampEn}</span>
                    </div>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed pl-4">
                    {isBn ? notif.message : notif.messageEn}
                  </p>

                  {notif.linkScreen && (
                    <div className="mt-2 pl-4 flex items-center gap-1 text-[11px] font-medium text-blue-600">
                      <span>{isBn ? 'বিস্তারিত দেখুন' : 'View Details'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
};
