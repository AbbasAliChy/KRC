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
 * Demo dummy contents have been completely removed.
 * Super Admin / Developer profile configured for abbasalictg01815@gmail.com.
 */

export const initialMembers: UserProfile[] = [
  {
    id: 'dev_abbasalictg',
    memberId: 'KRC-DEV-001',
    fullName: 'ইঞ্জিনিয়ার আব্বাস আলী',
    fullNameEn: 'Engr. Abbas Ali',
    email: 'abbasalictg01815@gmail.com',
    mobile: '01815-000000',
    role: 'super_admin',
    status: 'Active',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&h=400&q=80',
    address: 'কাঞ্চনা, সাতকানিয়া, চট্টগ্রাম',
    addressEn: 'Kanchana, Satkania, Chittagong',
    dateOfBirth: '১৯৯৫-০১-০১',
    bloodGroup: 'A+',
    occupation: 'সফটওয়্যার ডেভেলপার ও ইঞ্জিনিয়ার',
    occupationEn: 'Software Developer & Engineer',
    joinedDate: 'অক্টোবর, ২০২৬',
    joinedDateEn: 'October 2026',
    designation: 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন',
    designationEn: 'System Developer & Super Admin',
    stats: {
      meetingsAttended: 0,
      activitiesCount: 0,
      feePayments: '০/১২',
    },
    achievements: ['কাঞ্চনা রেনেসাঁ ক্লাব ডিজিটাল প্ল্যাটফর্ম নির্মাতা'],
    documents: [],
  },
];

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
  period: 'অক্টোবর, ২০২৬',
  periodEn: 'October 2026',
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
    fileSize: '১.২ MB',
    downloadUrl: '#',
    fileType: 'pdf',
  },
];

export const initialNotifications: NotificationItem[] = [];

export const initialBloodDonors: BloodDonor[] = [];
