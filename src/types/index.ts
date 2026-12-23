/**
 * Data models and TypeScript interfaces for Kanchana Renaissance Club
 * (কাঞ্চনা রেনেসাঁ ক্লাব)
 */

export type UserRole = 
  | 'guest'
  | 'member'
  | 'committee_member'
  | 'treasurer'
  | 'secretary'
  | 'admin'
  | 'super_admin';

export type MemberStatus = 'Pending' | 'Active' | 'Rejected' | 'Suspended' | 'Former';

export type NoticePriority = 'urgent' | 'important' | 'general' | 'meeting' | 'event';

export type EventStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';

export type MeetingType = 
  | 'monthly'
  | 'executive'
  | 'annual_general'
  | 'special';

export type TransactionType = 'income' | 'expense';

export interface UserProfile {
  id: string;
  memberId: string; // e.g. CRK-001
  fullName: string;
  fullNameEn: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: MemberStatus;
  avatarUrl: string;
  address: string;
  addressEn: string;
  dateOfBirth?: string;
  bloodGroup?: string;
  occupation?: string;
  occupationEn?: string;
  joinedDate: string; // e.g. "০১ জানুয়ারি, ২০২২"
  joinedDateEn: string; // e.g. "01 January 2022"
  designation?: string;
  designationEn?: string;
  committeeHistory?: {
    term: string;
    role: string;
    roleEn: string;
  }[];
  stats?: {
    meetingsAttended: number;
    activitiesCount: number;
    feePayments: string; // e.g. "১০/১২"
  };
  achievements?: string[];
  documents?: {
    name: string;
    url: string;
    date: string;
  }[];
}

export interface CommitteeMember {
  id: string;
  memberId: string;
  name: string;
  nameEn: string;
  position: string;
  positionEn: string;
  phone: string;
  email?: string;
  avatarUrl: string;
  order: number;
}

export interface CommitteeTerm {
  term: string; // e.g. "2026–2027" / "২০২৬–২০২৮"
  title: string;
  titleEn: string;
  isCurrent: boolean;
  members: CommitteeMember[];
}

export interface Notice {
  id: string;
  title: string;
  titleEn: string;
  content: string;
  contentEn: string;
  category: NoticePriority;
  publishDate: string;
  publishDateEn: string;
  author: string;
  authorEn: string;
  isPinned: boolean;
  isNew?: boolean;
  attachmentUrl?: string;
  attachmentName?: string;
}

export interface ClubEvent {
  id: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  date: string;
  dateEn: string;
  time: string;
  timeEn: string;
  location: string;
  locationEn: string;
  organizer: string;
  organizerEn: string;
  coverImage: string;
  status: EventStatus;
  maxParticipants?: number;
  participantsCount: number;
  isUserRegistered?: boolean;
  agenda?: string[];
  lastCancelledRsvpUid?: string;
}

export interface Album {
  id: string;
  title: string;
  titleEn: string;
  category: 'Annual Program' | 'Sports' | 'Social Activities' | 'Meetings' | 'Awards' | 'Miscellaneous';
  year: string;
  photoCount: number;
  coverImage: string;
  visibility?: 'public' | 'members' | 'admin';
  photos: {
    id: string;
    url: string;
    caption: string;
    captionEn: string;
    uploadedAt: string;
  }[];
}

export interface SportsCompetition {
  id: string;
  name: string;
  nameEn: string;
  category: string;
  winner: string;
  winnerEn: string;
  runnerUp: string;
  runnerUpEn: string;
  date: string;
  dateEn: string;
  trophyType: 'gold' | 'silver' | 'medal';
  participantsCount: number;
  imageUrl?: string;
}

export interface Meeting {
  id: string;
  title: string;
  titleEn: string;
  type: MeetingType;
  date: string;
  dateEn: string;
  time: string;
  timeEn: string;
  location: string;
  locationEn: string;
  status: 'upcoming' | 'completed';
  visibility?: 'members' | 'executive';
  agenda: string[];
  agendaEn: string[];
  decisions?: string[];
  decisionsEn?: string[];
  attendeesCount?: number;
  minutesUrl?: string;
}

export interface FinancialSummary {
  period: string; // e.g. "আগস্ট, ২০২৬"
  periodEn: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  incomeCategories: {
    category: string;
    categoryEn: string;
    amount: number;
    icon: string;
  }[];
  expenseCategories: {
    category: string;
    categoryEn: string;
    amount: number;
    icon: string;
  }[];
}

export interface FinancialTransaction {
  id: string;
  date: string;
  dateEn: string;
  type: TransactionType;
  category: string;
  categoryEn: string;
  description: string;
  descriptionEn: string;
  amount: number;
  receiptNo: string;
  recordedBy: string;
}

export interface ClubActivity {
  id: string;
  title: string;
  titleEn: string;
  date: string;
  dateEn: string;
  location: string;
  locationEn: string;
  description: string;
  descriptionEn: string;
  images: string[];
  participantsCount: number;
  status: 'upcoming' | 'completed';
}

export interface ClubDocument {
  id: string;
  title: string;
  titleEn: string;
  category: 'Constitution' | 'Rules' | 'Minutes' | 'Annual Report' | 'Certificate';
  uploadedDate: string;
  fileSize: string;
  downloadUrl: string;
  fileType: 'pdf' | 'doc';
}

export interface NotificationItem {
  id: string;
  title: string;
  titleEn: string;
  message: string;
  messageEn: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  timestamp: string;
  timestampEn: string;
  isRead: boolean;
  linkScreen?: string;
}

export interface EventRsvp {
  uid: string;
  eventId: string;
  memberName: string;
  createdAt: string;
}

export interface BloodDonor {
  id: string;
  ownerUid?: string;
  name: string;
  nameEn?: string;
  bloodGroup: string; // e.g. A+, B+, O+, AB+
  phone: string;
  phoneConsent: boolean;
  directoryListed?: boolean;
  location: string; // e.g. কাঞ্চনা, চুনতি, সাতকানিয়া
  locationEn?: string;
  lastDonated?: string;
  isAvailable: boolean;
  memberId?: string;
}

export interface MemberIdIndex {
  memberId: string;
  email: string;
  uid: string;
  updatedAt: string;
}
