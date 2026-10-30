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
  BloodDonor,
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
  initialBloodDonors,
} from './mockData';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';

const STORAGE_KEYS = {
  MEMBERS: 'krc_live_v3_members',
  COMMITTEES: 'krc_live_v3_committees',
  NOTICES: 'krc_live_v3_notices',
  EVENTS: 'krc_live_v3_events',
  SPORTS: 'krc_live_v3_sports',
  ALBUMS: 'krc_live_v3_albums',
  MEETINGS: 'krc_live_v3_meetings',
  FINANCE_SUMMARY: 'krc_live_v3_finance_summary',
  TRANSACTIONS: 'krc_live_v3_transactions',
  ACTIVITIES: 'krc_live_v3_activities',
  DOCUMENTS: 'krc_live_v3_documents',
  NOTIFICATIONS: 'krc_live_v3_notifications',
  BLOOD_DONORS: 'krc_live_v3_blood_donors',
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

export interface FirebaseConnectionStatus {
  isConfigured: boolean;
  isConnected: boolean;
  projectId: string;
  databaseId: string;
  error?: string;
}

class DataService {
  private lastDatabaseError: string | null = null;
  private isFirebaseConnected = false;

  constructor() {
    this.initFirebaseCheck();
  }

  private async initFirebaseCheck() {
    try {
      const ok = await testConnection();
      this.isFirebaseConnected = ok;
    } catch {
      this.isFirebaseConnected = false;
    }
  }

  async getConnectionStatus(): Promise<FirebaseConnectionStatus> {
    try {
      const ok = await testConnection();
      this.isFirebaseConnected = ok;
      return {
        isConfigured: true,
        isConnected: ok,
        projectId: 'corded-wall-401dl',
        databaseId: 'ai-studio-kanchanarenaissa-78562634-27ee-4bc8-9ed7-a46e562627f5',
      };
    } catch (e) {
      return {
        isConfigured: true,
        isConnected: false,
        projectId: 'corded-wall-401dl',
        databaseId: 'ai-studio-kanchanarenaissa-78562634-27ee-4bc8-9ed7-a46e562627f5',
        error: e instanceof Error ? e.message : String(e),
      };
    }
  }

  getLastDatabaseError(): string | null {
    return this.lastDatabaseError;
  }

  clearLastDatabaseError(): void {
    this.lastDatabaseError = null;
  }

  // ==========================================
  // MEMBERS MANAGEMENT
  // ==========================================
  async getMembers(): Promise<UserProfile[]> {
    const cached = this.getMembersSync();
    try {
      const snapshot = await getDocs(collection(db, 'members'));
      if (!snapshot.empty) {
        const remoteMembers: UserProfile[] = [];
        snapshot.forEach(docSnap => {
          remoteMembers.push(docSnap.data() as UserProfile);
        });
        saveToStorage(STORAGE_KEYS.MEMBERS, remoteMembers);
        return remoteMembers;
      }
    } catch (error) {
      // If error occurs, catch and log properly
      console.warn('Could not fetch from Firestore, serving cached members:', error);
    }
    return cached;
  }

  getMembersSync(): UserProfile[] {
    return loadFromStorage(STORAGE_KEYS.MEMBERS, initialMembers);
  }

  getMemberById(idOrMemberId: string): UserProfile | undefined {
    const members = this.getMembersSync();
    return members.find(
      m => m.id === idOrMemberId || m.memberId.toLowerCase() === idOrMemberId.toLowerCase()
    );
  }

  /**
   * Approves or updates member status.
   * Enforces role security: caller must be admin or super_admin.
   */
  updateMemberStatus(id: string, status: MemberStatus, actorRole?: UserRole, actorId?: string): UserProfile {
    if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: কেবলমাত্র ক্লাবের অ্যাডমিন বা সুপার অ্যাডমিন সদস্য অনুমোদন করতে পারেন।');
    }

    if (actorId && actorId === id) {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: একজন সদস্য বা আবেদনকারী নিজের সদস্যপদ অনুমোদন করতে পারেন না।');
    }

    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === id);
    if (index === -1) {
      throw new Error('সদস্য পাওয়া যায়নি।');
    }

    members[index].status = status;
    if (status === 'Active' && members[index].role === 'guest') {
      members[index].role = 'member';
    }
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Sync to Firestore
    try {
      const path = `members/${id}`;
      setDoc(doc(db, 'members', id), members[index]).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    } catch {
      // Background sync
    }

    this.addNotification({
      title: `সদস্য স্ট্যাটাস আপডেট: ${members[index].fullName}`,
      titleEn: `Member status updated: ${members[index].fullNameEn}`,
      message: `স্ট্যাটাস পরিবর্তন করে "${status}" করা হয়েছে।`,
      messageEn: `Status changed to "${status}".`,
      type: status === 'Active' ? 'success' : 'info',
    });

    return members[index];
  }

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

    if ((updated.role && updated.role !== target.role) || (updated.status && updated.status !== target.status)) {
      if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
        throw new Error('অননুমোদিত: সাধারণ সদস্য নিজের ভূমিকা বা স্ট্যাটাস পরিবর্তন করতে পারে না।');
      }
    }

    if (actorId && actorId !== target.id && (!actorRole || !['admin', 'super_admin'].includes(actorRole))) {
      throw new Error('অননুমোদিত: আপনি অন্যের প্রোফাইল সম্পাদনা করতে পারেন না।');
    }

    members[index] = { ...target, ...updated };
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Sync to Firestore
    try {
      const path = `members/${updated.id}`;
      setDoc(doc(db, 'members', updated.id), members[index]).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    } catch {
      // Handled
    }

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

    // Sync to Firestore
    try {
      const path = `members/${newMember.id}`;
      setDoc(doc(db, 'members', newMember.id), newMember).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });
    } catch {
      // Local fallback
    }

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

  async fetchNotices(): Promise<Notice[]> {
    const cached = this.getNotices();
    try {
      const snapshot = await getDocs(collection(db, 'notices'));
      if (!snapshot.empty) {
        const notices: Notice[] = [];
        snapshot.forEach(docSnap => notices.push(docSnap.data() as Notice));
        saveToStorage(STORAGE_KEYS.NOTICES, notices);
        return notices;
      }
    } catch {
      // Serve cached
    }
    return cached;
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

    try {
      const path = `notices/${newNotice.id}`;
      setDoc(doc(db, 'notices', newNotice.id), newNotice).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });
    } catch {
      // Sync
    }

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

    try {
      const path = `notices/${id}`;
      deleteDoc(doc(db, 'notices', id)).catch(err => {
        handleFirestoreError(err, OperationType.DELETE, path);
      });
    } catch {
      // Sync
    }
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

    try {
      const path = `events/${newEvent.id}`;
      setDoc(doc(db, 'events', newEvent.id), newEvent).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });
    } catch {
      // Background sync
    }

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
  // FINANCE (Treasurer / Admin)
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

    // Sync to Firestore
    try {
      const path = `transactions/${newTx.id}`;
      setDoc(doc(db, 'transactions', newTx.id), newTx).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });
    } catch {
      // Sync
    }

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

  exportTransactionsToCSV(actorRole?: UserRole): string {
    const txs = this.getTransactions(actorRole);
    const headers = 'ID,তারিখ,বিবরণ,ধরন,খাত,পরিমাণ (টাকা),রসিদ নম্বর,লিপিবদ্ধকারী\n';
    const rows = txs.map(t => 
      `"${t.id}","${t.date}","${t.description.replace(/"/g, '""')}","${t.type === 'income' ? 'আয়' : 'ব্যয়'}","${t.category}","${t.amount}","${t.receiptNo}","${t.recordedBy}"`
    ).join('\n');
    return headers + rows;
  }

  // ==========================================
  // EMERGENCY BLOOD HUB (কাঞ্চনা রক্তদান ডিরেক্টরি)
  // ==========================================
  getBloodDonors(): BloodDonor[] {
    return loadFromStorage(STORAGE_KEYS.BLOOD_DONORS, initialBloodDonors);
  }

  async fetchBloodDonors(): Promise<BloodDonor[]> {
    const cached = this.getBloodDonors();
    try {
      const snapshot = await getDocs(collection(db, 'blood_donors'));
      if (!snapshot.empty) {
        const donors: BloodDonor[] = [];
        snapshot.forEach(docSnap => donors.push(docSnap.data() as BloodDonor));
        saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);
        return donors;
      }
    } catch {
      // Cached
    }
    return cached;
  }

  registerBloodDonor(donor: Omit<BloodDonor, 'id'>): BloodDonor {
    const donors = this.getBloodDonors();
    const newDonor: BloodDonor = {
      ...donor,
      id: `bd_${Date.now()}`,
    };
    donors.unshift(newDonor);
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    try {
      const path = `blood_donors/${newDonor.id}`;
      setDoc(doc(db, 'blood_donors', newDonor.id), newDonor).catch(err => {
        handleFirestoreError(err, OperationType.CREATE, path);
      });
    } catch {
      // Local
    }

    return newDonor;
  }

  toggleDonorAvailability(id: string, actorRole?: UserRole, actorId?: string): BloodDonor {
    const donors = this.getBloodDonors();
    const index = donors.findIndex(d => d.id === id);
    if (index === -1) {
      throw new Error('রক্তদাতা পাওয়া যায়নি।');
    }

    donors[index].isAvailable = !donors[index].isAvailable;
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    try {
      const path = `blood_donors/${id}`;
      setDoc(doc(db, 'blood_donors', id), donors[index]).catch(err => {
        handleFirestoreError(err, OperationType.UPDATE, path);
      });
    } catch {
      // Sync
    }

    return donors[index];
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

  resetToDemoDefaults(): void {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  }
}

export const dataService = new DataService();
