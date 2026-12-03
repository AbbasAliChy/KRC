import {
  UserProfile,
  CommitteeTerm,
  Notice,
  ClubEvent,
  Album,
  SportsCompetition,
  Meeting,
  FinancialSummary,
  FinancialTransaction,
  ClubActivity,
  ClubDocument,
  NotificationItem,
  BloodDonor,
} from '../types';

/**
 * Clean production initial state for Kanchana Renaissance Club (KRC)
 * Demo dummy contents and unauthenticated privileged records have been removed.
 */

export const initialMembers: UserProfile[] = [];

export const initialCommitteeTerms: CommitteeTerm[] = [
  {
    term: '২০২৬–২০২৮',
    title: 'কার্যনির্বাহী পরিষদ (২০২৬–২০২৮)',
    titleEn: 'Executive Committee (2026-2028)',
    isCurrent: true,
    members: [],
  },
];

export const initialNotices: Notice[] = [];

export const initialEvents: ClubEvent[] = [];

export const initialSports: SportsCompetition[] = [];

export const initialAlbums: Album[] = [];

export const initialMeetings: Meeting[] = [];

export const initialFinanceSummary: FinancialSummary = {
  period: '২০২৬',
  periodEn: '2026',
  totalIncome: 0,
  totalExpense: 0,
  balance: 0,
  incomeCategories: [],
  expenseCategories: [],
};

export const initialTransactions: FinancialTransaction[] = [];

export const initialActivities: ClubActivity[] = [];

export const initialDocuments: ClubDocument[] = [
  {
    id: 'doc_bylaws',
    title: 'কাঞ্চনা রেনেসাঁ ক্লাব গঠনতন্ত্র ও কার্যপ্রণালী বিধিমালা',
    titleEn: 'KRC Official Constitution & Bylaws',
    category: 'Constitution',
    uploadedDate: 'অক্টোবর, ২০২৬',
    fileSize: 'অফিশিয়াল নথি',
    downloadUrl: '#',
    fileType: 'doc',
  },
];

export const initialNotifications: NotificationItem[] = [];

export const initialBloodDonors: BloodDonor[] = [];
