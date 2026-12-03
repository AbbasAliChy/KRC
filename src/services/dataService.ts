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
  initialTransactions,
  initialActivities,
  initialDocuments,
  initialNotifications,
  initialBloodDonors,
} from './mockData';
import {
  auth,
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
  query,
  where,
  writeBatch,
} from 'firebase/firestore';

const STORAGE_KEYS = {
  MEMBERS: 'krc_live_v4_members',
  COMMITTEES: 'krc_live_v4_committees',
  NOTICES: 'krc_live_v4_notices',
  EVENTS: 'krc_live_v4_events',
  SPORTS: 'krc_live_v4_sports',
  ALBUMS: 'krc_live_v4_albums',
  MEETINGS: 'krc_live_v4_meetings',
  TRANSACTIONS: 'krc_live_v4_transactions',
  ACTIVITIES: 'krc_live_v4_activities',
  DOCUMENTS: 'krc_live_v4_documents',
  NOTIFICATIONS: 'krc_live_v4_notifications',
  BLOOD_DONORS: 'krc_live_v4_blood_donors',
};

const DEFAULT_AVATAR_URL =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&h=400&q=80';

export function isValidHttpUrl(url: string): boolean {
  if (!url || url === '#') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeUrlOrFallback(url?: string, fallback = ''): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  return isValidHttpUrl(trimmed) ? trimmed.slice(0, 500) : fallback;
}

export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function clampStr(val: string | undefined, maxLen: number): string | undefined {
  if (val === undefined) return undefined;
  return val.trim().slice(0, maxLen);
}

function cleanForFirestore<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result as T;
}

