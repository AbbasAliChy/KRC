import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { ClubEvent, EventRsvp, UserProfile, UserRole } from '../../types';
import { dataService } from '../../services/dataService';
import { getFriendlyErrorMessage } from '../../lib/firebase';
import { Badge } from '../common/Badge';
import {
  Calendar,
  Users,
  Trash2,
  UserMinus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';

export interface EventAdminPanelProps {
  events: ClubEvent[];
  members?: UserProfile[];
  singleEventMode?: boolean;
  onCancelRsvp?: (eventId: string, targetUserId: string) => Promise<void>;
  onDeleteEvent?: (eventId: string, options?: { cancelAllRsvps?: boolean }) => Promise<{ cancelledRsvps?: number } | void>;
  onEventDeleted?: (eventId: string) => void;
  title?: string;
}

const STAFF_ROLES: UserRole[] = ['super_admin', 'admin', 'secretary'];

export const EventAdminPanel: React.FC<EventAdminPanelProps> = ({
  events,
  members = [],
  singleEventMode = false,
  onCancelRsvp,
  onDeleteEvent,
  onEventDeleted,
  title,
}) => {
  const { language } = useLanguage();
  const { currentRole, hasPermission } = useAuth();
  const isBn = language === 'bn';

  const canManage = hasPermission(STAFF_ROLES);

  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || '');
  const [rsvps, setRsvps] = useState<EventRsvp[]>([]);
  const [isLoadingRsvps, setIsLoadingRsvps] = useState(false);
  const [selectedRsvpUid, setSelectedRsvpUid] = useState<string>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [deleteConfirmEvent, setDeleteConfirmEvent] = useState<ClubEvent | null>(null);
  const [deleteModalRsvps, setDeleteModalRsvps] = useState<EventRsvp[]>([]);
  const [isCheckingDeleteRsvps, setIsCheckingDeleteRsvps] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const memberById = useMemo(() => {
    const map = new Map<string, UserProfile>();
    for (const m of members) {
      map.set(m.id, m);
    }
    return map;
  }, [members]);

  useEffect(() => {
    if (events.length === 0) {
      setSelectedEventId('');
      setRsvps([]);
      setSelectedRsvpUid('');
      return;
    }
    if (!events.some(e => e.id === selectedEventId)) {
      setSelectedEventId(events[0].id);
    }
  }, [events, selectedEventId]);

  const activeEvent = useMemo(
    () => events.find(e => e.id === selectedEventId) || (singleEventMode ? events[0] : undefined),
    [events, selectedEventId, singleEventMode]
  );

  const loadRsvps = useCallback(
    async (eventId: string) => {
      if (!canManage || !eventId) {
        setRsvps([]);
        return;
      }
      setIsLoadingRsvps(true);
      try {
        const list = await dataService.fetchEventRsvps(eventId, currentRole);
        setRsvps(list);
        setSelectedRsvpUid(prev => (list.some(r => r.uid === prev) ? prev : list[0]?.uid || ''));
      } catch (err) {
        setRsvps([]);
        setFeedback({
          type: 'error',
          message: getFriendlyErrorMessage(
            err,
            isBn ? 'RSVP তালিকা লোড করতে ব্যর্থ হয়েছে।' : 'Failed to load RSVP list.',
            isBn
          ),
        });
      } finally {
        setIsLoadingRsvps(false);
      }
    },
    [canManage, currentRole, isBn]
  );

  useEffect(() => {
    if (activeEvent?.id && canManage) {
      loadRsvps(activeEvent.id);
    }
  }, [activeEvent?.id, canManage, loadRsvps]);

  if (!canManage) {
    return null;
  }

  const selectedRsvp = rsvps.find(r => r.uid === selectedRsvpUid);

  const getAttendeeDisplayLabel = (rsvp: EventRsvp): string => {
    const matched = memberById.get(rsvp.uid);
    const name = matched ? (isBn ? matched.fullName : matched.fullNameEn || matched.fullName) : rsvp.memberName;
    if (matched?.memberId) {
      return `${name} (${matched.memberId})`;
    }
    return name;
  };

  const handleConfirmCancelRsvp = async () => {
    if (!activeEvent || !selectedRsvp) return;
    setIsCancelling(true);
    setFeedback(null);
    try {
      if (onCancelRsvp) {
        await onCancelRsvp(activeEvent.id, selectedRsvp.uid);
      } else {
        await dataService.cancelEventRSVPByAdmin(activeEvent.id, selectedRsvp.uid, currentRole);
      }
      const removedLabel = getAttendeeDisplayLabel(selectedRsvp);
      setCancelConfirmOpen(false);
      setFeedback({
        type: 'success',
        message: isBn
          ? `${removedLabel}-এর RSVP সফলভাবে বাতিল করা হয়েছে এবং অংশগ্রহণকারী কাউন্টার আপডেট হয়েছে।`
          : `Cancelled RSVP for ${removedLabel} and updated the participant count atomically.`,
      });
      await loadRsvps(activeEvent.id);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getFriendlyErrorMessage(
          err,
          isBn ? 'RSVP বাতিল করা যায়নি।' : 'Failed to cancel RSVP.',
          isBn
        ),
      });
      setCancelConfirmOpen(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const openDeleteModal = async (event: ClubEvent) => {
    setDeleteConfirmEvent(event);
    setDeleteError(null);
    setDeleteModalRsvps([]);
    setIsCheckingDeleteRsvps(true);
    try {
      const list = await dataService.fetchEventRsvps(event.id, currentRole);
      setDeleteModalRsvps(list);
    } catch (err) {
      setDeleteError(
        getFriendlyErrorMessage(
          err,
          isBn ? 'ইভেন্টের RSVP যাচাই করা যায়নি।' : 'Failed to verify event RSVPs before deletion.',
          isBn
        )
      );
    } finally {
      setIsCheckingDeleteRsvps(false);
    }
  };

  const handleConfirmDeleteEvent = async (cancelAllRsvps: boolean) => {
    if (!deleteConfirmEvent) return;
    setIsDeleting(true);
    setDeleteError(null);
    setFeedback(null);
    try {
      let cancelledCount = 0;
      if (onDeleteEvent) {
        const res = await onDeleteEvent(deleteConfirmEvent.id, { cancelAllRsvps });
        cancelledCount = res?.cancelledRsvps ?? 0;
      } else {
        const res = await dataService.deleteEventSafely(deleteConfirmEvent.id, currentRole, {
          cancelAllRsvps,
        });
        cancelledCount = res.cancelledRsvps;
      }
      const deletedTitle = isBn ? deleteConfirmEvent.title : deleteConfirmEvent.titleEn;
      const deletedId = deleteConfirmEvent.id;
      setDeleteConfirmEvent(null);
      setDeleteModalRsvps([]);
      setFeedback({
        type: 'success',
        message:
          cancelledCount > 0
            ? isBn
              ? `"${deletedTitle}" ইভেন্ট এবং ${cancelledCount}টি RSVP নিরাপদে মুছে ফেলা হয়েছে।`
              : `Safely deleted "${deletedTitle}" after cancelling ${cancelledCount} RSVP(s).`
            : isBn
            ? `"${deletedTitle}" ইভেন্ট নিরাপদে মুছে ফেলা হয়েছে।`
            : `Safely deleted event "${deletedTitle}".`,
      });
      onEventDeleted?.(deletedId);
    } catch (err) {
      setDeleteError(
        getFriendlyErrorMessage(
          err,
          isBn ? 'ইভেন্ট মুছে ফেলা যায়নি।' : 'Failed to delete event safely.',
          isBn
        )
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const hasDeleteOrphans =
    deleteModalRsvps.length > 0 || (deleteConfirmEvent?.participantsCount ?? 0) > 0;
  const hasCounterMismatchOnly =
    deleteModalRsvps.length === 0 && (deleteConfirmEvent?.participantsCount ?? 0) > 0;

  return (
    <div
      className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-4"
      data-testid="event-admin-panel"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
            {title || (isBn ? 'ইভেন্ট ও RSVP ব্যবস্থাপনা' : 'Event & RSVP Management')}
          </h3>
        </div>
        <span className="text-[10px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
          {isBn ? 'সম্পাদক / অ্যাডমিন' : 'Staff Only'}
        </span>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          data-testid={`event-admin-feedback-${feedback.type}`}
          className={`p-3 rounded-xl border text-xs font-semibold flex items-start justify-between gap-2 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            aria-label={isBn ? 'বার্তা বন্ধ করুন' : 'Dismiss'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div className="py-6 text-center text-slate-400 text-xs font-semibold">
          {isBn ? 'ব্যবস্থাপনার জন্য কোনো ইভেন্ট পাওয়া যায়নি।' : 'No events available to manage.'}
        </div>
      ) : (
        <div className="space-y-4">
          {!singleEventMode && (
            <div className="space-y-1.5">
              <label
                htmlFor="admin-event-select"
                className="text-[11px] font-bold text-slate-600 block"
              >
                {isBn ? 'ইভেন্ট নির্বাচন করুন' : 'Select Event'}
              </label>
              <select
                id="admin-event-select"
                data-testid="admin-event-select"
                value={selectedEventId}
                onChange={e => {
                  setSelectedEventId(e.target.value);
                  setFeedback(null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {events.map(ev => (
                  <option key={ev.id} value={ev.id}>
                    {(isBn ? ev.title : ev.titleEn)} — {ev.participantsCount} {isBn ? 'জন RSVP' : 'RSVP'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeEvent && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge status={activeEvent.status} type="event" size="sm" />
                    <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                      {isBn ? activeEvent.title : activeEvent.titleEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      {isBn ? activeEvent.date : activeEvent.dateEn}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                      <Users className="w-3.5 h-3.5 text-emerald-600" />
                      {activeEvent.participantsCount}{' '}
                      {isBn ? 'জন নিবন্ধিত' : 'registered'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => loadRsvps(activeEvent.id)}
                    disabled={isLoadingRsvps}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                    title={isBn ? 'রিফ্রেশ করুন' : 'Refresh RSVPs'}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRsvps ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{isBn ? 'রিফ্রেশ' : 'Refresh'}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="open-delete-event-btn"
                    onClick={() => openDeleteModal(activeEvent)}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ইভেন্ট মুছুন' : 'Delete Event'}</span>
                  </button>
                </div>
              </div>

              {/* Member RSVP Selection & Cancellation */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor={`rsvp-member-select-${activeEvent.id}`}
                    className="font-bold text-slate-700"
                  >
                    {isBn ? 'নিবন্ধিত সদস্য নির্বাচন করে RSVP বাতিল করুন' : 'Cancel Member RSVP'}
                  </label>
                  <span className="font-mono text-slate-500">
                    {rsvps.length} {isBn ? 'টি রেকর্ড' : 'record(s)'}
                  </span>
                </div>

                {isLoadingRsvps ? (
                  <div
                    data-testid="rsvp-loading"
                    className="flex items-center gap-2 text-xs text-slate-500 py-2"
                  >
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    <span>{isBn ? 'RSVP তালিকা লোড হচ্ছে...' : 'Loading registered members...'}</span>
                  </div>
                ) : rsvps.length === 0 ? (
                  <p className="text-xs text-slate-500 py-1.5">
                    {isBn
                      ? 'এই ইভেন্টে কোনো নিবন্ধিত RSVP রেকর্ড নেই।'
                      : 'No active RSVP records found for this event.'}
                  </p>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      id={`rsvp-member-select-${activeEvent.id}`}
                      data-testid="rsvp-member-select"
                      value={selectedRsvpUid}
                      onChange={e => setSelectedRsvpUid(e.target.value)}
                      disabled={isCancelling}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer disabled:opacity-60"
                    >
                      {rsvps.map(r => (
                        <option key={r.uid} value={r.uid}>
                          {getAttendeeDisplayLabel(r)}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      data-testid="open-cancel-rsvp-btn"
                      onClick={() => setCancelConfirmOpen(true)}
                      disabled={!selectedRsvp || isCancelling}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isCancelling ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UserMinus className="w-3.5 h-3.5" />
                      )}
                      <span>{isBn ? 'RSVP বাতিল করুন' : 'Cancel RSVP'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cancel RSVP Confirmation Modal */}
      {cancelConfirmOpen && activeEvent && selectedRsvp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          data-testid="cancel-rsvp-modal"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h4 className="font-black text-sm text-slate-900">
                  {isBn ? 'RSVP বাতিলের নিশ্চিতকরণ' : 'Confirm RSVP Cancellation'}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isBn
                    ? `আপনি কি "${activeEvent.title}" ইভেন্ট থেকে ${getAttendeeDisplayLabel(selectedRsvp)}-এর নিবন্ধন বাতিল করতে চান? এতে অংশগ্রহণকারী কাউন্টার স্বয়ংক্রিয়ভাবে ১ কমবে।`
                    : `Cancel RSVP for ${getAttendeeDisplayLabel(selectedRsvp)} from "${activeEvent.titleEn}"? The participant counter will decrement atomically by 1.`}
                </p>
              </div>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelConfirmOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setCancelConfirmOpen(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                {isBn ? 'ফিরে যান' : 'Keep RSVP'}
              </button>
              <button
                type="button"
                data-testid="confirm-cancel-rsvp-btn"
                disabled={isCancelling}
                onClick={handleConfirmCancelRsvp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {isCancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isCancelling
                    ? isBn
                      ? 'বাতিল হচ্ছে...'
                      : 'Cancelling...'
                    : isBn
                    ? 'হ্যাঁ, বাতিল করুন'
                    : 'Confirm Cancel'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safe Event Deletion Confirmation Modal */}
      {deleteConfirmEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          data-testid="delete-event-modal"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h4 className="font-black text-sm text-rose-800">
                  {isBn ? 'ইভেন্ট মুছে ফেলার নিশ্চিতকরণ' : 'Confirm Safe Event Deletion'}
                </h4>
                <p className="text-xs text-slate-700 font-semibold">
                  {isBn ? deleteConfirmEvent.title : deleteConfirmEvent.titleEn}
                </p>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setDeleteConfirmEvent(null);
                  setDeleteError(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isCheckingDeleteRsvps ? (
              <div className="flex items-center gap-2 text-xs text-slate-600 py-3">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>{isBn ? 'সক্রিয় ও অরফান RSVP যাচাই হচ্ছে...' : 'Checking for active or orphaned RSVPs...'}</span>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="text-slate-600 font-medium">
                    {isBn ? 'কাউন্টার / RSVP রেকর্ড:' : 'Counter / RSVP records:'}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {deleteConfirmEvent.participantsCount} / {deleteModalRsvps.length}
                  </span>
                </div>

                {hasDeleteOrphans && !hasCounterMismatchOnly && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 leading-relaxed">
                    {isBn
                      ? `এই ইভেন্টে ${deleteModalRsvps.length}টি RSVP রেকর্ড রয়েছে। অরফান ডেটা এড়াতে ইভেন্ট মোছার আগে সকল RSVP নিরাপদে বাতিল করতে হবে।`
                      : `This event has ${deleteModalRsvps.length} RSVP record(s). To prevent orphaned documents, all RSVPs must be atomically cancelled before deleting the event.`}
                  </div>
                )}

                {hasCounterMismatchOnly && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 leading-relaxed">
                    {isBn
                      ? 'কোনো RSVP রেকর্ড পাওয়া যায়নি কিন্তু কাউন্টার এখনো শূন্য নয়। নিরাপত্তা নিয়ম অনুযায়ী ইভেন্ট মোছা স্থগিত রাখা হয়েছে।'
                      : 'No RSVP documents were found, but participantsCount is still above 0. Deletion is blocked until the counter is reconciled.'}
                  </div>
                )}

                {!hasDeleteOrphans && (
                  <p className="text-slate-600 leading-relaxed">
                    {isBn
                      ? 'কোনো সক্রিয় বা অরফান RSVP নেই। আপনি নিরাপদে এই ইভেন্টটি মুছে ফেলতে পারেন। এটি আর ফিরিয়ে আনা যাবে না।'
                      : 'No active or orphaned RSVPs exist. This event can be safely deleted. This action cannot be undone.'}
                  </p>
                )}

                {deleteError && (
                  <div
                    role="alert"
                    data-testid="delete-event-error"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{deleteError}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setDeleteConfirmEvent(null);
                  setDeleteError(null);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>

              {!isCheckingDeleteRsvps && (
                hasDeleteOrphans && !hasCounterMismatchOnly ? (
                  <button
                    type="button"
                    data-testid="confirm-cleanup-delete-event-btn"
                    disabled={isDeleting}
                    onClick={() => handleConfirmDeleteEvent(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {isDeleting
                        ? isBn
                          ? 'পরিষ্কার ও মুছে ফেলা হচ্ছে...'
                          : 'Cleaning up & deleting...'
                        : isBn
                        ? 'সব RSVP বাতিল করে মুছুন'
                        : 'Cancel All RSVPs & Delete'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="confirm-delete-event-btn"
                    disabled={isDeleting || hasCounterMismatchOnly}
                    onClick={() => handleConfirmDeleteEvent(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {isDeleting
                        ? isBn
                          ? 'মুছে ফেলা হচ্ছে...'
                          : 'Deleting...'
                        : isBn
                        ? 'ইভেন্ট মুছুন'
                        : 'Confirm Delete'}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
