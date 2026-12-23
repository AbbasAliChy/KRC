import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ClubEvent, UserProfile } from '../types';
import { Badge } from '../components/common/Badge';
import { EventAdminPanel } from '../components/events/EventAdminPanel';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Share2,
  CheckCircle2,
  Check,
  Building,
  Loader2,
} from 'lucide-react';

interface EventDetailsPageProps {
  event: ClubEvent;
  members?: UserProfile[];
  onBack: () => void;
  onToggleRSVP: (eventId: string) => Promise<void> | void;
  onCancelEventRsvp?: (eventId: string, targetUserId: string) => Promise<void>;
  onDeleteEvent?: (eventId: string, options?: { cancelAllRsvps?: boolean }) => Promise<{ cancelledRsvps?: number } | void>;
}

export const EventDetailsPage: React.FC<EventDetailsPageProps> = ({
  event,
  members = [],
  onBack,
  onToggleRSVP,
  onCancelEventRsvp,
  onDeleteEvent,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [copied, setCopied] = useState(false);
  const [isRsvpSubmitting, setIsRsvpSubmitting] = useState(false);

  const isEventClosed = event.status === 'completed' || event.status === 'cancelled';
  const isEventFull =
    !event.isUserRegistered &&
    typeof event.maxParticipants === 'number' &&
    event.maxParticipants > 0 &&
    event.participantsCount >= event.maxParticipants;
  const isRsvpDisabled = isRsvpSubmitting || (!event.isUserRegistered && (isEventClosed || isEventFull));

  const handleRsvpClick = async () => {
    if (isRsvpDisabled) return;
    setIsRsvpSubmitting(true);
    try {
      await onToggleRSVP(event.id);
    } finally {
      setIsRsvpSubmitting(false);
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: isBn ? event.title : event.titleEn,
        text: `${isBn ? event.title : event.titleEn} - কাঞ্চনা রেনেসাঁ ক্লাব`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${event.title} - কাঞ্চনা রেনেসাঁ ক্লাব`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4 pb-24 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-800 p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'ইভেন্ট তালিকা' : 'Back to Events'}</span>
        </button>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold transition shadow-xs cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'শেয়ার' : 'Share')}</span>
        </button>
      </div>

      {/* Hero Image with status (Matches Prototype Screen 10) */}
      <div className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900 h-52 sm:h-64">
        <img
          src={event.coverImage}
          alt={event.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>

        <div className="absolute top-3 left-3">
          <Badge status={event.status} type="event" size="md" />
        </div>

        <div className="absolute bottom-3 left-3 right-3 text-white">
          <span className="text-[10px] text-amber-300 uppercase font-black tracking-wider block">
            {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব আয়োজন' : 'KRC Official Event'}
          </span>
          <h1 className="text-lg sm:text-xl font-black text-white leading-tight">
            {isBn ? event.title : event.titleEn}
          </h1>
        </div>
      </div>

      {/* Meta Info Grid (Matches Prototype Screen 10) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3.5">
        <div className="flex items-start gap-3 text-xs">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'তারিখ' : 'Date'}
            </span>
            <span className="font-bold text-slate-800 text-sm">
              {isBn ? event.date : event.dateEn}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 text-xs border-t border-slate-100 pt-3">
          <div className="p-2 rounded-xl bg-amber-50 text-amber-700 shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'সময়' : 'Time'}
            </span>
            <span className="font-bold text-slate-800 text-sm">
              {isBn ? event.time : event.timeEn}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 text-xs border-t border-slate-100 pt-3">
          <div className="p-2 rounded-xl bg-rose-50 text-rose-700 shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'স্থান' : 'Location'}
            </span>
            <span className="font-bold text-slate-800 text-sm">
              {isBn ? event.location : event.locationEn}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-3 text-xs border-t border-slate-100 pt-3">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
            <Building className="w-4 h-4" />
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
              {isBn ? 'আয়োজক' : 'Organizer'}
            </span>
            <span className="font-bold text-slate-800 text-sm">
              {isBn ? event.organizer : event.organizerEn}
            </span>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          {isBn ? 'বিবরণ ও উদ্দেশ্য' : 'Description'}
        </h3>
        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
          {isBn ? event.description : event.descriptionEn}
        </p>
      </div>

      {/* Agenda Timeline if present */}
      {event.agenda && event.agenda.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            {isBn ? 'অনুষ্ঠানের সূচি' : 'Program Agenda'}
          </h3>
          <div className="space-y-2">
            {event.agenda.map((ag, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700">
                <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0"></span>
                <span>{ag}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Staff Event & RSVP Management Panel (hidden automatically for non-staff) */}
      <EventAdminPanel
        events={[event]}
        members={members}
        singleEventMode
        onCancelRsvp={onCancelEventRsvp}
        onDeleteEvent={onDeleteEvent}
        onEventDeleted={() => onBack()}
      />

      {/* Sticky Bottom RSVP Action Bar */}
      <div className="fixed bottom-16 left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-slate-200 max-w-5xl mx-auto z-30 flex items-center gap-3">
        <button
          type="button"
          onClick={handleRsvpClick}
          disabled={isRsvpDisabled}
          className={`flex-1 py-3 px-4 rounded-xl font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 ${
            isRsvpDisabled
              ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
              : event.isUserRegistered
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
              : 'bg-blue-800 hover:bg-blue-900 text-white cursor-pointer'
          }`}
        >
          {isRsvpSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span>
            {isRsvpSubmitting
              ? (isBn ? 'আপডেট হচ্ছে...' : 'Updating...')
              : event.isUserRegistered
              ? (isBn ? '✓ আপনি নিবন্ধিত আছেন (নিবন্ধন বাতিল করুন)' : '✓ Registered (Cancel RSVP)')
              : isEventClosed
              ? (isBn ? 'নিবন্ধন বন্ধ রয়েছে' : 'Registration Closed')
              : isEventFull
              ? (isBn ? 'আসন সংখ্যা পূর্ণ' : 'Event Full')
              : (isBn ? 'আমি অংশগ্রহণ করব (RSVP Now)' : 'RSVP Now')}
          </span>
        </button>
      </div>
    </div>
  );
};
