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
  UserRole,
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
import { isSupabaseConfigured, supabase, testSupabaseConnection, ConnectionStatus } from './supabaseClient';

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
  /**
   * Indicates whether the application is running in real Supabase production mode.
   * If false, the application is strictly running in isolated Demo Mode.
   */
  isProduction(): boolean {
    return isSupabaseConfigured();
  }

  private lastDatabaseError: string | null = null;

  getLastDatabaseError(): string | null {
    return this.lastDatabaseError;
  }

  clearLastDatabaseError(): void {
    this.lastDatabaseError = null;
  }

  async getConnectionStatus(): Promise<ConnectionStatus> {
    return testSupabaseConnection();
  }

  // ==========================================
  // MEMBERS MANAGEMENT
  // ==========================================
  async getMembers(): Promise<UserProfile[]> {
    if (this.isProduction() && supabase) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Supabase profiles query error:', error.message);
          this.lastDatabaseError = error.message;
          return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
        }

        this.lastDatabaseError = null;
        if (data && data.length > 0) {
          return data.map(p => ({
            id: p.id,
            memberId: p.member_id,
            fullName: p.full_name,
            fullNameEn: p.full_name_en || p.full_name,
            email: p.email,
            mobile: p.mobile,
            role: p.role,
            status: p.status,
            avatarUrl: p.avatar_url || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&h=400&q=80',
            address: p.address,
            addressEn: p.address_en || p.address,
            dateOfBirth: p.date_of_birth,
            bloodGroup: p.blood_group,
            occupation: p.occupation,
            occupationEn: p.occupation_en,
            joinedDate: p.joined_date,
            joinedDateEn: p.joined_date,
            designation: p.designation,
            designationEn: p.designation_en,
          }));
        }

        return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        this.lastDatabaseError = msg;
        return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
      }
    }

    return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
  }

  getMembersSync(): UserProfile[] {
    return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
  }

  getMemberById(idOrMemberId: string): UserProfile | undefined {
    const members = this.getMembersSync();
    return members.find(m => m.id === idOrMemberId || m.memberId.toLowerCase() === idOrMemberId.toLowerCase());
  }

  /**
   * Approves or updates member status.
   * Enforces role security: caller must be admin or super_admin.
   * Explicitly prevents users from approving their own application.
   */
  updateMemberStatus(id: string, status: MemberStatus, actorRole?: UserRole, actorId?: string): UserProfile {
    // Validate authorization
    if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: কেবলমাত্র ক্লাবের অ্যাডমিন বা সুপার অ্যাডমিন সদস্য অনুমোদন করতে পারেন।');
    }

    // A pending member or any user cannot approve themselves
    if (actorId && actorId === id) {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: একজন সদস্য বা আবেদনকারী নিজের সদস্যপদ অনুমোদন করতে পারেন না।');
    }

    if (this.isProduction() && supabase) {
      supabase
        .from('profiles')
        .update({
          status: status,
          role: status === 'Active' ? 'member' : 'guest',
        })
        .eq('id', id)
        .then(({ error }) => {
          if (error) {
            console.error('Supabase update failed:', error.message);
          }
        });
    }

    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === id);
    if (index === -1) {
      throw new Error('সদস্য পাওয়া যায়নি।');
    }

    // A pending member cannot approve themselves
    members[index].status = status;
    if (status === 'Active' && members[index].role === 'guest') {
      members[index].role = 'member';
    }
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    this.addNotification({
      title: `সদস্য স্ট্যাটাস আপডেট: ${members[index].fullName}`,
      titleEn: `Member status updated: ${members[index].fullNameEn}`,
      message: `স্ট্যাটাস পরিবর্তন করে "${status}" করা হয়েছে।`,
      messageEn: `Status changed to "${status}".`,
      type: status === 'Active' ? 'success' : 'info',
    });

    return members[index];
  }

  /**
   * Updates profile data.
   * Enforces that non-admins cannot modify role or status, and non-admins can only update own profile.
   */
  updateMemberProfile(
    updated: Partial<UserProfile> & { id: string },
    actorRole?: UserRole,
    actorId?: string
  ): UserProfile {
    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === updated.id);
    if (index === -1) {
      throw new Error('সদস্য প্রোফাইল পাওয়া যায়নি।');
    }

    const target = members[index];

    // If attempting to alter role or status without admin privileges
    if ((updated.role && updated.role !== target.role) || (updated.status && updated.status !== target.status)) {
      if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
        throw new Error('অননুমোদিত: সাধারণ সদস্য নিজের ভূমিকা বা স্ট্যাটাস পরিবর্তন করতে পারে না।');
      }
    }

    // Non-admin can only update their own profile
    if (actorId && actorId !== target.id && (!actorRole || !['admin', 'super_admin'].includes(actorRole))) {
      throw new Error('অননুমোদিত: আপনি অন্যের প্রোফাইল সম্পাদনা করতে পারেন না।');
    }

    if (this.isProduction() && supabase) {
      supabase
        .from('profiles')
        .update({
          full_name: updated.fullName,
          full_name_en: updated.fullNameEn,
          mobile: updated.mobile,
          email: updated.email,
          address: updated.address,
          blood_group: updated.bloodGroup,
          occupation: updated.occupation,
          avatar_url: updated.avatarUrl,
        })
        .eq('id', updated.id)
        .then(({ error }) => {
          if (error) {
            console.error('Supabase profile update failed:', error.message);
          }
        });
    }

    members[index] = { ...target, ...updated };
    saveToStorage(STORAGE_KEYS.MEMBERS, members);
    return members[index];
  }

  /**
   * Registers a new applicant.
   * New applicant is strictly initialized with Pending status and guest role.
   */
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
    const members = this.getMembersSync();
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
      status: 'Pending', // Strictly pending! Cannot self-activate.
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

  // ==========================================
  // COMMITTEE
  // ==========================================
  getCommitteeTerms(): CommitteeTerm[] {
    return loadFromStorage(STORAGE_KEYS.COMMITTEES, initialCommitteeTerms);
  }

  updateCommitteeTerms(terms: CommitteeTerm[], actorRole?: UserRole): CommitteeTerm[] {
    if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অ্যাডমিন বা সুপার অ্যাডমিন কমিটি সংক্রান্ত তথ্য পরিবর্তন করতে পারেন।');
    }
    saveToStorage(STORAGE_KEYS.COMMITTEES, terms);
    return terms;
  }

  // ==========================================
  // NOTICES (Requires Secretary / Admin)
  // ==========================================
  getNotices(): Notice[] {
    return loadFromStorage(STORAGE_KEYS.NOTICES, initialNotices);
  }

  createNotice(noticeData: Omit<Notice, 'id'>, actorRole?: UserRole): Notice {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ প্রকাশ করতে পারেন।');
    }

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

  deleteNotice(id: string, actorRole?: UserRole): void {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ ডিলিট করতে পারেন।');
    }

    const notices = this.getNotices().filter(n => n.id !== id);
    saveToStorage(STORAGE_KEYS.NOTICES, notices);
  }

  togglePinNotice(id: string, actorRole?: UserRole): void {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ পিন করতে পারেন।');
    }

    const notices = this.getNotices().map(n => {
      if (n.id === id) {
        return { ...n, isPinned: !n.isPinned };
      }
      return n;
    });
    saveToStorage(STORAGE_KEYS.NOTICES, notices);
  }

  // ==========================================
  // EVENTS
  // ==========================================
  getEvents(): ClubEvent[] {
    return loadFromStorage(STORAGE_KEYS.EVENTS, initialEvents);
  }

  getEventById(id: string): ClubEvent | undefined {
    return this.getEvents().find(e => e.id === id);
  }

  toggleEventRSVP(eventId: string): ClubEvent {
    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) {
      throw new Error('ইভেন্ট পাওয়া যায়নি।');
    }

    const currentStatus = events[index].isUserRegistered;
    events[index].isUserRegistered = !currentStatus;
    events[index].participantsCount += !currentStatus ? 1 : -1;

    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return events[index];
  }

  createEvent(eventData: Omit<ClubEvent, 'id' | 'participantsCount'>, actorRole?: UserRole): ClubEvent {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন ইভেন্ট তৈরি করতে পারেন।');
    }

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

  // ==========================================
  // SPORTS & ALBUMS
  // ==========================================
  getSports(): SportsCompetition[] {
    return loadFromStorage(STORAGE_KEYS.SPORTS, initialSports);
  }

  getAlbums(): Album[] {
    return loadFromStorage(STORAGE_KEYS.ALBUMS, initialAlbums);
  }

  getAlbumById(id: string): Album | undefined {
    return this.getAlbums().find(a => a.id === id);
  }

  addPhotoToAlbum(albumId: string, photo: { url: string; caption: string; captionEn: string }, actorRole?: UserRole): void {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ ফটো আপলোড করতে পারেন।');
    }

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

  createAlbum(title: string, titleEn: string, category: Album['category'], year: string, coverImage: string, actorRole?: UserRole): Album {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ অ্যালবাম তৈরি করতে পারেন।');
    }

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

  // ==========================================
  // MEETINGS
  // ==========================================
  getMeetings(): Meeting[] {
    return loadFromStorage(STORAGE_KEYS.MEETINGS, initialMeetings);
  }

  createMeeting(meetingData: Omit<Meeting, 'id'>, actorRole?: UserRole): Meeting {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সাধারণ সম্পাদক ও অ্যাডমিন সভা আহ্বান করতে পারেন।');
    }

    const meetings = this.getMeetings();
    const newMeeting: Meeting = {
      ...meetingData,
      id: `mt_${Date.now()}`,
    };
    meetings.unshift(newMeeting);
    saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
    return newMeeting;
  }

  // ==========================================
  // FINANCE (Strictly Treasurer / Admin)
  // ==========================================
  getFinanceSummary(actorRole?: UserRole): FinancialSummary {
    if (!actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত: ক্লাবের আর্থিক বিবরণী কেবলমাত্র কোষাধ্যক্ষ ও অ্যাডমিনের জন্য উন্মুক্ত।');
    }
    return loadFromStorage(STORAGE_KEYS.FINANCE_SUMMARY, initialFinanceSummary);
  }

  getTransactions(actorRole?: UserRole): FinancialTransaction[] {
    if (!actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত: আর্থিক লেনদেন তালিকা কেবলমাত্র কোষাধ্যক্ষ ও অ্যাডমিনের জন্য উন্মুক্ত।');
    }
    return loadFromStorage(STORAGE_KEYS.TRANSACTIONS, initialTransactions);
  }

  addTransaction(tx: Omit<FinancialTransaction, 'id'>, actorRole?: UserRole): FinancialTransaction {
    if (!actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: কেবলমাত্র কোষাধ্যক্ষ ও অ্যাডমিন আর্থিক লেনদেন লিপিবদ্ধ করতে পারেন।');
    }

    const transactions = loadFromStorage<FinancialTransaction[]>(STORAGE_KEYS.TRANSACTIONS, initialTransactions);
    const newTx: FinancialTransaction = {
      ...tx,
      id: `tx_${Date.now()}`,
    };
    transactions.unshift(newTx);
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);

    // Update summary
    const summary = loadFromStorage<FinancialSummary>(STORAGE_KEYS.FINANCE_SUMMARY, initialFinanceSummary);
    if (tx.type === 'income') {
      summary.totalIncome += tx.amount;
    } else {
      summary.totalExpense += tx.amount;
    }
    summary.balance = summary.totalIncome - summary.totalExpense;
    saveToStorage(STORAGE_KEYS.FINANCE_SUMMARY, summary);

    return newTx;
  }

  // ==========================================
  // ACTIVITIES & DOCUMENTS
  // ==========================================
  getActivities(): ClubActivity[] {
    return loadFromStorage(STORAGE_KEYS.ACTIVITIES, initialActivities);
  }

  getDocuments(): ClubDocument[] {
    return loadFromStorage(STORAGE_KEYS.DOCUMENTS, initialDocuments);
  }

  // ==========================================
  // NOTIFICATIONS
  // ==========================================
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
