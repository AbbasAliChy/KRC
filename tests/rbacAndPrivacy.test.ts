import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { UserProfile, BloodDonor, Meeting, Album } from '../src/types';

const mockState = vi.hoisted(() => ({
  currentUser: null as null | { uid: string; email: string; emailVerified: boolean },
  docs: new Map<string, Record<string, unknown>>(),
  queries: [] as Array<{ path: string; filters: Array<{ field: string; op: string; value: unknown }> }>,
}));

vi.mock('../src/lib/firebase', () => ({
  auth: {
    get currentUser() {
      return mockState.currentUser;
    },
  },
  db: {},
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (err: unknown) => {
    throw err;
  },
  diagnoseFirebaseConnection: vi.fn(async () => ({ connected: true, latencyMs: 10 })),
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, name: string) => ({ path: name, filters: [] }),
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  query: (
    col: { path: string },
    ...filters: Array<{ field: string; op: string; value: unknown }>
  ) => ({ path: col.path, filters }),
  where: (field: string, op: string, value: unknown) => ({ field, op, value }),
  getDoc: vi.fn(async (ref: { path: string }) => {
    const data = mockState.docs.get(ref.path);
    return {
      exists: () => Boolean(data),
      data: () => data,
    };
  }),
  getDocs: vi.fn(async (target: { path: string; filters?: Array<{ field: string; op: string; value: unknown }> }) => {
    mockState.queries.push({ path: target.path, filters: target.filters || [] });
    const prefix = `${target.path}/`;
    const matched = Array.from(mockState.docs.entries())
      .filter(([key, val]) => {
        if (!key.startsWith(prefix)) return false;
        for (const f of target.filters || []) {
          if (f.op === '==' && val[f.field] !== f.value) return false;
          if (f.op === 'in' && Array.isArray(f.value) && !f.value.includes(val[f.field])) return false;
        }
        return true;
      })
      .map(([, val]) => ({ data: () => val }));
    return {
      forEach: (cb: (snap: { data: () => Record<string, unknown> }) => void) => {
        matched.forEach(cb);
      },
    };
  }),
  setDoc: vi.fn(async (ref: { path: string }, data: Record<string, unknown>) => {
    mockState.docs.set(ref.path, data);
  }),
  deleteDoc: vi.fn(async (ref: { path: string }) => {
    mockState.docs.delete(ref.path);
  }),
  writeBatch: vi.fn(() => ({
    set(ref: { path: string }, data: Record<string, unknown>) {
      mockState.docs.set(ref.path, data);
    },
    delete(ref: { path: string }) {
      mockState.docs.delete(ref.path);
    },
    commit: async () => undefined,
  })),
  runTransaction: vi.fn(async (_db: unknown, updateFn: (tx: unknown) => Promise<unknown>) => {
    // Serialize read-modify-write against live mockState to emulate Firestore transaction conflict retries
    const pending = new Map<string, Record<string, unknown> | null>();
    const tx = {
      get: async (ref: { path: string }) => {
        const data = mockState.docs.get(ref.path);
        return { exists: () => Boolean(data), data: () => (data ? { ...data } : undefined) };
      },
      set: (ref: { path: string }, data: Record<string, unknown>) => {
        pending.set(ref.path, data);
      },
      update: (ref: { path: string }, partial: Record<string, unknown>) => {
        const prev = mockState.docs.get(ref.path) || {};
        pending.set(ref.path, { ...prev, ...partial });
      },
      delete: (ref: { path: string }) => {
        pending.set(ref.path, null);
      },
    };
    const result = await updateFn(tx);
    for (const [k, v] of pending.entries()) {
      if (v === null) mockState.docs.delete(k);
      else mockState.docs.set(k, v);
    }
    return result;
  }),
}));

import { dataService, STORAGE_KEYS } from '../src/services/dataService';
import { INITIAL_REGISTER_FORM } from '../src/pages/RegisterPage';

const sampleMember: UserProfile = {
  id: 'uid-member-1',
  memberId: 'KRC-26-1001',
  fullName: 'সদস্য ১',
  fullNameEn: 'Member 1',
  mobile: '01811111111',
  email: 'm1@example.com',
  address: 'কাঞ্চনা, সাতকানিয়া',
  addressEn: 'Kanchana, Satkania',
  role: 'member',
  status: 'Active',
  avatarUrl: '',
  joinedDate: '২০২৬',
  joinedDateEn: '2026',
};

const sampleAdmin: UserProfile = {
  ...sampleMember,
  id: 'uid-admin-2',
  memberId: 'KRC-26-0002',
  fullName: 'অ্যাডমিন ২',
  fullNameEn: 'Admin 2',
  email: 'admin2@example.com',
  role: 'admin',
  status: 'Active',
};

