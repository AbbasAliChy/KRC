import React from 'react';
import { MemberStatus, NoticePriority, EventStatus } from '../../types';
import { useLanguage } from '../../context/LanguageContext';

interface BadgeProps {
  status?: MemberStatus | NoticePriority | EventStatus | string;
  type?: 'status' | 'priority' | 'event' | 'custom';
  color?: 'green' | 'blue' | 'amber' | 'red' | 'gray';
  children?: React.ReactNode;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, type = 'status', color, children, size = 'sm' }) => {
  const { language } = useLanguage();

  const isBn = language === 'bn';
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';

  if (children) {
    const colorClasses = {
      green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      blue: 'bg-blue-50 text-blue-700 border-blue-200',
      amber: 'bg-amber-50 text-amber-700 border-amber-200',
      red: 'bg-rose-50 text-rose-700 border-rose-200',
      gray: 'bg-slate-100 text-slate-700 border-slate-200',
    }[color || 'blue'];

    return (
      <span className={`inline-flex items-center rounded-full font-medium border ${sizeClasses} ${colorClasses}`}>
        {children}
      </span>
    );
  }

  // Member Status
  if (type === 'status') {
    switch (status) {
      case 'Active':
        return (
          <span className={`inline-flex items-center rounded-full font-medium bg-emerald-50 text-emerald-700 border border-emerald-300 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5"></span>
            {isBn ? 'সক্রিয় সদস্য' : 'Active Member'}
          </span>
        );
      case 'Pending':
        return (
          <span className={`inline-flex items-center rounded-full font-medium bg-amber-50 text-amber-700 border border-amber-300 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse"></span>
            {isBn ? 'অপেক্ষমাণ' : 'Pending'}
          </span>
        );
      case 'Rejected':
        return (
          <span className={`inline-flex items-center rounded-full font-medium bg-rose-50 text-rose-700 border border-rose-300 ${sizeClasses}`}>
            {isBn ? 'প্রত্যাখ্যাত' : 'Rejected'}
          </span>
        );
      case 'Former':
        return (
          <span className={`inline-flex items-center rounded-full font-medium bg-slate-100 text-slate-600 border border-slate-300 ${sizeClasses}`}>
            {isBn ? 'সাবেক সদস্য' : 'Former Member'}
          </span>
        );
      default:
        return (
          <span className={`inline-flex items-center rounded-full font-medium bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}>
            {status}
          </span>
        );
    }
  }

  // Notice Priority
  if (type === 'priority') {
    switch (status) {
      case 'urgent':
        return (
          <span className={`inline-flex items-center rounded-full font-bold bg-rose-100 text-rose-800 border border-rose-300 ${sizeClasses}`}>
            {isBn ? 'জরুরি' : 'Urgent'}
          </span>
        );
      case 'important':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-amber-100 text-amber-800 border border-amber-300 ${sizeClasses}`}>
            {isBn ? 'গুরুত্বপূর্ণ' : 'Important'}
          </span>
        );
      case 'event':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-blue-100 text-blue-800 border border-blue-300 ${sizeClasses}`}>
            {isBn ? 'অনুষ্ঠান' : 'Event'}
          </span>
        );
      case 'meeting':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 ${sizeClasses}`}>
            {isBn ? 'সভা' : 'Meeting'}
          </span>
        );
      default:
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses}`}>
            {isBn ? 'সাধারণ' : 'General'}
          </span>
        );
    }
  }

  // Event status
  if (type === 'event') {
    switch (status) {
      case 'upcoming':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300 ${sizeClasses}`}>
            {isBn ? 'আসন্ন' : 'Upcoming'}
          </span>
        );
      case 'ongoing':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-blue-100 text-blue-800 border border-blue-300 ${sizeClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mr-1 animate-ping"></span>
            {isBn ? 'চলমান' : 'Ongoing'}
          </span>
        );
      case 'completed':
        return (
          <span className={`inline-flex items-center rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-300 ${sizeClasses}`}>
            {isBn ? 'সম্পন্ন' : 'Completed'}
          </span>
        );
      default:
        return null;
    }
  }

  return null;
};
