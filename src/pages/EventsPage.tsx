import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ClubEvent, EventStatus } from '../types';
import { Badge } from '../components/common/Badge';
import { CreateEventModal } from '../components/forms/CreateEventModal';
import { Calendar, MapPin, Clock, Users, Plus, ArrowRight, Sparkles } from 'lucide-react';

interface EventsPageProps {
  events: ClubEvent[];
  onSelectEvent: (eventId: string) => void;
  onCreateEvent: (event: Omit<ClubEvent, 'id' | 'participantsCount'>) => void;
  onNavigateAnnual: () => void;
}

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  onSelectEvent,
  onCreateEvent,
  onNavigateAnnual,
}) => {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [activeStatus, setActiveStatus] = useState<EventStatus>('upcoming');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const canManageEvents = hasPermission(['super_admin', 'admin', 'secretary']);

  const filteredEvents = events.filter(e => {
    if (activeStatus === 'upcoming') return e.status === 'upcoming';
    if (activeStatus === 'ongoing') return e.status === 'ongoing';
    if (activeStatus === 'completed') return e.status === 'completed';
    return true;
  });

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {isBn ? 'ক্লাব কার্যক্রম ও ইভেন্ট' : 'Club Events & Programs'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'বার্ষিক অনুষ্ঠান, ক্রীড়া ও সমাজসেবামূলক আয়োজন' : 'Annual programs & community gatherings'}
          </p>
        </div>

        {canManageEvents && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন ইভেন্ট' : 'New Event'}</span>
          </button>
        )}
      </div>

      {/* Featured Annual Program 2026 banner button */}
      <div
        onClick={onNavigateAnnual}
        className="p-4 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 rounded-3xl text-white shadow-md flex items-center justify-between gap-3 cursor-pointer hover:shadow-lg transition transform hover:-translate-y-0.5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-2xl">
            <Sparkles className="w-6 h-6 text-amber-200" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black tracking-widest text-amber-200 block">
              {isBn ? 'বিশেষ আয়োজন' : 'Flagship Program'}
            </span>
            <h3 className="font-black text-sm sm:text-base leading-tight">
              {isBn ? 'বার্ষিক অনুষ্ঠান ২০২৬ (Annual Program)' : 'Annual Program 2026'}
            </h3>
            <p className="text-xs text-amber-100 mt-0.5">
              {isBn ? 'সময়সূচি, অতিথি, ক্রীড়া ও পুরস্কার তালিকা' : 'Schedule, guests, sports & awards'}
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-white shrink-0" />
      </div>

      {/* Status Filter Tabs (Matches Prototype Screen 9: আসন্ন, চলমান, সম্পন্ন) */}
      <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <button
          onClick={() => setActiveStatus('upcoming')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeStatus === 'upcoming'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'আসন্ন (Upcoming)' : 'Upcoming'}
        </button>

        <button
          onClick={() => setActiveStatus('ongoing')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeStatus === 'ongoing'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'চলমান (Ongoing)' : 'Ongoing'}
        </button>

        <button
          onClick={() => setActiveStatus('completed')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
            activeStatus === 'completed'
              ? 'bg-blue-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {isBn ? 'সম্পন্ন (Past)' : 'Completed'}
        </button>
      </div>

      {/* Events List (Matches Prototype Screen 9) */}
      <div className="space-y-3">
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200">
            <p className="text-sm font-semibold">
              {isBn ? 'এই বিভাগে কোনো ইভেন্ট পাওয়া যায়নি।' : 'No events found in this category.'}
            </p>
          </div>
        ) : (
          filteredEvents.map(event => (
            <div
              key={event.id}
              onClick={() => onSelectEvent(event.id)}
              className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-sm transition cursor-pointer"
            >
              <div className="flex gap-3.5 items-start">
                {/* Event Image */}
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden shrink-0 border border-slate-100 bg-slate-900 shadow-xs">
                  <img src={event.coverImage} alt={event.title} className="w-full h-full object-cover" />
                  <div className="absolute top-1 left-1">
                    <Badge status={event.status} type="event" size="sm" />
                  </div>
                </div>

                {/* Event Details */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">
                    {isBn ? event.title : event.titleEn}
                  </h3>

                  <div className="mt-2 space-y-1 text-xs text-slate-500 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{isBn ? event.date : event.dateEn}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">{isBn ? event.location : event.locationEn}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" />
                      <span>{event.participantsCount} {isBn ? 'জন অংশগ্রহণকারী' : 'RSVP'}</span>
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEvent(event.id);
                      }}
                      className="px-3 py-1 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg text-xs font-bold transition flex items-center gap-1"
                    >
                      <span>{isBn ? 'বিস্তারিত' : 'Details'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <CreateEventModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSave={onCreateEvent}
      />
    </div>
  );
};
