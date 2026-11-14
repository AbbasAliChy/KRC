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
  OperationType,
  handleFirestoreError,
  diagnoseFirebaseConnection,
  DetailedDiagnosticResult,
} from '../lib/firebase';
import {
  collection,
  doc,
  getDocs,
  getDoc,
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

class DataService {
  private lastDatabaseError: string | null = null;

  async getDiagnosticStatus(): Promise<DetailedDiagnosticResult> {
    return await diagnoseFirebaseConnection();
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
      console.warn('Could not fetch members from Firestore, using cached records:', error);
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

  getMemberByEmail(email: string): UserProfile | undefined {
    const members = this.getMembersSync();
    return members.find(m => m.email.toLowerCase() === email.toLowerCase());
  }

  async fetchMemberFromCloud(id: string): Promise<UserProfile | null> {
    try {
      const snap = await getDoc(doc(db, 'members', id));
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        // Update local cache
        const members = this.getMembersSync();
        const idx = members.findIndex(m => m.id === id);
        if (idx !== -1) {
          members[idx] = data;
        } else {
          members.unshift(data);
        }
        saveToStorage(STORAGE_KEYS.MEMBERS, members);
        return data;
      }
    } catch (e) {
      console.warn('Error fetching member from cloud:', e);
    }
    return null;
  }

  /**
   * Approves or updates member status with role validation and Firestore sync.
   */
  async updateMemberStatus(
    id: string,
    status: MemberStatus,
    actorRole?: UserRole,
    actorId?: string
  ): Promise<UserProfile> {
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
    const path = `members/${id}`;
    try {
      await setDoc(doc(db, 'members', id), members[index]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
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

  async updateMemberProfile(
    updated: Partial<UserProfile> & { id: string },
    actorRole?: UserRole,
    actorId?: string
  ): Promise<UserProfile> {
    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === updated.id);
    if (index === -1) {
      throw new Error('সদস্য প্রোফাইল পাওয়া যায়নি।');
    }

    const target = members[index];

    // Enforce role immutability for ordinary members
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
    const path = `members/${updated.id}`;
    try {
      await setDoc(doc(db, 'members', updated.id), members[index]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    return members[index];
  }

  async registerMember(data: {
    id?: string;
    fullName: string;
    fullNameEn: string;
    mobile: string;
    email: string;
    address: string;
    addressEn: string;
    dateOfBirth?: string;
    avatarUrl?: string;
    proposedMemberId?: string;
  }): Promise<UserProfile> {
    const members = this.getMembersSync();
    const nextNumber = members.length + 1;
    const memberId = data.proposedMemberId || `CRK-${String(nextNumber).padStart(3, '0')}`;
    const id = data.id || `m_${Date.now()}`;

    const newMember: UserProfile = {
      id,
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

    // Remove any placeholder with same ID or email
    const filtered = members.filter(m => m.id !== id && m.email.toLowerCase() !== data.email.toLowerCase());
    filtered.unshift(newMember);
    saveToStorage(STORAGE_KEYS.MEMBERS, filtered);

    // Sync to Firestore
    const path = `members/${newMember.id}`;
    try {
      await setDoc(doc(db, 'members', newMember.id), newMember);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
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
    } catch (e) {
      console.warn('Error fetching notices from Firestore:', e);
    }
    return cached;
  }

  async createNotice(noticeData: Omit<Notice, 'id'>, actorRole?: UserRole): Promise<Notice> {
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

    const path = `notices/${newNotice.id}`;
    try {
      await setDoc(doc(db, 'notices', newNotice.id), newNotice);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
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

  async deleteNotice(id: string, actorRole?: UserRole): Promise<void> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ ডিলিট করতে পারেন।');
    }

    const notices = this.getNotices().filter(n => n.id !== id);
    saveToStorage(STORAGE_KEYS.NOTICES, notices);

    const path = `notices/${id}`;
    try {
      await deleteDoc(doc(db, 'notices', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async togglePinNotice(id: string, actorRole?: UserRole): Promise<void> {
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

    const target = notices.find(n => n.id === id);
    if (target) {
      const path = `notices/${id}`;
      try {
        await setDoc(doc(db, 'notices', id), target);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }

  // ==========================================
  // EVENTS
  // ==========================================
  getEvents(): ClubEvent[] {
    return loadFromStorage(STORAGE_KEYS.EVENTS, initialEvents);
  }

  async fetchEvents(): Promise<ClubEvent[]> {
    const cached = this.getEvents();
    try {
      const snapshot = await getDocs(collection(db, 'events'));
      if (!snapshot.empty) {
        const events: ClubEvent[] = [];
        snapshot.forEach(docSnap => events.push(docSnap.data() as ClubEvent));
        saveToStorage(STORAGE_KEYS.EVENTS, events);
        return events;
      }
    } catch (e) {
      console.warn('Error fetching events from Firestore:', e);
    }
    return cached;
  }

  getEventById(id: string): ClubEvent | undefined {
    return this.getEvents().find(e => e.id === id);
  }

  async toggleEventRSVP(eventId: string): Promise<ClubEvent> {
    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) {
      throw new Error('ইভেন্ট পাওয়া যায়নি।');
    }

    const currentStatus = events[index].isUserRegistered;
    events[index].isUserRegistered = !currentStatus;
    events[index].participantsCount += !currentStatus ? 1 : -1;

    saveToStorage(STORAGE_KEYS.EVENTS, events);

    const path = `events/${eventId}`;
    try {
      await setDoc(doc(db, 'events', eventId), events[index]);
    } catch (e) {
      console.warn('Background sync failed for event RSVP:', e);
    }

    return events[index];
  }

  async createEvent(
    eventData: Omit<ClubEvent, 'id' | 'participantsCount'>,
    actorRole?: UserRole
  ): Promise<ClubEvent> {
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

    const path = `events/${newEvent.id}`;
    try {
      await setDoc(doc(db, 'events', newEvent.id), newEvent);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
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

  addPhotoToAlbum(
    albumId: string,
    photo: { url: string; caption: string; captionEn: string },
    actorRole?: UserRole
  ): void {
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

  createAlbum(
    title: string,
    titleEn: string,
    category: Album['category'],
    year: string,
    coverImage: string,
    actorRole?: UserRole
  ): Album {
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

  async fetchTransactions(actorRole?: UserRole): Promise<FinancialTransaction[]> {
    if (!actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত: আর্থিক লেনদেন তালিকা কেবলমাত্র কোষাধ্যক্ষ ও অ্যাডমিনের জন্য উন্মুক্ত।');
    }
    const cached = this.getTransactions(actorRole);
    try {
      const snapshot = await getDocs(collection(db, 'transactions'));
      if (!snapshot.empty) {
        const remoteTxs: FinancialTransaction[] = [];
        snapshot.forEach(docSnap => remoteTxs.push(docSnap.data() as FinancialTransaction));
        saveToStorage(STORAGE_KEYS.TRANSACTIONS, remoteTxs);
        return remoteTxs;
      }
    } catch (e) {
      console.warn('Error fetching transactions from Firestore:', e);
    }
    return cached;
  }

  async addTransaction(
    tx: Omit<FinancialTransaction, 'id'>,
    actorRole?: UserRole
  ): Promise<FinancialTransaction> {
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
    const path = `transactions/${newTx.id}`;
    try {
      await setDoc(doc(db, 'transactions', newTx.id), newTx);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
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
    } catch (e) {
      console.warn('Error fetching blood donors from Firestore:', e);
    }
    return cached;
  }

  async registerBloodDonor(donor: Omit<BloodDonor, 'id'>): Promise<BloodDonor> {
    const donors = this.getBloodDonors();
    const newDonor: BloodDonor = {
      ...donor,
      id: `bd_${Date.now()}`,
    };
    donors.unshift(newDonor);
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    const path = `blood_donors/${newDonor.id}`;
    try {
      await setDoc(doc(db, 'blood_donors', newDonor.id), newDonor);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    return newDonor;
  }

  async toggleDonorAvailability(id: string, actorRole?: UserRole, actorId?: string): Promise<BloodDonor> {
    const donors = this.getBloodDonors();
    const index = donors.findIndex(d => d.id === id);
    if (index === -1) {
      throw new Error('রক্তদাতা পাওয়া যায়নি।');
    }

    donors[index].isAvailable = !donors[index].isAvailable;
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    const path = `blood_donors/${id}`;
    try {
      await setDoc(doc(db, 'blood_donors', id), donors[index]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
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
