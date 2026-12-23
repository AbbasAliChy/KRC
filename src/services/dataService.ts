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
  EventRsvp,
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
  runTransaction,
} from 'firebase/firestore';

export const STORAGE_KEYS = {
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

const EXECUTIVE_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'secretary',
  'treasurer',
  'committee_member',
];

const STAFF_ROLES: UserRole[] = ['super_admin', 'admin', 'secretary'];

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

export function normalizeMemberId(rawId: string): string {
  return rawId
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function isCanonicalMemberId(id: string): boolean {
  return /^[A-Z0-9_-]{3,30}$/.test(id);
}

function generateCandidateMemberId(): string {
  const yearShort = String(new Date().getFullYear()).slice(-2);
  let randomNum = 0;
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    randomNum = 100000 + (arr[0] % 900000);
  } else {
    randomNum = 100000 + Math.floor(Math.random() * 900000);
  }
  return `KRC-${yearShort}-${randomNum}`;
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
  const canonicalId = normalizeMemberId(member.memberId || '') || 'KRC-001';
  return cleanForFirestore({
    id: member.id,
    memberId: canonicalId.slice(0, 30),
    fullName: clampStr(member.fullName, 100) || 'Member',
    fullNameEn: clampStr(member.fullNameEn || member.fullName, 100) || 'Member',
    status: member.status,
    avatarUrl: sanitizeUrlOrFallback(member.avatarUrl, ''),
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

function isAlbumVisibleToActor(
  album: Album,
  isStaff: boolean,
  isActiveMember: boolean
): boolean {
  const vis = album.visibility || 'members';
  if (isStaff) return true;
  if (vis === 'public') return true;
  if (vis === 'members') return isActiveMember;
  return false;
}

function isMeetingVisibleToActor(
  meeting: Meeting,
  isExecutive: boolean,
  isActiveMember: boolean
): boolean {
  if (!auth.currentUser) return false;
  const vis = meeting.visibility || (meeting.type === 'executive' ? 'executive' : 'members');
  if (isExecutive) return true;
  if (vis === 'members') return isActiveMember;
  return false;
}

class DataService {
  async getDiagnosticStatus(): Promise<DetailedDiagnosticResult> {
    return await diagnoseFirebaseConnection();
  }

  // ==========================================
  // MEMBER ID UNIQUENESS INDEX
  // ==========================================
  private isPermissionDeniedError(err: unknown): boolean {
    if (!err || typeof err !== 'object') {
      const text = String(err || '').toLowerCase();
      return (
        text.includes('permission-denied') ||
        text.includes('insufficient permissions') ||
        text.includes('already-exists')
      );
    }
    const code = 'code' in err ? String((err as { code?: unknown }).code || '').toLowerCase() : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message || '').toLowerCase() : '';
    return (
      code.includes('permission-denied') ||
      code.includes('already-exists') ||
      message.includes('permission-denied') ||
      message.includes('insufficient permissions') ||
      message.includes('already-exists')
    );
  }

  validateProposedMemberId(proposedId: string): string {
    const normalized = normalizeMemberId(proposedId);
    if (!isCanonicalMemberId(normalized)) {
      throw new Error(
        'সদস্য আইডি ফরম্যাট সঠিক নয়। কমপক্ষে ৩ অক্ষরের ইংরেজি অক্ষর, সংখ্যা, আন্ডারস্কোর বা হাইফেন ব্যবহার করুন।'
      );
    }
    return normalized;
  }

  async ensureMemberIdIndex(member: UserProfile): Promise<void> {
    if (!auth.currentUser || auth.currentUser.uid !== member.id) return;
    if (!member.memberId || !member.email) return;
    const normalized = normalizeMemberId(member.memberId);
    if (!isCanonicalMemberId(normalized)) return;

    const normalizedEmail = member.email.trim().toLowerCase().slice(0, 120);
    try {
      const ref = doc(db, 'member_id_index', normalized);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          memberId: normalized,
          email: normalizedEmail,
          uid: member.id,
          updatedAt: new Date().toISOString().slice(0, 50),
        });
      }
    } catch (e) {
      // Non-owners cannot read existing index docs; avoid failing session load on benign mismatch checks
      if (!this.isPermissionDeniedError(e)) {
        console.warn('Could not sync member_id_index:', e);
      }
    }
  }

  async allocateUniqueMemberId(uid: string, proposedId?: string): Promise<string> {
    if (proposedId && proposedId.trim()) {
      const normalized = this.validateProposedMemberId(proposedId);
      // Only probe index if authenticated; unauthenticated probing is disabled by security rules.
      if (auth.currentUser) {
        try {
          const snap = await getDoc(doc(db, 'member_id_index', normalized));
          if (snap.exists()) {
            const data = snap.data() as { uid?: string };
            if (data.uid && data.uid !== uid) {
              throw new Error('এই সদস্য আইডিটি ইতিমধ্যে অন্য সদস্য ব্যবহার করছেন। অনুগ্রহ করে ভিন্ন আইডি দিন।');
            }
          }
        } catch (err) {
          if (this.isPermissionDeniedError(err)) {
            throw new Error('এই সদস্য আইডিটি ইতিমধ্যে অন্য সদস্য ব্যবহার করছেন। অনুগ্রহ করে ভিন্ন আইডি দিন।');
          }
          throw err;
        }
      }
      return normalized;
    }

    return generateCandidateMemberId();
  }

  // ==========================================
  // MEMBERS MANAGEMENT
  // ==========================================
  async getMembers(
    actorRole?: UserRole,
    currentUid?: string,
    actorStatus?: MemberStatus
  ): Promise<UserProfile[]> {
    if (!auth.currentUser) {
      return [];
    }

    const cached = this.getMembersSync();
    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));
    const isActiveMemberActor = isAdminActor || actorStatus === 'Active';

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

      const resultMembers: UserProfile[] = [];

      if (isActiveMemberActor) {
        // Approved active non-admin members read non-PII directory cards
        const dirSnap = await getDocs(collection(db, 'member_directory'));
        dirSnap.forEach(docSnap => {
          const d = docSnap.data();
          resultMembers.push({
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
            avatarUrl: d.avatarUrl || '',
            bloodGroup: d.bloodGroup,
            joinedDate: d.joinedDate || '',
            joinedDateEn: d.joinedDateEn || '',
            designation: d.designation,
            designationEn: d.designationEn,
          });
        });
      }

      if (currentUid) {
        const ownSnap = await getDoc(doc(db, 'members', currentUid));
        if (ownSnap.exists()) {
          const ownData = ownSnap.data() as UserProfile;
          const idx = resultMembers.findIndex(m => m.id === ownData.id);
          if (idx !== -1) {
            resultMembers[idx] = ownData;
          } else {
            resultMembers.unshift(ownData);
          }
        }
      }

      saveToStorage(STORAGE_KEYS.MEMBERS, resultMembers);
      return resultMembers;
    } catch (error) {
      console.warn('Could not fetch members from Firestore, using cached records:', error);
    }
    return cached;
  }

  getMembersSync(): UserProfile[] {
    if (!auth.currentUser) {
      return [];
    }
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
    if (!auth.currentUser) return null;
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
    const target = index !== -1 ? members[index] : await this.fetchMemberFromCloud(id);
    if (!target) {
      throw new Error('সদস্য পাওয়া যায়নি।');
    }

    if (target.role === 'super_admin') {
      throw new Error('সুরক্ষিত অ্যাকাউন্ট: সুপার অ্যাডমিনের স্ট্যাটাস পরিবর্তন করা যাবে না।');
    }

    if (target.role === 'admin' && actorRole !== 'super_admin') {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: একজন অ্যাডমিন অন্য অ্যাডমিনের ক্ষমতা বা স্ট্যাটাস পরিবর্তন করতে পারেন না।');
    }

    const updatedRole: UserRole =
      status === 'Active' && target.role === 'guest' ? 'member' : target.role;

    const updatedMember: UserProfile = {
      ...target,
      status,
      role: updatedRole,
      designation:
        status === 'Active' && (!target.designation || target.designation === 'আবেদনকারী')
          ? 'সাধারণ সদস্য'
          : target.designation,
      designationEn:
        status === 'Active' && (!target.designationEn || target.designationEn === 'Applicant')
          ? 'General Member'
          : target.designationEn,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'members', id), cleanForFirestore(updatedMember as unknown as Record<string, unknown>));
    batch.set(doc(db, 'member_directory', id), toDirectoryEntry(updatedMember));

    const normId = normalizeMemberId(updatedMember.memberId);
    if (normId && updatedMember.email) {
      updatedMember.memberId = normId;
      updatedMember.email = updatedMember.email.trim().toLowerCase().slice(0, 120);
      batch.set(doc(db, 'member_id_index', normId), {
        memberId: normId,
        email: updatedMember.email,
        uid: updatedMember.id,
        updatedAt: new Date().toISOString().slice(0, 50),
      });
    }

    const path = `members/${id}`;
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    if (index !== -1) {
      members[index] = updatedMember;
    } else {
      members.unshift(updatedMember);
    }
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

  async assignMemberRole(
    id: string,
    newRole: UserRole,
    actorRole?: UserRole,
    actorId?: string
  ): Promise<UserProfile> {
    if (actorRole !== 'super_admin') {
      throw new Error(
        'অননুমোদিত অ্যাক্সেস: কেবলমাত্র সুপার অ্যাডমিন প্রশাসনিক ভূমিকা বা নতুন অ্যাডমিন নিয়োগ ও পরিবর্তন করতে পারেন।'
      );
    }

    if (newRole === 'super_admin') {
      throw new Error('সুপার অ্যাডমিন পদবি অন্য কাউকে প্রদান করা যাবে না।');
    }

    if (actorId && actorId === id) {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: সুপার অ্যাডমিন নিজের ভূমিকা এখানে পরিবর্তন করতে পারবেন না।');
    }

    const members = this.getMembersSync();
    const index = members.findIndex(m => m.id === id);
    const target = index !== -1 ? members[index] : await this.fetchMemberFromCloud(id);
    if (!target) {
      throw new Error('সদস্য পাওয়া যায়নি।');
    }

    if (target.role === 'super_admin') {
      throw new Error('সুরক্ষিত অ্যাকাউন্ট: সুপার অ্যাডমিনের ক্ষমতা পরিবর্তন করা যাবে না।');
    }

    const roleTitles: Record<UserRole, { bn: string; en: string }> = {
      guest: { bn: 'আবেদনকারী', en: 'Applicant' },
      member: { bn: 'সাধারণ সদস্য', en: 'General Member' },
      committee_member: { bn: 'কমিটি সদস্য', en: 'Committee Member' },
      treasurer: { bn: 'অর্থ সম্পাদক', en: 'Treasurer' },
      secretary: { bn: 'সাধারণ সম্পাদক', en: 'Secretary' },
      admin: { bn: 'ক্লাব অ্যাডমিন', en: 'Club Admin' },
      super_admin: { bn: 'সুপার অ্যাডমিন', en: 'Super Admin' },
    };

    const nextStatus: MemberStatus =
      newRole === 'guest' ? 'Pending' : target.status === 'Pending' ? 'Active' : target.status;

    const updatedMember: UserProfile = {
      ...target,
      role: newRole,
      status: nextStatus,
      designation: roleTitles[newRole].bn,
      designationEn: roleTitles[newRole].en,
    };

    const batch = writeBatch(db);
    batch.set(
      doc(db, 'members', id),
      cleanForFirestore(updatedMember as unknown as Record<string, unknown>)
    );
    batch.set(doc(db, 'member_directory', id), toDirectoryEntry(updatedMember));

    if (newRole === 'admin') {
      batch.set(doc(db, 'admins', id), {
        uid: id,
        email: (target.email || '').toLowerCase(),
        role: 'admin',
        updatedAt: new Date().toISOString().slice(0, 50),
      });
    } else if (target.role === 'admin') {
      batch.delete(doc(db, 'admins', id));
    }

    const path = `members/${id}`;
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }

    if (index !== -1) {
      members[index] = updatedMember;
    } else {
      members.unshift(updatedMember);
    }
    saveToStorage(STORAGE_KEYS.MEMBERS, members);

    this.addNotification({
      title: `পদবি/রোল হালনাগাদ: ${updatedMember.fullName}`,
      titleEn: `Role updated: ${updatedMember.fullNameEn}`,
      message: `নতুন ভূমিকা "${roleTitles[newRole].bn}" নির্ধারণ করা হয়েছে।`,
      messageEn: `Role changed to "${roleTitles[newRole].en}".`,
      type: 'info',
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
    const target = index !== -1 ? members[index] : await this.fetchMemberFromCloud(updated.id);

    if (!target) {
      throw new Error('সদস্য প্রোফাইল পাওয়া যায়নি।');
    }

    const isSuperAdminActor = actorRole === 'super_admin';
    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));

    if ((updated.role && updated.role !== target.role) || (updated.status && updated.status !== target.status)) {
      if (!isAdminActor) {
        throw new Error('অননুমোদিত: সাধারণ সদস্য নিজের ভূমিকা বা স্ট্যাটাস পরিবর্তন করতে পারেন না।');
      }
      if (!isSuperAdminActor && (updated.role === 'admin' || updated.role === 'super_admin')) {
        throw new Error('অননুমোদিত: কেবলমাত্র সুপার অ্যাডমিন নতুন অ্যাডমিন নিয়োগ করতে পারেন।');
      }
    }

    if (actorId && actorId !== target.id) {
      if (!isAdminActor) {
        throw new Error('অননুমোদিত: আপনি অন্যের প্রোফাইল সম্পাদনা করতে পারেন না।');
      }
      if (!isSuperAdminActor && ['admin', 'super_admin'].includes(target.role)) {
        throw new Error('অননুমোদিত: একজন অ্যাডমিন অন্য অ্যাডমিন বা সুপার অ্যাডমিনের তথ্য পরিবর্তন করতে পারেন না।');
      }
    }

    const cleanUpdates = cleanForFirestore(updated as unknown as Record<string, unknown>) as Partial<UserProfile>;
    const nextMemberId =
      isAdminActor && cleanUpdates.memberId
        ? this.validateProposedMemberId(cleanUpdates.memberId)
        : normalizeMemberId(target.memberId);
    const nextEmail = (
      isAdminActor && cleanUpdates.email
        ? clampStr(cleanUpdates.email, 120) || target.email
        : target.email
    ).trim().toLowerCase();

    const sanitizedUpdate: Partial<UserProfile> = {
      ...cleanUpdates,
      id: target.id,
      memberId: nextMemberId,
      fullName: cleanUpdates.fullName !== undefined ? clampStr(cleanUpdates.fullName, 100) : target.fullName,
      fullNameEn: cleanUpdates.fullNameEn !== undefined ? clampStr(cleanUpdates.fullNameEn, 100) : target.fullNameEn,
      mobile: cleanUpdates.mobile !== undefined ? clampStr(cleanUpdates.mobile, 25) : target.mobile,
      address: cleanUpdates.address !== undefined ? clampStr(cleanUpdates.address, 250) : target.address,
      addressEn: cleanUpdates.addressEn !== undefined ? clampStr(cleanUpdates.addressEn, 250) : target.addressEn,
      occupation: cleanUpdates.occupation !== undefined ? clampStr(cleanUpdates.occupation, 100) : target.occupation,
      occupationEn: cleanUpdates.occupationEn !== undefined ? clampStr(cleanUpdates.occupationEn, 100) : target.occupationEn,
      avatarUrl:
        cleanUpdates.avatarUrl !== undefined
          ? sanitizeUrlOrFallback(cleanUpdates.avatarUrl, '')
          : target.avatarUrl,
      email: nextEmail,
    };

    const merged: UserProfile = { ...target, ...sanitizedUpdate };
    const oldNormId = normalizeMemberId(target.memberId);
    const indexChanged =
      isAdminActor &&
      (nextMemberId !== oldNormId || nextEmail !== (target.email || '').trim().toLowerCase());

    const batch = writeBatch(db);
    batch.set(doc(db, 'members', updated.id), cleanForFirestore(merged as unknown as Record<string, unknown>));
    batch.set(doc(db, 'member_directory', updated.id), toDirectoryEntry(merged));

    if (indexChanged && isCanonicalMemberId(nextMemberId) && nextEmail) {
      batch.set(doc(db, 'member_id_index', nextMemberId), {
        memberId: nextMemberId,
        email: nextEmail,
        uid: merged.id,
        updatedAt: new Date().toISOString().slice(0, 50),
      });
      if (oldNormId && oldNormId !== nextMemberId) {
        batch.delete(doc(db, 'member_id_index', oldNormId));
      }
    }

    const path = `members/${updated.id}`;
    try {
      await batch.commit();
    } catch (err) {
      if (indexChanged && this.isPermissionDeniedError(err)) {
        throw new Error('এই সদস্য আইডিটি ইতিমধ্যে অন্য সদস্য ব্যবহার করছেন বা পরিবর্তনের অনুমতি নেই।');
      }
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

  async deleteMember(id: string, actorRole?: UserRole, actorId?: string): Promise<void> {
    if (!actorRole || !['admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত অ্যাক্সেস: কেবলমাত্র অ্যাডমিন বা সুপার অ্যাডমিন সদস্য মুছে ফেলতে পারেন।');
    }

    if (actorId && actorId === id) {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: নিজের অ্যাকাউন্ট এখান থেকে মুছে ফেলা যাবে না।');
    }

    const members = this.getMembersSync();
    const target = members.find(m => m.id === id) || (await this.fetchMemberFromCloud(id));
    if (!target) {
      throw new Error('সদস্য পাওয়া যায়নি।');
    }

    if (target.role === 'super_admin') {
      throw new Error('সুরক্ষিত অ্যাকাউন্ট: সুপার অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা যাবে না।');
    }

    if (target.role === 'admin' && actorRole !== 'super_admin') {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: কেবলমাত্র সুপার অ্যাডমিন কোনো অ্যাডমিন অ্যাকাউন্ট মুছে ফেলতে পারেন।');
    }

    const batch = writeBatch(db);
    batch.delete(doc(db, 'members', id));
    batch.delete(doc(db, 'member_directory', id));

    const normId = normalizeMemberId(target.memberId);
    if (isCanonicalMemberId(normId)) {
      batch.delete(doc(db, 'member_id_index', normId));
    }

    if (target.role === 'admin') {
      batch.delete(doc(db, 'admins', id));
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `members/${id}`);
    }

    saveToStorage(
      STORAGE_KEYS.MEMBERS,
      members.filter(m => m.id !== id)
    );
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
    if (uid !== auth.currentUser.uid) {
      throw new Error('নিরাপত্তা নিয়ম লঙ্ঘন: অন্য ব্যবহারকারীর নামে নিবন্ধন করা যাবে না।');
    }

    const members = this.getMembersSync();
    const isMaster = Boolean(data.isVerifiedMasterAdmin);
    const hasProposedId = Boolean(data.proposedMemberId && data.proposedMemberId.trim());
    const normalizedEmail = (clampStr(data.email, 120) || '').toLowerCase();

    if (!normalizedEmail) {
      throw new Error('নিবন্ধনের জন্য বৈধ ইমেইল ঠিকানা আবশ্যক।');
    }

    const maxAttempts = hasProposedId ? 1 : 5;
    let lastError: unknown = null;
    let newMember: UserProfile | null = null;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const candidateId = hasProposedId
        ? this.validateProposedMemberId(data.proposedMemberId!)
        : generateCandidateMemberId();

      const memberRecord: UserProfile = {
        id: uid,
        memberId: candidateId,
        fullName: clampStr(data.fullName, 100) || 'সদস্য',
        fullNameEn: clampStr(data.fullNameEn || data.fullName, 100) || 'Member',
        mobile: clampStr(data.mobile, 25) || '',
        email: normalizedEmail,
        address: clampStr(data.address, 250) || '',
        addressEn: clampStr(data.addressEn || data.address, 250) || '',
        dateOfBirth: clampStr(data.dateOfBirth, 30) || undefined,
        role: isMaster ? 'super_admin' : 'guest',
        status: isMaster ? 'Active' : 'Pending',
        avatarUrl: sanitizeUrlOrFallback(data.avatarUrl, ''),
        joinedDate: '২০২৬',
        joinedDateEn: '2026',
        designation: isMaster ? 'সিস্টেম ডেভেলপার ও সুপার অ্যাডমিন' : 'আবেদনকারী',
        designationEn: isMaster ? 'System Developer & Super Admin' : 'Applicant',
        stats: { meetingsAttended: 0, activitiesCount: 0, feePayments: '০/১২' },
      };

      const batch = writeBatch(db);
      batch.set(
        doc(db, 'members', memberRecord.id),
        cleanForFirestore(memberRecord as unknown as Record<string, unknown>)
      );
      batch.set(doc(db, 'member_directory', memberRecord.id), toDirectoryEntry(memberRecord));
      batch.set(doc(db, 'member_id_index', candidateId), {
        memberId: candidateId,
        email: normalizedEmail,
        uid: memberRecord.id,
        updatedAt: new Date().toISOString().slice(0, 50),
      });

      try {
        await batch.commit();
        newMember = memberRecord;
        break;
      } catch (err) {
        lastError = err;
        if (this.isPermissionDeniedError(err)) {
          if (hasProposedId) {
            throw new Error('এই সদস্য আইডিটি ইতিমধ্যে অন্য সদস্য ব্যবহার করছেন। অনুগ্রহ করে ভিন্ন আইডি দিন।');
          }
          // Auto-generated ID collision: retry with a new random ID
          continue;
        }
        handleFirestoreError(err, OperationType.CREATE, `members/${uid}`);
      }
    }

    if (!newMember) {
      if (this.isPermissionDeniedError(lastError)) {
        throw new Error('একটি স্বতন্ত্র সদস্য আইডি বরাদ্দ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
      handleFirestoreError(lastError, OperationType.CREATE, `members/${uid}`);
    }

    const filtered = members.filter(m => m.id !== uid);
    filtered.unshift(newMember);
    saveToStorage(STORAGE_KEYS.MEMBERS, filtered);

    if (!isMaster) {
      this.addNotification({
        title: 'নতুন সদস্য আবেদন জমা হয়েছে',
        titleEn: 'New Member Registration Submitted',
        message: `${newMember.fullName} (${newMember.memberId}) সদস্যপদের জন্য আবেদন করেছেন।`,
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
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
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
      attachmentUrl:
        noticeData.attachmentUrl === '#'
          ? '#'
          : sanitizeUrlOrFallback(noticeData.attachmentUrl, undefined as unknown as string) || undefined,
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
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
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
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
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
          events.map(async ev => {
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

  async toggleEventRSVP(
    eventId: string,
    userId?: string,
    memberName?: string,
    actorStatus?: MemberStatus,
    actorRole?: UserRole
  ): Promise<ClubEvent> {
    if (!userId || !auth.currentUser || auth.currentUser.uid !== userId) {
      throw new Error('ইভেন্টে অংশগ্রহণ নিশ্চিত করতে অনুগ্রহ করে প্রথমে লগইন করুন।');
    }

    const isAdminActor = Boolean(actorRole && ['admin', 'super_admin'].includes(actorRole));
    if (!isAdminActor && actorStatus && actorStatus !== 'Active') {
      throw new Error('সদস্যপদ অনুমোদিত হলে ইভেন্টে অংশগ্রহণ নিশ্চিত করতে পারবেন।');
    }

    const rsvpRef = doc(db, 'events', eventId, 'rsvps', userId);
    const eventRef = doc(db, 'events', eventId);

    let updatedEventData: ClubEvent;
    try {
      updatedEventData = await runTransaction(db, async (tx) => {
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new Error('ইভেন্ট পাওয়া যায়নি।');
        }

        const liveEvent = eventSnap.data() as ClubEvent;
        const rsvpSnap = await tx.get(rsvpRef);
        const willRegister = !rsvpSnap.exists();
        const liveCount = Math.max(0, Math.floor(Number(liveEvent.participantsCount) || 0));

        if (willRegister) {
          if (liveEvent.status !== 'upcoming' && liveEvent.status !== 'ongoing') {
            throw new Error('এই ইভেন্টে নিবন্ধন বন্ধ রয়েছে।');
          }
          if (
            typeof liveEvent.maxParticipants === 'number' &&
            liveEvent.maxParticipants > 0 &&
            liveCount >= liveEvent.maxParticipants
          ) {
            throw new Error('দুঃখিত, এই ইভেন্টের আসন সংখ্যা পূর্ণ হয়ে গেছে।');
          }

          const nextCount = liveCount + 1;
          tx.set(rsvpRef, {
            uid: userId,
            eventId,
            memberName: clampStr(memberName || 'সদস্য', 100) || 'সদস্য',
            createdAt: new Date().toISOString().slice(0, 50),
          });
          tx.update(eventRef, { participantsCount: nextCount });
          return {
            ...liveEvent,
            id: liveEvent.id || eventId,
            isUserRegistered: true,
            participantsCount: nextCount,
          };
        }

        const nextCount = liveCount > 0 ? liveCount - 1 : 0;
        tx.delete(rsvpRef);
        tx.update(eventRef, { participantsCount: nextCount });
        return {
          ...liveEvent,
          id: liveEvent.id || eventId,
          isUserRegistered: false,
          participantsCount: nextCount,
        };
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('ইভেন্ট') || err.message.includes('আসন সংখ্যা'))
      ) {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, `events/${eventId}/rsvps/${userId}`);
    }

    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index !== -1) {
      events[index] = updatedEventData;
    } else {
      events.unshift(updatedEventData);
    }
    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return updatedEventData;
  }

  async fetchEventRsvps(eventId: string, actorRole?: UserRole): Promise<EventRsvp[]> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন ইভেন্ট RSVP তালিকা দেখতে পারেন।');
    }
    if (!auth.currentUser) {
      throw new Error('প্রথমে লগইন করুন।');
    }
    if (!eventId) {
      throw new Error('অবৈধ ইভেন্ট আইডি।');
    }

    const path = `events/${eventId}/rsvps`;
    try {
      const snapshot = await getDocs(collection(db, 'events', eventId, 'rsvps'));
      const rsvps: EventRsvp[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data() as EventRsvp;
        if (data?.uid) {
          rsvps.push({
            uid: data.uid,
            eventId: data.eventId || eventId,
            memberName: data.memberName || 'সদস্য',
            createdAt: data.createdAt || '',
          });
        }
      });
      rsvps.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      return rsvps;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }

  async cancelEventRSVPByAdmin(
    eventId: string,
    targetUserId: string,
    actorRole?: UserRole
  ): Promise<ClubEvent> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন অন্য সদস্যের ইভেন্ট নিবন্ধন বাতিল করতে পারেন।');
    }
    if (!auth.currentUser) {
      throw new Error('প্রথমে লগইন করুন।');
    }
    if (!eventId || !targetUserId) {
      throw new Error('অবৈধ ইভেন্ট বা সদস্য আইডি।');
    }

    const rsvpRef = doc(db, 'events', eventId, 'rsvps', targetUserId);
    const eventRef = doc(db, 'events', eventId);
    const controlRef = doc(db, 'events', eventId, 'admin_controls', 'rsvp_cancellation');

    let updatedEventData: ClubEvent;
    try {
      updatedEventData = await runTransaction(db, async (tx) => {
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new Error('ইভেন্ট পাওয়া যায়নি।');
        }
        const rsvpSnap = await tx.get(rsvpRef);
        if (!rsvpSnap.exists()) {
          throw new Error('সংশ্লিষ্ট সদস্যের RSVP নিবন্ধন পাওয়া যায়নি।');
        }
        const controlSnap = await tx.get(controlRef);
        const prevSeq = controlSnap.exists()
          ? Math.max(0, Math.floor(Number(controlSnap.data()?.operationSeq) || 0))
          : 0;

        const liveEvent = eventSnap.data() as ClubEvent;
        const liveCount = Math.max(0, Math.floor(Number(liveEvent.participantsCount) || 0));
        const nextCount = liveCount > 0 ? liveCount - 1 : 0;

        // Bind targetUid and monotonic sequence strictly inside the private staff-only control doc.
        // Public events/{eventId} only updates participantsCount (never exposing member UIDs).
        tx.set(controlRef, {
          eventId,
          targetUid: targetUserId,
          operationSeq: prevSeq + 1,
          updatedAt: new Date().toISOString().slice(0, 50),
        });
        tx.delete(rsvpRef);
        tx.update(eventRef, {
          participantsCount: nextCount,
        });

        return {
          ...liveEvent,
          id: liveEvent.id || eventId,
          participantsCount: nextCount,
        };
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('ইভেন্ট') || err.message.includes('RSVP'))
      ) {
        throw err;
      }
      handleFirestoreError(err, OperationType.DELETE, `events/${eventId}/rsvps/${targetUserId}`);
    }

    const events = this.getEvents();
    const index = events.findIndex(e => e.id === eventId);
    if (index !== -1) {
      events[index] = {
        ...updatedEventData,
        isUserRegistered:
          auth.currentUser?.uid === targetUserId ? false : events[index].isUserRegistered,
      };
    } else {
      events.unshift(updatedEventData);
    }
    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return updatedEventData;
  }

  async deleteEventSafely(
    eventId: string,
    actorRole?: UserRole,
    options?: { cancelAllRsvps?: boolean }
  ): Promise<{ cancelledRsvps: number }> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সম্পাদক ও অ্যাডমিন ইভেন্ট মুছতে পারেন।');
    }
    if (!auth.currentUser) {
      throw new Error('প্রথমে লগইন করুন।');
    }
    if (!eventId) {
      throw new Error('অবৈধ ইভেন্ট আইডি।');
    }

    const eventRef = doc(db, 'events', eventId);
    const controlRef = doc(db, 'events', eventId, 'admin_controls', 'rsvp_cancellation');
    let cancelledRsvps = 0;

    try {
      const initialRsvps = await this.fetchEventRsvps(eventId, actorRole);

      if (initialRsvps.length > 0) {
        if (!options?.cancelAllRsvps) {
          throw new Error(
            `ইভেন্টে ${initialRsvps.length}টি সক্রিয়/অরফান RSVP রেকর্ড রয়েছে। অরফান ডেটা এড়াতে আগে সকল RSVP বাতিল করুন।`
          );
        }

        // Cancel each remaining RSVP using its own strict monotonic atomic transaction.
        for (const rsvp of initialRsvps) {
          try {
            await this.cancelEventRSVPByAdmin(eventId, rsvp.uid, actorRole);
            cancelledRsvps += 1;
          } catch (cancelErr) {
            // If the member concurrently cancelled their own RSVP just before our tx, continue cleanly.
            if (
              cancelErr instanceof Error &&
              cancelErr.message.includes('RSVP নিবন্ধন পাওয়া যায়নি')
            ) {
              continue;
            }
            throw cancelErr;
          }
        }
      }

      // Re-verify subcollection is completely empty before deleting parent event doc
      const remainingRsvps = await this.fetchEventRsvps(eventId, actorRole);
      if (remainingRsvps.length > 0) {
        throw new Error(
          `ইভেন্টে এখনো ${remainingRsvps.length}টি RSVP অবশিষ্ট রয়েছে (সম্ভবত নতুন নিবন্ধন যুক্ত হয়েছে)। অনুগ্রহ করে পুনরায় চেষ্টা করুন।`
        );
      }

      await runTransaction(db, async (tx) => {
        const eventSnap = await tx.get(eventRef);
        if (!eventSnap.exists()) {
          throw new Error('ইভেন্ট পাওয়া যায়নি।');
        }
        const liveEvent = eventSnap.data() as ClubEvent;
        const liveCount = Math.max(0, Math.floor(Number(liveEvent.participantsCount) || 0));
        if (liveCount > 0) {
          throw new Error(
            'ইভেন্টে সক্রিয় RSVP কাউন্টার এখনো শূন্য নয়। ডেটা অসঙ্গতি এড়াতে আগে সকল RSVP বাতিল করুন।'
          );
        }
        const controlSnap = await tx.get(controlRef);
        if (controlSnap.exists()) {
          tx.delete(controlRef);
        }
        tx.delete(eventRef);
      });
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message.includes('ইভেন্ট') || err.message.includes('RSVP') || err.message.includes('অননুমোদিত'))
      ) {
        throw err;
      }
      handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
    }

    const events = this.getEvents().filter(e => e.id !== eventId);
    saveToStorage(STORAGE_KEYS.EVENTS, events);
    return { cancelledRsvps };
  }

  async createEvent(
    eventData: Omit<ClubEvent, 'id' | 'participantsCount'>,
    actorRole?: UserRole
  ): Promise<ClubEvent> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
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
  // SPORTS & ALBUMS (WITH VISIBILITY ACCESS CONTROL)
  // ==========================================
  getSports(): SportsCompetition[] {
    return loadFromStorage(STORAGE_KEYS.SPORTS, initialSports);
  }

  getAlbums(actorRole?: UserRole, actorStatus?: MemberStatus): Album[] {
    const isStaff = Boolean(auth.currentUser && actorRole && STAFF_ROLES.includes(actorRole));
    const isActiveMember = Boolean(auth.currentUser && (isStaff || actorStatus === 'Active'));
    const all = loadFromStorage(STORAGE_KEYS.ALBUMS, initialAlbums);
    return all.filter(alb => isAlbumVisibleToActor(alb, isStaff, isActiveMember));
  }

  async fetchAlbums(actorRole?: UserRole, actorStatus?: MemberStatus): Promise<Album[]> {
    const isStaff = Boolean(auth.currentUser && actorRole && STAFF_ROLES.includes(actorRole));
    const isActiveMember = Boolean(auth.currentUser && (isStaff || actorStatus === 'Active'));
    const cached = this.getAlbums(actorRole, actorStatus);

    try {
      let snapshot;
      if (isStaff) {
        snapshot = await getDocs(collection(db, 'albums'));
      } else if (isActiveMember) {
        snapshot = await getDocs(
          query(collection(db, 'albums'), where('visibility', 'in', ['public', 'members']))
        );
      } else {
        snapshot = await getDocs(
          query(collection(db, 'albums'), where('visibility', '==', 'public'))
        );
      }

      const albums: Album[] = [];
      snapshot.forEach(docSnap => {
        const alb = docSnap.data() as Album;
        albums.push({
          ...alb,
          visibility: alb.visibility || 'members',
        });
      });
      saveToStorage(STORAGE_KEYS.ALBUMS, albums);
      return albums;
    } catch (e) {
      console.warn('Error fetching albums from Firestore:', e);
    }
    return cached;
  }

  getAlbumById(id: string, actorRole?: UserRole, actorStatus?: MemberStatus): Album | undefined {
    return this.getAlbums(actorRole, actorStatus).find(a => a.id === id);
  }

  async addPhotoToAlbum(
    albumId: string,
    photo: { url: string; caption: string; captionEn: string },
    actorRole?: UserRole
  ): Promise<void> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ ফটো আপলোড করতে পারেন।');
    }

    const safeUrl = sanitizeUrlOrFallback(photo.url);
    if (!safeUrl) {
      throw new Error('অনুগ্রহ করে একটি বৈধ https:// ছবির লিংক দিন।');
    }

    const albums = loadFromStorage(STORAGE_KEYS.ALBUMS, initialAlbums);
    const index = albums.findIndex(a => a.id === albumId);
    if (index === -1) return;

    const updatedAlbum: Album = {
      ...albums[index],
      visibility: albums[index].visibility || 'members',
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
    actorRole?: UserRole,
    visibility: Album['visibility'] = 'members'
  ): Promise<Album> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র অনুমোদিত স্টাফ অ্যালবাম তৈরি করতে পারেন।');
    }

    const newAlbum: Album = {
      id: `alb_${Date.now()}`,
      title: clampStr(title, 200) || '',
      titleEn: clampStr(titleEn || title, 200) || '',
      category,
      year: clampStr(year, 20) || '2026',
      photoCount: 0,
      visibility,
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

    const albums = loadFromStorage(STORAGE_KEYS.ALBUMS, initialAlbums);
    albums.unshift(newAlbum);
    saveToStorage(STORAGE_KEYS.ALBUMS, albums);
    return newAlbum;
  }

  // ==========================================
  // MEETINGS (MEMBERS & EXECUTIVE ACCESS CONTROL)
  // ==========================================
  getMeetings(actorRole?: UserRole, actorStatus?: MemberStatus): Meeting[] {
    if (!auth.currentUser) return [];
    const isExecutive = Boolean(actorRole && EXECUTIVE_ROLES.includes(actorRole));
    const isActiveMember = isExecutive || actorStatus === 'Active';
    if (!isActiveMember) return [];

    const all = loadFromStorage(STORAGE_KEYS.MEETINGS, initialMeetings);
    return all.filter(m => isMeetingVisibleToActor(m, isExecutive, isActiveMember));
  }

  async fetchMeetings(actorRole?: UserRole, actorStatus?: MemberStatus): Promise<Meeting[]> {
    if (!auth.currentUser) {
      return [];
    }

    const isExecutive = Boolean(actorRole && EXECUTIVE_ROLES.includes(actorRole));
    const isActiveMember = isExecutive || actorStatus === 'Active';

    if (!isActiveMember) {
      return [];
    }

    const cached = this.getMeetings(actorRole, actorStatus);
    try {
      const snapshot = isExecutive
        ? await getDocs(collection(db, 'meetings'))
        : await getDocs(query(collection(db, 'meetings'), where('visibility', '==', 'members')));

      const meetings: Meeting[] = [];
      snapshot.forEach(docSnap => {
        const mt = docSnap.data() as Meeting;
        meetings.push({
          ...mt,
          visibility: mt.visibility || (mt.type === 'executive' ? 'executive' : 'members'),
        });
      });
      saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
      return meetings;
    } catch (e) {
      console.warn('Error fetching meetings from Firestore:', e);
    }
    return cached;
  }

  async createMeeting(meetingData: Omit<Meeting, 'id'>, actorRole?: UserRole): Promise<Meeting> {
    if (!actorRole || !STAFF_ROLES.includes(actorRole)) {
      throw new Error('অননুমোদিত: কেবলমাত্র সাধারণ সম্পাদক ও অ্যাডমিন সভা আহ্বান করতে পারেন।');
    }

    const visibility: Meeting['visibility'] =
      meetingData.visibility || (meetingData.type === 'executive' ? 'executive' : 'members');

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
      visibility,
      agenda: meetingData.agenda.slice(0, 30),
      agendaEn: meetingData.agendaEn.slice(0, 30),
      attendeesCount: meetingData.attendeesCount ?? 0,
    };

    try {
      await setDoc(doc(db, 'meetings', newMeeting.id), cleanForFirestore(newMeeting as unknown as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `meetings/${newMeeting.id}`);
    }

    const meetings = loadFromStorage(STORAGE_KEYS.MEETINGS, initialMeetings);
    meetings.unshift(newMeeting);
    saveToStorage(STORAGE_KEYS.MEETINGS, meetings);
    return newMeeting;
  }

  // ==========================================
  // FINANCE (Treasurer / Admin ONLY)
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
    if (!auth.currentUser || !actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
      throw new Error('অননুমোদিত: আর্থিক লেনদেন তালিকা কেবলমাত্র কোষাধ্যক্ষ ও অ্যাডমিনের জন্য উন্মুক্ত।');
    }
    return loadFromStorage(STORAGE_KEYS.TRANSACTIONS, initialTransactions);
  }

  async fetchTransactions(actorRole?: UserRole): Promise<FinancialTransaction[]> {
    if (!auth.currentUser || !actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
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
    if (!auth.currentUser || !actorRole || !['treasurer', 'admin', 'super_admin'].includes(actorRole)) {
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
    if (!auth.currentUser || !actorRole || !STAFF_ROLES.includes(actorRole)) {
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
  // EMERGENCY BLOOD HUB (CONSENT & ACCESS CONTROL)
  // ==========================================
  getBloodDonors(): BloodDonor[] {
    if (!auth.currentUser) {
      return [];
    }
    return loadFromStorage(STORAGE_KEYS.BLOOD_DONORS, initialBloodDonors);
  }

  async fetchBloodDonors(
    currentUid?: string,
    actorRole?: UserRole,
    actorStatus?: MemberStatus
  ): Promise<BloodDonor[]> {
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
      const isActiveMemberActor = isVerifiedAdmin || actorStatus === 'Active';

      if (isVerifiedAdmin) {
        const allSnap = await getDocs(collection(db, 'blood_donors'));
        allSnap.forEach(docSnap => {
          const d = docSnap.data() as BloodDonor;
          merged.set(d.id, d);
        });
      } else if (isActiveMemberActor) {
        // Active members only see donors who gave explicit phoneConsent and are available
        const listedSnap = await getDocs(
          query(collection(db, 'blood_donors'), where('directoryListed', '==', true))
        );
        listedSnap.forEach(docSnap => {
          const d = docSnap.data() as BloodDonor;
          if (d.phoneConsent && d.isAvailable) {
            merged.set(d.id, d);
          }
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
      } else if (currentUid) {
        // Pending / unapproved accounts can only see their own donor entry, never other members' phones
        const ownSnap = await getDocs(
          query(collection(db, 'blood_donors'), where('ownerUid', '==', currentUid))
        );
        ownSnap.forEach(docSnap => {
          const d = docSnap.data() as BloodDonor;
          merged.set(d.id, d);
        });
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

    if (donor.phoneConsent !== true) {
      throw new Error('রক্তদাতা ডিরেক্টরিতে মোবাইল নম্বর যুক্ত করতে আগে আপনার সম্মতি (Consent) প্রদান করুন।');
    }

    const isAvailable = Boolean(donor.isAvailable);
    const phoneConsent = Boolean(donor.phoneConsent);

    const newDonor: BloodDonor = {
      id: `bd_${Date.now()}`,
      ownerUid: auth.currentUser.uid,
      name: clampStr(donor.name, 100) || '',
      nameEn: clampStr(donor.nameEn, 100),
      bloodGroup: donor.bloodGroup,
      phone: clampStr(donor.phone, 25) || '',
      phoneConsent,
      directoryListed: isAvailable && phoneConsent,
      location: clampStr(donor.location, 150) || '',
      locationEn: clampStr(donor.locationEn, 150),
      lastDonated: clampStr(donor.lastDonated, 50),
      isAvailable,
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

    const nextAvailable = !target.isAvailable;
    const phoneConsent = Boolean(target.phoneConsent);
    const updatedDonor: BloodDonor = {
      ...target,
      isAvailable: nextAvailable,
      phoneConsent,
      directoryListed: nextAvailable && phoneConsent,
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

  async updateDonorConsent(
    id: string,
    phoneConsent: boolean,
    actorRole?: UserRole,
    actorId?: string
  ): Promise<BloodDonor> {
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
      throw new Error('অননুমোদিত: আপনি কেবল নিজের সম্মতি সেটিংস পরিবর্তন করতে পারেন।');
    }

    const updatedDonor: BloodDonor = {
      ...target,
      phoneConsent,
      directoryListed: Boolean(target.isAvailable) && phoneConsent,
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
    if (!auth.currentUser) {
      return [];
    }
    return loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, initialNotifications);
  }

  addNotification(item: Omit<NotificationItem, 'id' | 'timestamp' | 'timestampEn' | 'isRead'>): void {
    const notifs = loadFromStorage<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, initialNotifications);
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
    if (!auth.currentUser) return;
    const notifs = this.getNotifications().map(n => ({ ...n, isRead: true }));
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
  }

  clearAllLocalCache(): void {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    // Remove any remaining cached krc_* keys except non-sensitive onboarding completion flag
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('krc_') && key !== 'krc_onboarded') {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch {
      // Ignore storage iteration fallback
    }
  }
}

export const dataService = new DataService();
