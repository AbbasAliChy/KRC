import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ClubActivity } from '../types';
import { HeartHandshake, MapPin, Calendar, Users, CheckCircle2 } from 'lucide-react';

interface ActivitiesPageProps {
  activities: ClubActivity[];
}

export const ActivitiesPage: React.FC<ActivitiesPageProps> = ({ activities }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      <div>
        <h2 className="text-lg font-black text-slate-900 tracking-tight">
          {isBn ? 'সামাজিক কার্যক্রম ও সেবা' : 'Social Service & Welfare'}
        </h2>
        <p className="text-xs text-slate-500">
          {isBn ? 'বৃক্ষরোপণ, জরুরি ত্রাণ, শিক্ষা সহায়তা ও রক্তদান ক্যাম্প' : 'Community development initiatives'}
        </p>
      </div>

      <div className="space-y-4">
        {activities.map(act => (
          <div
            key={act.id}
            className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:border-blue-300 transition"
          >
            {/* Image */}
            <div className="relative h-44 w-full bg-slate-900">
              <img src={act.images[0]} alt="" className="w-full h-full object-cover" />
              <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                {act.status === 'completed'
                  ? (isBn ? 'সম্পন্ন কর্মসূচি' : 'Completed')
                  : (isBn ? 'আসন্ন কর্মসূচি' : 'Upcoming')}
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-2.5">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                {isBn ? act.title : act.titleEn}
              </h3>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isBn ? act.date : act.dateEn}</span>
                </span>

                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>{isBn ? act.location : act.locationEn}</span>
                </span>

                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{act.participantsCount} {isBn ? 'জন স্বেচ্ছাসেবক' : 'Volunteers'}</span>
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                {isBn ? act.description : act.descriptionEn}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