describe('RBAC Admin Separation, Donor Consent Privacy, Meetings/Albums Privacy & Registration Defaults', () => {
  beforeEach(() => {
    localStorage.clear();
    mockState.docs.clear();
    mockState.queries = [];
    mockState.currentUser = {
      uid: 'uid-super',
      email: 'abbasalictg01815@gmail.com',
      emailVerified: true,
    };
  });

  it('prevents regular Admin from appointing or revoking Admins, while allowing Super Admin exclusively', async () => {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify([sampleMember, sampleAdmin]));
    mockState.docs.set(`members/${sampleMember.id}`, { ...sampleMember });
    mockState.docs.set(`members/${sampleAdmin.id}`, { ...sampleAdmin });
    mockState.docs.set(`admins/${sampleAdmin.id}`, {
      uid: sampleAdmin.id,
      email: sampleAdmin.email,
      role: 'admin',
      updatedAt: '2026-01-01',
    });

    await expect(
      dataService.assignMemberRole(sampleMember.id, 'admin', 'admin', 'uid-admin-1')
    ).rejects.toThrow();

    await expect(
      dataService.assignMemberRole(sampleMember.id, 'super_admin', 'super_admin', 'uid-super')
    ).rejects.toThrow();

    await expect(
      dataService.updateMemberStatus(sampleAdmin.id, 'Suspended', 'admin', 'uid-admin-1')
    ).rejects.toThrow();

    await expect(
      dataService.updateMemberProfile({ id: sampleAdmin.id, fullName: 'Tampered' }, 'admin', 'uid-admin-1')
    ).rejects.toThrow();

    // Super Admin CAN appoint and revoke regular Admin cleanly
    const promoted = await dataService.assignMemberRole(
      sampleMember.id,
      'admin',
      'super_admin',
      'uid-super'
    );
    expect(promoted.role).toBe('admin');
    expect(mockState.docs.get(`admins/${sampleMember.id}`)).toMatchObject({
      uid: sampleMember.id,
      role: 'admin',
    });

    const demoted = await dataService.assignMemberRole(
      sampleMember.id,
      'member',
      'super_admin',
      'uid-super'
    );
    expect(demoted.role).toBe('member');
    expect(mockState.docs.get(`admins/${sampleMember.id}`)).toBeUndefined();
  });

  it('requires explicit phoneConsent before registering a Blood Donor and computes directoryListed safely', async () => {
    mockState.currentUser = { uid: 'uid-donor-1', email: 'd1@example.com', emailVerified: true };

    await expect(
      dataService.registerBloodDonor({
        ownerUid: 'uid-donor-1',
        name: 'রহিম',
        bloodGroup: 'O+',
        phone: '01812345678',
        phoneConsent: false,
        location: 'কাঞ্চনা',
        isAvailable: true,
      })
    ).rejects.toThrow();

    const created = await dataService.registerBloodDonor({
      ownerUid: 'uid-donor-1',
      name: 'রহিম',
      bloodGroup: 'O+',
      phone: '01812345678',
      phoneConsent: true,
      location: 'কাঞ্চনা',
      isAvailable: true,
    });
    expect(created.phoneConsent).toBe(true);
    expect(created.directoryListed).toBe(true);

    const unconsented = await dataService.updateDonorConsent(created.id, false, 'member', 'uid-donor-1');
    expect(unconsented.phoneConsent).toBe(false);
    expect(unconsented.directoryListed).toBe(false);
  });

  it('gates blood donor directory fetches by Active membership & donor consent', async () => {
    const consentingDonor: BloodDonor = {
      id: 'bd-1',
      ownerUid: 'uid-other',
      name: 'করিম',
      bloodGroup: 'A+',
      phone: '01711111111',
      phoneConsent: true,
      directoryListed: true,
      location: 'কাঞ্চনা',
      isAvailable: true,
    };
    const hiddenDonor: BloodDonor = {
      id: 'bd-2',
      ownerUid: 'uid-hidden',
      name: 'গোপন দাতা',
      bloodGroup: 'B+',
      phone: '01911111111',
      phoneConsent: false,
      directoryListed: false,
      location: 'কাঞ্চনা',
      isAvailable: true,
    };
    mockState.docs.set('blood_donors/bd-1', { ...consentingDonor });
    mockState.docs.set('blood_donors/bd-2', { ...hiddenDonor });

    // Pending user gets ONLY own entry, never directoryListed donors
    mockState.currentUser = { uid: 'uid-pending', email: 'p@example.com', emailVerified: true };
    const pendingList = await dataService.fetchBloodDonors('uid-pending', 'guest', 'Pending');
    expect(pendingList).toEqual([]);

    // Active member sees consenting donor only
    mockState.currentUser = { uid: 'uid-active', email: 'a@example.com', emailVerified: true };
    const activeList = await dataService.fetchBloodDonors('uid-active', 'member', 'Active');
    expect(activeList.map(d => d.id)).toEqual(['bd-1']);
  });

  it('enforces Meetings and Albums visibility restrictions per role & approval status', async () => {
    const memberMeeting: Meeting = {
      id: 'mt-1',
      title: 'সাধারণ সভা',
      titleEn: 'General Meeting',
      type: 'monthly',
      visibility: 'members',
      date: '২০২৬',
      dateEn: '2026',
      time: '৪টা',
      timeEn: '4 PM',
      location: 'ক্লাব',
      locationEn: 'Club',
      status: 'upcoming',
      agenda: [],
      agendaEn: [],
      attendeesCount: 10,
    };
    const execMeeting: Meeting = {
      ...memberMeeting,
      id: 'mt-2',
      title: 'নির্বাহী সভা',
      titleEn: 'Executive Meeting',
      type: 'executive',
      visibility: 'executive',
    };

    const publicAlbum: Album = {
      id: 'alb-1',
      title: 'উৎসব',
      titleEn: 'Festival',
      category: 'Annual Program',
      visibility: 'public',
      year: '2026',
      photoCount: 1,
      coverImage: 'https://example.com/a.jpg',
      photos: [],
    };
    const membersAlbum: Album = { ...publicAlbum, id: 'alb-2', visibility: 'members' };
    const adminAlbum: Album = { ...publicAlbum, id: 'alb-3', visibility: 'admin' };

    mockState.docs.set('meetings/mt-1', { ...memberMeeting });
    mockState.docs.set('meetings/mt-2', { ...execMeeting });
    mockState.docs.set('albums/alb-1', { ...publicAlbum });
    mockState.docs.set('albums/alb-2', { ...membersAlbum });
    mockState.docs.set('albums/alb-3', { ...adminAlbum });

    // Unauthenticated guest: 0 meetings, ONLY public albums
    mockState.currentUser = null;
    expect(await dataService.fetchMeetings('guest', undefined)).toEqual([]);
    expect((await dataService.fetchAlbums('guest', undefined)).map(a => a.id)).toEqual(['alb-1']);

    // Pending account: 0 meetings, ONLY public albums
    mockState.currentUser = { uid: 'uid-p', email: 'p@example.com', emailVerified: true };
    expect(await dataService.fetchMeetings('guest', 'Pending')).toEqual([]);
    expect((await dataService.fetchAlbums('guest', 'Pending')).map(a => a.id)).toEqual(['alb-1']);

    // Active member: only 'members' meetings, 'public' + 'members' albums
    expect((await dataService.fetchMeetings('member', 'Active')).map(m => m.id)).toEqual(['mt-1']);
    expect((await dataService.fetchAlbums('member', 'Active')).map(a => a.id)).toEqual(['alb-1', 'alb-2']);

    // Secretary/Admin: all meetings & all albums
    expect((await dataService.fetchMeetings('secretary', 'Active')).map(m => m.id)).toEqual(['mt-1', 'mt-2']);
    expect((await dataService.fetchAlbums('secretary', 'Active')).map(a => a.id)).toEqual(['alb-1', 'alb-2', 'alb-3']);
  });

  it('uses live transactional state for concurrent event RSVPs, capacity limits, closed events, and cancellations', async () => {
    const openEvent = {
      id: 'ev-1',
      title: 'বার্ষিক সভা',
      titleEn: 'Annual Event',
      description: 'desc',
      descriptionEn: 'desc',
      date: '2026-06-01',
      dateEn: '2026-06-01',
      time: '10:00',
      timeEn: '10:00',
      location: 'কাঞ্চনা',
      locationEn: 'Kanchana',
      organizer: 'KRC',
      organizerEn: 'KRC',
      coverImage: '',
      status: 'upcoming',
      maxParticipants: 2,
      participantsCount: 0,
    };
    const closedEvent = { ...openEvent, id: 'ev-closed', status: 'completed', participantsCount: 5 };

    mockState.docs.set('events/ev-1', { ...openEvent });
    mockState.docs.set('events/ev-closed', { ...closedEvent });
    // Seed STALE local cache showing wrong count (99) — transaction must ignore it and use live server count (0)
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([{ ...openEvent, participantsCount: 99 }]));

    mockState.currentUser = { uid: 'uid-m1', email: 'm1@example.com', emailVerified: true };
    const r1 = await dataService.toggleEventRSVP('ev-1', 'uid-m1', 'Member 1', 'Active', 'member');
    expect(r1.participantsCount).toBe(1);
    expect(r1.isUserRegistered).toBe(true);

    mockState.currentUser = { uid: 'uid-m2', email: 'm2@example.com', emailVerified: true };
    const r2 = await dataService.toggleEventRSVP('ev-1', 'uid-m2', 'Member 2', 'Active', 'member');
    expect(r2.participantsCount).toBe(2);
    expect(r2.isUserRegistered).toBe(true);

    // Third member hits capacity limit atomically
    mockState.currentUser = { uid: 'uid-m3', email: 'm3@example.com', emailVerified: true };
    await expect(
      dataService.toggleEventRSVP('ev-1', 'uid-m3', 'Member 3', 'Active', 'member')
    ).rejects.toThrow('আসন সংখ্যা পূর্ণ');

    // Closed event rejects new RSVPs
    await expect(
      dataService.toggleEventRSVP('ev-closed', 'uid-m3', 'Member 3', 'Active', 'member')
    ).rejects.toThrow('নিবন্ধন বন্ধ');

    // Member 2 cancels RSVP -> live count drops cleanly back to 1
    mockState.currentUser = { uid: 'uid-m2', email: 'm2@example.com', emailVerified: true };
    const c2 = await dataService.toggleEventRSVP('ev-1', 'uid-m2', 'Member 2', 'Active', 'member');
    expect(c2.participantsCount).toBe(1);
    expect(c2.isUserRegistered).toBe(false);
    expect(mockState.docs.get('events/ev-1/rsvps/uid-m2')).toBeUndefined();
    expect(mockState.docs.get('events/ev-1')?.participantsCount).toBe(1);
  });

  it('atomically cancels another member RSVP as staff and blocks deleting events with active RSVPs', async () => {
    const event = {
      id: 'ev-staff',
      title: 'সমাবেশ',
      titleEn: 'Gathering',
      description: 'desc',
      descriptionEn: 'desc',
      date: '2026-07-01',
      dateEn: '2026-07-01',
      time: '10:00',
      timeEn: '10:00',
      location: 'কাঞ্চনা',
      locationEn: 'Kanchana',
      organizer: 'KRC',
      organizerEn: 'KRC',
      coverImage: '',
      status: 'upcoming',
      maxParticipants: 10,
      participantsCount: 1,
    };
    mockState.docs.set('events/ev-staff', { ...event });
    mockState.docs.set('events/ev-staff/rsvps/uid-m1', {
      uid: 'uid-m1',
      eventId: 'ev-staff',
      memberName: 'Member 1',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify([event]));

    // Regular member cannot use administrative RSVP cancellation or delete event
    mockState.currentUser = { uid: 'uid-m2', email: 'm2@example.com', emailVerified: true };
    await expect(dataService.cancelEventRSVPByAdmin('ev-staff', 'uid-m1', 'member')).rejects.toThrow('অননুমোদিত');
    await expect(dataService.deleteEventSafely('ev-staff', 'member')).rejects.toThrow('অননুমোদিত');

    // Secretary cannot delete event while participantsCount > 0
    mockState.currentUser = { uid: 'uid-sec', email: 'sec@example.com', emailVerified: true };
    await expect(dataService.deleteEventSafely('ev-staff', 'secretary')).rejects.toThrow('সক্রিয় RSVP');

    // Missing RSVP fails cleanly without touching counter
    await expect(dataService.cancelEventRSVPByAdmin('ev-staff', 'uid-missing', 'secretary')).rejects.toThrow('পাওয়া যায়নি');
    expect(mockState.docs.get('events/ev-staff')?.participantsCount).toBe(1);

    // Valid atomic admin cancellation removes RSVP, decrements counter, and binds lastCancelledRsvpUid
    const cancelled = await dataService.cancelEventRSVPByAdmin('ev-staff', 'uid-m1', 'secretary');
    expect(cancelled.participantsCount).toBe(0);
    expect(cancelled.lastCancelledRsvpUid).toBe('uid-m1');
    expect(mockState.docs.get('events/ev-staff/rsvps/uid-m1')).toBeUndefined();
    expect(mockState.docs.get('events/ev-staff')?.lastCancelledRsvpUid).toBe('uid-m1');

    // Now safe event deletion succeeds cleanly
    await dataService.deleteEventSafely('ev-staff', 'admin');
    expect(mockState.docs.get('events/ev-staff')).toBeUndefined();
    expect(dataService.getEvents().find(e => e.id === 'ev-staff')).toBeUndefined();
  });

  it('ships clean Registration Form defaults without wrong address, hardcoded DOB, or stock avatar URL', () => {
    expect(INITIAL_REGISTER_FORM.address).toBe('');
    expect(INITIAL_REGISTER_FORM.addressEn).toBe('');
    expect(INITIAL_REGISTER_FORM.dateOfBirth).toBe('');
    expect(INITIAL_REGISTER_FORM.avatarUrl).toBe('');
    expect(INITIAL_REGISTER_FORM.address).not.toContain('সোনারগাঁও');
    expect(INITIAL_REGISTER_FORM.dateOfBirth).not.toBe('2000-01-01');
  });
});
