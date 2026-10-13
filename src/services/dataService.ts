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
  MemberStatus,
} from '../types';
import {
  initialMembers,
  initialCommitteeTerms,
  initialNotices,
  initialEvents,
  initialSports,
  initialAlbums,
  initialMeetings,
  initialFinanceSummary,
  initialTransactions,
  initialActivities,
  initialDocuments,
  initialNotifications,
} from './mockData';

const STORAGE_KEYS = {
  MEMBERS: 'krc_members_data',
  COMMITTEES: 'krc_committees_data',
  NOTICES: 'krc_notices_data',
  EVENTS: 'krc_events_data',
  SPORTS: 'krc_sports_data',
  ALBUMS: 'krc_albums_data',
  MEETINGS: 'krc_meetings_data',
  FINANCE_SUMMARY: 'krc_finance_summary_data',
  TRANSACTIONS: 'krc_transactions_data',
  ACTIVITIES: 'krc_activities_data',
  DOCUMENTS: 'krc_documents_data',
  NOTIFICATIONS: 'krc_notifications_data',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    return JSON.parse(item);
  } catch {
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save to localStorage', e);
  }
}

class DataService {
  // Members
  getMembers(): UserProfile[] {
    return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
  }

  getMemberById(idOrMemberId: string): UserProfile | undefined {
    const members = this.getMembers();
    return members.find(m => m.id === idOrMemberId || m.memberId.toLowerCase() === idOrMemberId.toLowerCase());
  }

  updateMemberStatus(id: string, status: MemberStatus): UserProfile | null {
    const members = this.getMembers();
    const index = members.findIndex(m => m.id === id);
    if (index === -1) return null;

    members[index].status = status;
    if (status === 'Active' && members[index].role === 'guest') {
      members[index].role = 'member';
    }
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Also push a notification
    this.addNotification({
      title: `সদস্য স্ট্যাটাস আপডেট: ${members[index].fullName}`,
      titleEn: `Member status updated: ${members[index].fullNameEn}`,
      message: `স্ট্যাটাস পরিবর্তন করে "${status}" করা হয়েছে।`,
      messageEn: `Status changed to "${status}".`,
      type: status === 'Active' ? 'success' : 'info',
    });

    return members[index];
  }

  updateMemberProfile(updated: Partial<UserProfile> & { id: string }): UserProfile | null {
    const members = this.getMembers();
    const index = members.findIndex(m => m.id === updated.id);
    if (index === -1) return null;

    members[index] = { ...members[index], ...updated };
    saveToStorage(STORAGE_KEYS.MEMBERS, members);
    return members[index];
  }

  registerMember(data: {
    fullName: string;
    fullNameEn: string;
    mobile: string;
    email: string;
    address: string;
    addressEn: string;
    dateOfBirth?: string;
    avatarUrl?: string;
    proposedMemberId?: string;
  }): UserProfile {
    const members = this.getMembers();
    const nextNumber = members.length + 1;
    const memberId = data.proposedMemberId || `CRK-${String(nextNumber).padStart(3, '0')}`;

    const newMember: UserProfile = {
      id: `m_${Date.now()}`,
      memberId,
      fullName: data.fullName,
      fullNameEn: data.fullNameEn || data.fullName,
      mobile: data.mobile,
      email: data.email,
      address: data.address,
      addressEn: data.addressEn || data.address,
      dateOfBirth: data.dateOfBirth,
      role: 'guest',
      status: 'Pending',
      avatarUrl: data.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&h=400&q=80',
      joinedDate: 'আজ, ২০২৬',
      joinedDateEn: 'Today, 2026',
      designation: 'আবেদনকারী',
      designationEn: 'Applicant',
      stats: { meetingsAttended: 0, activitiesCount: 0, feePayments: '০/১২' },
    };

    members.unshift(newMember);
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    this.addNotification({
      title: 'নতুন সদস্য আবেদন জমা হয়েছে',
      titleEn: 'New Member Registration Submitted',
      message: `${newMember.fullName} (${memberId}) সদস্যপদের জন্য আবেদন করেছেন।`,
      messageEn: `${newMember.fullNameEn} applied for membership.`,
      type: 'warning',
      linkScreen: 'admin',
    });

    return newMember;
  }

  // Committee
  getCommitteeTerms(): CommitteeTerm[] {
    return loadFromStorage(STORAGE_KEYS.COMMITTEES, initialCommitteeTerms);
  }

  // Notices
  getNotices(): Notice[] {
    return loadFromStorage(STORAGE_KEYS.NOTICES, initialNotices);
  }

  createNotice(noticeData: Omit<Notice, 'id'>): Notice {
    const notices = this.getNotices();
    const newNotice: Notice = {
      ...noticeData,
      id: `n_${Date.now()}`,
      isNew: true,
    };
    notices.unshift(newNotice);
    saveToStorage(STORAGE_KEYS.NOTICES, notices);

    this.addNotification({
      title: 'নতুন নোটিশ প্রকাশিত হয়েছে',
      titleEn: 'New Notice Published',
      message: newNotice.title,
      messageEn: newNotice.titleEn,
      type: 'info',
      linkScreen: 'notices',
    });

    return newNotice;
  }

  deleteNotice(id: string): void {
    const notices = this.getNotices().filter(n => n.id !== id);
    saveToStorage(STORAGE_KEYS.NOTICES, notices);
  }