function toDirectoryEntry(member: UserProfile) {
  return cleanForFirestore({
    id: member.id,
    memberId: clampStr(member.memberId, 30) || 'KRC-001',
    fullName: clampStr(member.fullName, 100) || 'Member',
    fullNameEn: clampStr(member.fullNameEn || member.fullName, 100) || 'Member',
    status: member.status,
    avatarUrl: sanitizeUrlOrFallback(member.avatarUrl, DEFAULT_AVATAR_URL),
    bloodGroup: clampStr(member.bloodGroup, 20),
    joinedDate: clampStr(member.joinedDate, 50),
    joinedDateEn: clampStr(member.joinedDateEn, 50),
    designation: clampStr(member.designation, 100),
    designationEn: clampStr(member.designationEn, 100),
  });
}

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
  async getMembers(actorRole?: UserRole, currentUid?: string): Promise<UserProfile[]> {
    const cached = this.getMembersSync();
    if (!auth.currentUser) {
      return [];
    }

    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));
    try {
      if (isAdminActor) {
        const snapshot = await getDocs(collection(db, 'members'));
        const remoteMembers: UserProfile[] = [];
        snapshot.forEach(docSnap => {
          remoteMembers.push(docSnap.data() as UserProfile);
        });
        saveToStorage(STORAGE_KEYS.MEMBERS, remoteMembers);
        return remoteMembers;
      }

      // Non-admins read non-PII directory cards + merge their own private profile
      const dirSnap = await getDocs(collection(db, 'member_directory'));
      const directoryMembers: UserProfile[] = [];
      dirSnap.forEach(docSnap => {
        const d = docSnap.data();
        directoryMembers.push({
          id: d.id,
          memberId: d.memberId,
          fullName: d.fullName,
          fullNameEn: d.fullNameEn || d.fullName,
          email: '',
          mobile: '',
          address: '',
          addressEn: '',
          role: 'member',
          status: d.status,
          avatarUrl: d.avatarUrl || DEFAULT_AVATAR_URL,
          bloodGroup: d.bloodGroup,
          joinedDate: d.joinedDate || '',
          joinedDateEn: d.joinedDateEn || '',
          designation: d.designation,
          designationEn: d.designationEn,
        });
      });

      if (currentUid) {
        const ownSnap = await getDoc(doc(db, 'members', currentUid));
        if (ownSnap.exists()) {
          const ownData = ownSnap.data() as UserProfile;
          const idx = directoryMembers.findIndex(m => m.id === ownData.id);
          if (idx !== -1) {
            directoryMembers[idx] = ownData;
          } else {
            directoryMembers.unshift(ownData);
          }
        }
      }

      saveToStorage(STORAGE_KEYS.MEMBERS, directoryMembers);
      return directoryMembers;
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
    return members.find(m => m.email && m.email.toLowerCase() === email.toLowerCase());
  }

  async fetchMemberFromCloud(id: string): Promise<UserProfile | null> {
    try {
      const snap = await getDoc(doc(db, 'members', id));
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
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

    const updatedMember: UserProfile = {
      ...members[index],
      status,
      role: status === 'Active' && members[index].role === 'guest' ? 'member' : members[index].role,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'members', id), cleanForFirestore(updatedMember as unknown as Record<string, unknown>));
    batch.set(doc(db, 'member_directory', id), toDirectoryEntry(updatedMember));

    const path = `members/${id}`;
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    members[index] = updatedMember;
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    this.addNotification({
      title: `সদস্য স্ট্যাটাস আপডেট: ${updatedMember.fullName}`,
      titleEn: `Member status updated: ${updatedMember.fullNameEn}`,
      message: `স্ট্যাটাস পরিবর্তন করে "${status}" করা হয়েছে।`,
      messageEn: `Status changed to "${status}".`,
      type: status === 'Active' ? 'success' : 'info',
    });

    return updatedMember;
  }

  async updateMemberProfile(
    updated: Partial<UserProfile> & { id: string },
    actorRole?: UserRole,
    actorId?: string
  ): Promise<UserProfile> {
    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === updated.id);
    let target = index !== -1 ? members[index] : await this.fetchMemberFromCloud(updated.id);

    if (!target) {
      throw new Error('সদস্য প্রোফাইল পাওয়া যায়নি।');
    }

    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));

    if ((updated.role && updated.role !== target.role) || (updated.status && updated.status !== target.status)) {
      if (!isAdminActor) {
        throw new Error('অননুমোদিত: সাধারণ সদস্য নিজের ভূমিকা বা স্ট্যাটাস পরিবর্তন করতে পারেন না।');
      }
    }

    if (actorId && actorId !== target.id && !isAdminActor) {
      throw new Error('অননুমোদিত: আপনি অন্যের প্রোফাইল সম্পাদনা করতে পারেন না।');
    }

    const sanitizedUpdate: Partial<UserProfile> = {
      ...updated,
      fullName: updated.fullName !== undefined ? clampStr(updated.fullName, 100) : target.fullName,
      fullNameEn: updated.fullNameEn !== undefined ? clampStr(updated.fullNameEn, 100) : target.fullNameEn,
      mobile: updated.mobile !== undefined ? clampStr(updated.mobile, 25) : target.mobile,
      address: updated.address !== undefined ? clampStr(updated.address, 250) : target.address,
      addressEn: updated.addressEn !== undefined ? clampStr(updated.addressEn, 250) : target.addressEn,
      occupation: updated.occupation !== undefined ? clampStr(updated.occupation, 100) : target.occupation,
      occupationEn: updated.occupationEn !== undefined ? clampStr(updated.occupationEn, 100) : target.occupationEn,
      avatarUrl: updated.avatarUrl !== undefined ? sanitizeUrlOrFallback(updated.avatarUrl, target.avatarUrl) : target.avatarUrl,
      email: isAdminActor && updated.email ? clampStr(updated.email, 120) : target.email,
    };

    const merged: UserProfile = { ...target, ...sanitizedUpdate };

    const batch = writeBatch(db);
    batch.set(doc(db, 'members', updated.id), cleanForFirestore(merged as unknown as Record<string, unknown>));
    batch.set(doc(db, 'member_directory', updated.id), toDirectoryEntry(merged));

    const path = `members/${updated.id}`;
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    if (index !== -1) {
      members[index] = merged;
    } else {
      members.unshift(merged);
    }
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    return merged;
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
    isVerifiedMasterAdmin?: boolean;
  }): Promise<UserProfile> {
    if (!auth.currentUser) {
      throw new Error('নিবন্ধনের জন্য প্রথমে Firebase Authentication সক্রিয় থাকা প্রয়োজন।');
    }

    const uid = data.id || auth.currentUser.uid;
    const members = this.getMembersSync();
    const nextNumber = members.length + 1;
    const memberId = clampStr(data.proposedMemberId, 30) || `KRC-${String(nextNumber).padStart(3, '0')}`;

    const isMaster = Boolean(data.isVerifiedMasterAdmin);

    const newMember: UserProfile = {
      id: uid,
      memberId,
      fullName: clampStr(data.fullName, 100) || 'সদস্য',
      fullNameEn: clampStr(data.fullNameEn || data.fullName, 100) || 'Member',
      mobile: clampStr(data.mobile, 25) || '01800-000000',
      email: clampStr(data.email, 120) || '',
      address: clampStr(data.address, 250) || 'কাঞ্চনা, সাতকানিয়া, চট্টগ্রাম',
      addressEn: clampStr(data.addressEn || data.address, 250) || 'Kanchana, Satkania, Chittagong',
      dateOfBirth: clampStr(data.dateOfBirth, 30),
      role: isMaster ? 'super_admin' : 'guest',
      status: isMaster ? 'Active' : 'Pending',
      avatarUrl: sanitizeUrlOrFallback(data.avatarUrl, DEFAULT_AVATAR_URL),
      joinedDate: '২০২৬',
      joinedDateEn: '2026',
      designation: isMaster ? 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন' : 'আবেদনকারী',
      designationEn: isMaster ? 'System Developer & Super Admin' : 'Applicant',
      stats: { meetingsAttended: 0, activitiesCount: 0, feePayments: '০/১২' },
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'members', newMember.id), cleanForFirestore(newMember as unknown as Record<string, unknown>));
    batch.set(doc(db, 'member_directory', newMember.id), toDirectoryEntry(newMember));

    const path = `members/${newMember.id}`;
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    const filtered = members.filter(m => m.id !== uid);
    filtered.unshift(newMember);
    saveToStorage(STORAGE_KEYS.MEMBERS, filtered);

    if (!isMaster) {
      this.addNotification({
        title: 'নতুন সদস্য আবেদন জমা হয়েছে',
        titleEn: 'New Member Registration Submitted',
        message: `${newMember.fullName} (${memberId}) সদস্যপদের জন্য আবেদন করেছেন।`,
        messageEn: `${newMember.fullNameEn} applied for membership.`,
        type: 'warning',
        linkScreen: 'admin',
      });
    }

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
  // NOTICES (Secretary / Admin)
  // ==========================================
  getNotices(): Notice[] {
    return loadFromStorage(STORAGE_KEYS.NOTICES, initialNotices);
  }

  async fetchNotices(): Promise<Notice[]> {
    const cached = this.getNotices();
    try {
      const snapshot = await getDocs(collection(db, 'notices'));
      const notices: Notice[] = [];
      snapshot.forEach(docSnap => notices.push(docSnap.data() as Notice));
      saveToStorage(STORAGE_KEYS.NOTICES, notices);
      return notices;
    } catch (e) {
      console.warn('Error fetching notices from Firestore:', e);
    }
    return cached;
  }

  async createNotice(noticeData: Omit<Notice, 'id'>, actorRole?: UserRole): Promise<Notice> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ প্রকাশ করতে পারেন।');
    }

    const newNotice: Notice = {
      id: `n_${Date.now()}`,
      title: clampStr(noticeData.title, 200) || '',
      titleEn: clampStr(noticeData.titleEn || noticeData.title, 200) || '',
      content: clampStr(noticeData.content, 5000) || '',
      contentEn: clampStr(noticeData.contentEn || noticeData.content, 5000) || '',
      category: noticeData.category,
      publishDate: clampStr(noticeData.publishDate, 50) || '২০২৬',
      publishDateEn: clampStr(noticeData.publishDateEn, 50) || '2026',
      author: clampStr(noticeData.author, 100) || 'দপ্তর সম্পাদক',
      authorEn: clampStr(noticeData.authorEn, 100) || 'Secretary',
      isPinned: Boolean(noticeData.isPinned),
      isNew: true,
      attachmentName: clampStr(noticeData.attachmentName, 200),
      attachmentUrl: noticeData.attachmentUrl === '#' ? '#' : sanitizeUrlOrFallback(noticeData.attachmentUrl, undefined as unknown as string) || undefined,
    };

    const path = `notices/${newNotice.id}`;
    try {
      await setDoc(doc(db, 'notices', newNotice.id), cleanForFirestore(newNotice as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    const notices = this.getNotices();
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

  async deleteNotice(id: string, actorRole?: UserRole): Promise<void> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ ডিলিট করতে পারেন।');
    }

    const path = `notices/${id}`;
    try {
      await deleteDoc(doc(db, 'notices', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }

    const notices = this.getNotices().filter(n => n.id !== id);
    saveToStorage(STORAGE_KEYS.NOTICES, notices);
  }

  async togglePinNotice(id: string, actorRole?: UserRole): Promise<void> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন নোটিশ পিন করতে পারেন।');
    }

    const notices = this.getNotices();
    const target = notices.find(n => n.id === id);
    if (!target) return;

    const updatedNotice: Notice = { ...target, isPinned: !target.isPinned };
    const path = `notices/${id}`;
    try {
      await setDoc(doc(db, 'notices', id), cleanForFirestore(updatedNotice as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    saveToStorage(
      STORAGE_KEYS.NOTICES,
      notices.map(n => (n.id === id ? updatedNotice : n))
    );
  }

  // ==========================================
  // EVENTS & ATOMIC RSVP SUBCOLLECTION
  // ==========================================
  getEvents(): ClubEvent[] {
    return loadFromStorage(STORAGE_KEYS.EVENTS, initialEvents);
  }

  async fetchEvents(currentUid?: string): Promise<ClubEvent[]> {
    const cached = this.getEvents();
    try {
      const snapshot = await getDocs(collection(db, 'events'));
      const events: ClubEvent[] = [];
      snapshot.forEach(docSnap => {
        const ev = docSnap.data() as ClubEvent;
        events.push({ ...ev, isUserRegistered: false });
      });

      if (currentUid && events.length > 0) {
        await Promise.all(
          events.map(async (ev) => {
            try {
              const rsvpSnap = await getDoc(doc(db, 'events', ev.id, 'rsvps', currentUid));
              ev.isUserRegistered = rsvpSnap.exists();
            } catch {
              ev.isUserRegistered = false;
            }
          })
        );
      }

      saveToStorage(STORAGE_KEYS.EVENTS, events);
      return events;
    } catch (e) {
      console.warn('Error fetching events from Firestore:', e);
    }
    return cached;
  }

  getEventById(id: string): ClubEvent | undefined {
    return this.getEvents().find(e => e.id === id);
  }

  async toggleEventRSVP(eventId: string, userId?: string, memberName?: string): Promise<ClubEvent> {
    if (!userId || !auth.currentUser || auth.currentUser.uid !== userId) {
      throw new Error('ইভেন্টে অংশগ্রহণ নিশ্চিত করতে অনুগ্রহ করে প্রথমে লগইন করুন।');
    }

    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) {
      throw new Error('ইভেন্ট পাওয়া যায়নি।');
    }

    const rsvpRef = doc(db, 'events', eventId, 'rsvps', userId);
    const eventRef = doc(db, 'events', eventId);

    const existingRsvp = await getDoc(rsvpRef);
    const willRegister = !existingRsvp.exists();
    const nextCount = Math.max(0, (events[index].participantsCount || 0) + (willRegister ? 1 : -1));

    const batch = writeBatch(db);
    if (willRegister) {
      batch.set(rsvpRef, {
        uid: userId,
        eventId,
        memberName: clampStr(memberName || 'সদস্য', 100) || 'সদস্য',
        createdAt: new Date().toISOString().slice(0, 50),
      });
    } else {
      batch.delete(rsvpRef);
    }
    batch.update(eventRef, { participantsCount: nextCount });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `events/${eventId}/rsvps/${userId}`);
    }

    events[index] = {
      ...events[index],
      isUserRegistered: willRegister,
      participantsCount: nextCount,
    };
    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return events[index];
  }

  async createEvent(
    eventData: Omit<ClubEvent, 'id' | 'participantsCount'>,
    actorRole?: UserRole
  ): Promise<ClubEvent> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন ইভেন্ট তৈরি করতে পারেন।');
    }

    const newEvent: ClubEvent = {
      id: `e_${Date.now()}`,
      title: clampStr(eventData.title, 200) || '',
      titleEn: clampStr(eventData.titleEn || eventData.title, 200) || '',
      description: clampStr(eventData.description, 3000) || '',
      descriptionEn: clampStr(eventData.descriptionEn || eventData.description, 3000) || '',
      date: clampStr(eventData.date, 50) || '',
      dateEn: clampStr(eventData.dateEn || eventData.date, 50) || '',
      time: clampStr(eventData.time, 50) || '',
      timeEn: clampStr(eventData.timeEn || eventData.time, 50) || '',
      location: clampStr(eventData.location, 200) || '',
      locationEn: clampStr(eventData.locationEn || eventData.location, 200) || '',
      organizer: clampStr(eventData.organizer, 100) || 'কাঞ্চনা রেনেসাঁ ক্লাব',
      organizerEn: clampStr(eventData.organizerEn, 100) || 'Kanchana Renaissance Club',
      coverImage: sanitizeUrlOrFallback(
        eventData.coverImage,
        'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80'
      ),
      status: eventData.status,
      maxParticipants: eventData.maxParticipants,
      participantsCount: 0,
      agenda: eventData.agenda,
    };

    const path = `events/${newEvent.id}`;
    try {
      await setDoc(doc(db, 'events', newEvent.id), cleanForFirestore(newEvent as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    const events = this.getEvents();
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

  async fetchAlbums(): Promise<Album[]> {
    const cached = this.getAlbums();
    try {
      const snapshot = await getDocs(collection(db, 'albums'));
      const albums: Album[] = [];
      snapshot.forEach(docSnap => albums.push(docSnap.data() as Album));
      saveToStorage(STORAGE_KEYS.ALBUMS, albums);
      return albums;
    } catch (e) {
      console.warn('Error fetching albums from Firestore:', e);
    }
    return cached;
  }

  getAlbumById(id: string): Album | undefined {
    return this.getAlbums().find(a => a.id === id);
  }

  async addPhotoToAlbum(
    albumId: string,
    photo: { url: string; caption: string; captionEn: string },
    actorRole?: UserRole
  ): Promise<void> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ ফটো আপলোড করতে পারেন।');
    }

    const safeUrl = sanitizeUrlOrFallback(photo.url);
    if (!safeUrl) {
      throw new Error('অনুগ্রহ করে একটি বৈধ https:// ছবির লিংক দিন।');
    }

    const albums = this.getAlbums();
    const index = albums.findIndex(a => a.id === albumId);
    if (index === -1) return;

    const updatedAlbum: Album = {
      ...albums[index],
      photos: [
        {
          id: `p_${Date.now()}`,
          url: safeUrl,
          caption: clampStr(photo.caption, 200) || '',
          captionEn: clampStr(photo.captionEn || photo.caption, 200) || '',
          uploadedAt: new Date().toLocaleDateString('bn-BD'),
        },
        ...albums[index].photos,
      ],
      photoCount: albums[index].photoCount + 1,
    };

    try {
      await setDoc(doc(db, 'albums', albumId), cleanForFirestore(updatedAlbum as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `albums/${albumId}`);
    }

    albums[index] = updatedAlbum;
    saveToStorage(STORAGE_KEYS.ALBUMS, albums);
  }

  async createAlbum(
    title: string,
    titleEn: string,
    category: Album['category'],
    year: string,
    coverImage: string,
    actorRole?: UserRole
  ): Promise<Album> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ অ্যালবাম তৈরি করতে পারেন।');
    }

    const newAlbum: Album = {
      id: `alb_${Date.now()}`,
      title: clampStr(title, 200) || '',
      titleEn: clampStr(titleEn || title, 200) || '',
      category,
      year: clampStr(year, 20) || '2026',
      photoCount: 0,
      coverImage: sanitizeUrlOrFallback(
        coverImage,
        'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80'
      ),
      photos: [],
    };

    try {
      await setDoc(doc(db, 'albums', newAlbum.id), cleanForFirestore(newAlbum as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `albums/${newAlbum.id}`);
    }

    const albums = this.getAlbums();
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

  async fetchMeetings(): Promise<Meeting[]> {
    const cached = this.getMeetings();
    try {
      const snapshot = await getDocs(collection(db, 'meetings'));
      const meetings: Meeting[] = [];
      snapshot.forEach(docSnap => meetings.push(docSnap.data() as Meeting));
      saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
      return meetings;
    } catch (e) {
      console.warn('Error fetching meetings from Firestore:', e);
    }
    return cached;
  }

  async createMeeting(meetingData: Omit<Meeting, 'id'>, actorRole?: UserRole): Promise<Meeting> {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সাধারণ সম্পাদক ও অ্যাডমিন সভা আহ্বান করতে পারেন।');
    }

    const newMeeting: Meeting = {
      id: `mt_${Date.now()}`,
      title: clampStr(meetingData.title, 200) || '',
      titleEn: clampStr(meetingData.titleEn || meetingData.title, 200) || '',
      type: meetingData.type,
      date: clampStr(meetingData.date, 50) || '',
      dateEn: clampStr(meetingData.dateEn || meetingData.date, 50) || '',
      time: clampStr(meetingData.time, 50) || '',
      timeEn: clampStr(meetingData.timeEn || meetingData.time, 50) || '',
      location: clampStr(meetingData.location, 200) || '',
      locationEn: clampStr(meetingData.locationEn || meetingData.location, 200) || '',
      status: meetingData.status,
      agenda: meetingData.agenda.slice(0, 30),
      agendaEn: meetingData.agendaEn.slice(0, 30),
      attendeesCount: meetingData.attendeesCount ?? 0,
    };

    try {
      await setDoc(doc(db, 'meetings', newMeeting.id), cleanForFirestore(newMeeting as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `meetings/${newMeeting.id}`);
    }

    const meetings = this.getMeetings();
    meetings.unshift(newMeeting);
    saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
    return newMeeting;
  }

  // ==========================================
  // FINANCE (Treasurer / Admin)
  // ==========================================
  computeFinanceSummary(transactions: FinancialTransaction[]): FinancialSummary {
    let totalIncome = 0;
    let totalExpense = 0;
    const incomeMap = new Map<string, { category: string; categoryEn: string; amount: number; icon: string }>();
    const expenseMap = new Map<string, { category: string; categoryEn: string; amount: number; icon: string }>();

    for (const tx of transactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        const prev = incomeMap.get(tx.category);
        incomeMap.set(tx.category, {
          category: tx.category,
          categoryEn: tx.categoryEn || tx.category,
          amount: (prev?.amount || 0) + tx.amount,
          icon: 'trending-up',
        });
      } else {
        totalExpense += tx.amount;
        const prev = expenseMap.get(tx.category);
        expenseMap.set(tx.category, {
          category: tx.category,
          categoryEn: tx.categoryEn || tx.category,
          amount: (prev?.amount || 0) + tx.amount,
          icon: 'trending-down',
        });
      }
    }

    return {
      period: '২০২৬',
      periodEn: '2026',
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      incomeCategories: Array.from(incomeMap.values()),
      expenseCategories: Array.from(expenseMap.values()),
    };
  }

  getFinanceSummary(actorRole?: UserRole): FinancialSummary {
    const txs = this.getTransactions(actorRole);
    return this.computeFinanceSummary(txs);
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
      const remoteTxs: FinancialTransaction[] = [];
      snapshot.forEach(docSnap => remoteTxs.push(docSnap.data() as FinancialTransaction));
      saveToStorage(STORAGE_KEYS.TRANSACTIONS, remoteTxs);
      return remoteTxs;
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

    if (!Number.isFinite(tx.amount) || tx.amount <= 0 || tx.amount > 100000000) {
      throw new Error('অনুগ্রহ করে বৈধ ধনাত্মক টাকার পরিমাণ লিখুন।');
    }

    const newTx: FinancialTransaction = {
      id: `tx_${Date.now()}`,
      date: clampStr(tx.date, 50) || '২০২৬',
      dateEn: clampStr(tx.dateEn || tx.date, 50) || '2026',
      type: tx.type,
      category: clampStr(tx.category, 100) || '',
      categoryEn: clampStr(tx.categoryEn || tx.category, 100) || '',
      description: clampStr(tx.description, 500) || '',
      descriptionEn: clampStr(tx.descriptionEn || tx.description, 500) || '',
      amount: tx.amount,
      receiptNo: clampStr(tx.receiptNo, 50) || '',
      recordedBy: clampStr(tx.recordedBy, 120) || 'কোষাধ্যক্ষ',
    };

    const path = `transactions/${newTx.id}`;
    try {
      await setDoc(doc(db, 'transactions', newTx.id), cleanForFirestore(newTx as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    const transactions = loadFromStorage<FinancialTransaction[]>(STORAGE_KEYS.TRANSACTIONS, initialTransactions);
    transactions.unshift(newTx);
    saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions);

    return newTx;
  }

  exportTransactionsToCSV(actorRole?: UserRole): string {
    const txs = this.getTransactions(actorRole);
    const headers = 'ID,তারিখ,বিবরণ,ধরন,খাত,পরিমাণ (টাকা),রসিদ নম্বর,লিপিবদ্ধকারী\n';
    const rows = txs
      .map(t =>
        [
          t.id,
          t.date,
          t.description,
          t.type === 'income' ? 'আয়' : 'ব্যয়',
          t.category,
          t.amount,
          t.receiptNo,
          t.recordedBy,
        ]
          .map(escapeCsvCell)
          .join(',')
      )
      .join('\n');
    return headers + rows;
  }

  exportMembersToCSV(members: UserProfile[], actorRole?: UserRole): string {
    if (!actorRole || !['admin', 'super_admin', 'secretary'].includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত কর্মকর্তা সদস্য তালিকা ডাউনলোড করতে পারেন।');
    }
    const headers = 'ID,সদস্য আইডি,নাম,ইংরেজি নাম,মোবাইল,ইমেইল,রোল,স্ট্যাটাস,রক্তের গ্রুপ,ঠিকানা\n';
    const rows = members
      .map(m =>
        [
          m.id,
          m.memberId,
          m.fullName,
          m.fullNameEn,
          m.mobile,
          m.email,
          m.role,
          m.status,
          m.bloodGroup || '',
          m.address,
        ]
          .map(escapeCsvCell)
          .join(',')
      )
      .join('\n');
    return headers + rows;
  }

  // ==========================================
  // EMERGENCY BLOOD HUB (কাঞ্চনা রক্তদান ডিরেক্টরি)
  // ==========================================
  getBloodDonors(): BloodDonor[] {
    return loadFromStorage(STORAGE_KEYS.BLOOD_DONORS, initialBloodDonors);
  }

  async fetchBloodDonors(currentUid?: string, actorRole?: UserRole): Promise<BloodDonor[]> {
    if (!auth.currentUser) {
      return [];
    }
    const cached = this.getBloodDonors();
    try {
      const merged = new Map<string, BloodDonor>();
      const isVerifiedAdmin = Boolean(
        actorRole &&
          ['admin', 'super_admin'].includes(actorRole) &&
          auth.currentUser.emailVerified
      );

      if (isVerifiedAdmin) {
        const allSnap = await getDocs(collection(db, 'blood_donors'));
        allSnap.forEach(docSnap => {
          const d = docSnap.data() as BloodDonor;
          merged.set(d.id, d);
        });
      } else {
        const availableSnap = await getDocs(
          query(collection(db, 'blood_donors'), where('isAvailable', '==', true))
        );
        availableSnap.forEach(docSnap => {
          const d = docSnap.data() as BloodDonor;
          merged.set(d.id, d);
        });

        if (currentUid) {
          const ownSnap = await getDocs(
            query(collection(db, 'blood_donors'), where('ownerUid', '==', currentUid))
          );
          ownSnap.forEach(docSnap => {
            const d = docSnap.data() as BloodDonor;
            merged.set(d.id, d);
          });
        }
      }

      const donors = Array.from(merged.values());
      saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);
      return donors;
    } catch (e) {
      console.warn('Error fetching blood donors from Firestore:', e);
    }
    return cached;
  }

  async registerBloodDonor(donor: Omit<BloodDonor, 'id'>): Promise<BloodDonor> {
    if (!auth.currentUser) {
      throw new Error('রক্তদাতা হিসেবে নিবন্ধন করতে অনুগ্রহ করে লগইন করুন।');
    }

    const newDonor: BloodDonor = {
      id: `bd_${Date.now()}`,
      ownerUid: auth.currentUser.uid,
      name: clampStr(donor.name, 100) || '',
      nameEn: clampStr(donor.nameEn, 100),
      bloodGroup: donor.bloodGroup,
      phone: clampStr(donor.phone, 25) || '',
      location: clampStr(donor.location, 150) || '',
      locationEn: clampStr(donor.locationEn, 150),
      lastDonated: clampStr(donor.lastDonated, 50),
      isAvailable: Boolean(donor.isAvailable),
      memberId: clampStr(donor.memberId, 30),
    };

    const path = `blood_donors/${newDonor.id}`;
    try {
      await setDoc(doc(db, 'blood_donors', newDonor.id), cleanForFirestore(newDonor as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    const donors = this.getBloodDonors();
    donors.unshift(newDonor);
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    return newDonor;
  }

  async toggleDonorAvailability(id: string, actorRole?: UserRole, actorId?: string): Promise<BloodDonor> {
    if (!auth.currentUser) {
      throw new Error('অননুমোদিত: অনুগ্রহ করে লগইন করুন।');
    }

    const donors = this.getBloodDonors();
    const index = donors.findIndex(d => d.id === id);
    if (index === -1) {
      throw new Error('রক্তদাতা পাওয়া যায়নি।');
    }

    const target = donors[index];
    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));
    if (!isAdminActor && target.ownerUid !== actorId) {
      throw new Error('অননুমোদিত: আপনি কেবল নিজের রক্তদাতা স্ট্যাটাস পরিবর্তন করতে পারেন।');
    }

    const updatedDonor: BloodDonor = {
      ...target,
      isAvailable: !target.isAvailable,
      ownerUid: target.ownerUid || auth.currentUser.uid,
    };

    const path = `blood_donors/${id}`;
    try {
      await setDoc(doc(db, 'blood_donors', id), cleanForFirestore(updatedDonor as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    donors[index] = updatedDonor;
    saveToStorage(STORAGE_KEYS.BLOOD_DONORS, donors);

    return updatedDonor;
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

  clearAllLocalCache(): void {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
  }
}

export const dataService = new DataService();