  togglePinNotice(id: string): void {
    const notices = this.getNotices().map(n => {
      if (n.id === id) {
        return { ...n, isPinned: !n.isPinned };
      }
      return n;
    });
    saveToStorage(STORAGE_KEYS.NOTICES, notices);
  }

  // Events
  getEvents(): ClubEvent[] {
    return loadFromStorage(STORAGE_KEYS.EVENTS, initialEvents);
  }

  getEventById(id: string): ClubEvent | undefined {
    return this.getEvents().find(e => e.id === id);
  }

  toggleEventRSVP(eventId: string): ClubEvent | null {
    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) return null;

    const currentStatus = events[index].isUserRegistered;
    events[index].isUserRegistered = !currentStatus;
    events[index].participantsCount += !currentStatus ? 1 : -1;

    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return events[index];
  }

  createEvent(eventData: Omit<ClubEvent, 'id' | 'participantsCount'>): ClubEvent {
    const events = this.getEvents();
    const newEvent: ClubEvent = {
      ...eventData,
      id: `e_${Date.now()}`,
      participantsCount: 1,
      isUserRegistered: true,
    };
    events.unshift(newEvent);
    saveToStorage(STORAGE_KEYS.EVENTS, events);

    this.addNotification({
      title: 'নতুন ইভেন্ট ঘোষণা',
      titleEn: 'New Event Announced',
      message: newEvent.title,
      messageEn: newEvent.titleEn,
      type: 'info',
      linkScreen: 'events',
    });

    return newEvent;
  }

  // Sports
  getSports(): SportsCompetition[] {
    return loadFromStorage(STORAGE_KEYS.SPORTS, initialSports);
  }

  // Albums & Photos
  getAlbums(): Album[] {
    return loadFromStorage(STORAGE_KEYS.ALBUMS, initialAlbums);
  }

  getAlbumById(id: string): Album | undefined {
    return this.getAlbums().find(a => a.id === id);
  }

  addPhotoToAlbum(albumId: string, photo: { url: string; caption: string; captionEn: string }): void {
    const albums = this.getAlbums();
    const index = albums.findIndex(a => a.id === albumId);
    if (index === -1) return;

    albums[index].photos.unshift({
      id: `p_${Date.now()}`,
      url: photo.url,
      caption: photo.caption,
      captionEn: photo.captionEn,
      uploadedAt: 'আজ, ২০২৬',
    });
    albums[index].photoCount += 1;
    saveToStorage(STORAGE_KEYS.ALBUMS, albums);
  }

  createAlbum(title: string, titleEn: string, category: Album['category'], year: string, coverImage: string): Album {
    const albums = this.getAlbums();
    const newAlbum: Album = {
      id: `alb_${Date.now()}`,
      title,
      titleEn,
      category,
      year,
      photoCount: 0,
      coverImage,
      photos: [],
    };
    albums.unshift(newAlbum);
    saveToStorage(STORAGE_KEYS.ALBUMS, albums);
    return newAlbum;
  }

  // Meetings
  getMeetings(): Meeting[] {
    return loadFromStorage(STORAGE_KEYS.MEETINGS, initialMeetings);
  }

  createMeeting(meetingData: Omit<Meeting, 'id'>): Meeting {
    const meetings = this.getMeetings();
    const newMeeting: Meeting = {
      ...meetingData,
      id: `mt_${Date.now()}`,
    };
    meetings.unshift(newMeeting);
    saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
    return newMeeting;
  }

  // Finance
  getFinanceSummary(): FinancialSummary {
    return loadFromStorage(STORAGE_KEYS.FINANCE_SUMMARY, initialFinanceSummary);
  }

  getTransactions(): FinancialTransaction[] {
    return loadFromStorage(STORAGE_KEYS.TRANSACTIONS, initialTransactions);
  }

  addTransaction(tx: Omit<FinancialTransaction, 'id'>): FinancialTransaction {
    const transactions = this.getTransactions();
    const newTx: FinancialTransaction = {
      ...tx,
      id: `tx_${Date.now()}`,
    };
    transactions.unshift(newTx);
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);

    // Update summary
    const summary = this.getFinanceSummary();
    if (tx.type === 'income') {
      summary.totalIncome += tx.amount;
    } else {
      summary.totalExpense += tx.amount;
    }
    summary.balance = summary.totalIncome - summary.totalExpense;
    saveToStorage(STORAGE_KEYS.FINANCE_SUMMARY, summary);

    return newTx;
  }

  // Activities & Documents
  getActivities(): ClubActivity[] {
    return loadFromStorage(STORAGE_KEYS.ACTIVITIES, initialActivities);
  }

  getDocuments(): ClubDocument[] {
    return loadFromStorage(STORAGE_KEYS.DOCUMENTS, initialDocuments);
  }

  // Notifications
  getNotifications(): NotificationItem[] {
    return loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, initialNotifications);
  }

  addNotification(item: Omit<NotificationItem, 'id' | 'timestamp' | 'timestampEn' | 'isRead'>): void {
    const notifs = this.getNotifications();
    const newNotif: NotificationItem = {
      ...item,
      id: `notif_${Date.now()}`,
      timestamp: 'এইমাত্র',
      timestampEn: 'Just now',
      isRead: false,
    };
    notifs.unshift(newNotif);
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
  }

  markNotificationsAsRead(): void {
    const notifs = this.getNotifications().map(n => ({ ...n, isRead: true }));
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
  }

  // Reset demo
  resetToDemoDefaults(): void {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  }
}

export const dataService = new DataService();
