import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockState = vi.hoisted(() => ({
  currentUser: null as null | { uid: string; email: string; emailVerified: boolean },
  docs: new Map<string, Record<string, unknown>>(),
  batches: [] as Array<{
    sets: Array<{ path: string; data: Record<string, unknown> }>;
    deletes: Array<{ path: string }>;
  }>,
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
  collection: (_db: unknown, name: string) => ({ path: name }),
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  query: (col: { path: string }, ...filters: unknown[]) => ({ path: col.path, filters }),
  where: (field: string, op: string, value: unknown) => ({ field, op, value }),
  getDoc: vi.fn(async (ref: { path: string }) => {
    const data = mockState.docs.get(ref.path);
    return {
      exists: () => Boolean(data),
      data: () => data,
    };
  }),
  getDocs: vi.fn(async (target: { path: string }) => {
    const prefix = `${target.path}/`;
    const matched = Array.from(mockState.docs.entries())
      .filter(([key]) => key.startsWith(prefix))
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
  writeBatch: vi.fn(() => {
    const ops = {
      sets: [] as Array<{ path: string; data: Record<string, unknown> }>,
      deletes: [] as Array<{ path: string }>,
      set(ref: { path: string }, data: Record<string, unknown>) {
        ops.sets.push({ path: ref.path, data });
      },
      delete(ref: { path: string }) {
        ops.deletes.push({ path: ref.path });
      },
      commit: async () => {
        for (const s of ops.sets) {
          mockState.docs.set(s.path, s.data);
        }
        for (const d of ops.deletes) {
          mockState.docs.delete(d.path);
        }
        mockState.batches.push(ops);
      },
    };
    return ops;
  }),
  runTransaction: vi.fn(async (_db: unknown, updateFn: (tx: unknown) => Promise<unknown>) => {
    const pending = new Map<string, Record<string, unknown> | null>();
    const tx = {
      get: async (ref: { path: string }) => {
        const data = mockState.docs.get(ref.path);
        return { exists: () => Boolean(data), data: () => data };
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

import { dataService, STORAGE_KEYS, normalizeMemberId } from '../src/services/dataService';

describe('Authentication, Cross-Device Member ID & Logout Cache Security', () => {
  beforeEach(() => {
    localStorage.clear();
    mockState.currentUser = null;
    mockState.docs.clear();
    mockState.batches = [];
  });

  it('normalizes Member IDs consistently for cross-device lookups', () => {
    expect(normalizeMemberId(' krc-26-1024 ')).toBe('KRC-26-1024');
    expect(normalizeMemberId('KRC_DEV_001')).toBe('KRC_DEV_001');
  });

  it('validates canonical proposed Member ID format before creating an account', () => {
    expect(dataService.validateProposedMemberId(' krc-26-1024 ')).toBe('KRC-26-1024');
    expect(() => dataService.validateProposedMemberId('a')).toThrow();
    expect(() => dataService.validateProposedMemberId('!!')).toThrow();
  });

  it('rejects duplicate proposed Member ID atomically during registerMember when batch hits permission-denied', async () => {
    const { writeBatch } = await import('firebase/firestore');
    mockState.currentUser = {
      uid: 'uid-dup',
      email: 'dup@example.com',
      emailVerified: true,
    };
    vi.mocked(writeBatch).mockImplementationOnce(() => ({
      set: () => undefined,
      delete: () => undefined,
      commit: async () => {
        throw Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
      },
    }) as never);

    await expect(
      dataService.registerMember({
        id: 'uid-dup',
        fullName: 'ডুপ্লিকেট',
        fullNameEn: 'Duplicate',
        mobile: '01811111111',
        email: 'dup@example.com',
        address: 'কাঞ্চনা',
        addressEn: 'Kanchana',
        proposedMemberId: 'KRC-26-1024',
      })
    ).rejects.toThrow('ইতিমধ্যে অন্য সদস্য ব্যবহার করছেন');
  });

  it('retries auto-generated Member ID on atomic batch collision', async () => {
    const { writeBatch } = await import('firebase/firestore');
    mockState.currentUser = {
      uid: 'uid-retry',
      email: 'retry@example.com',
      emailVerified: true,
    };

    const origImpl = vi.mocked(writeBatch).getMockImplementation();
    vi.mocked(writeBatch).mockImplementationOnce(() => ({
      set: () => undefined,
      delete: () => undefined,
      commit: async () => {
        throw Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
      },
    }) as never);

    const created = await dataService.registerMember({
      id: 'uid-retry',
      fullName: 'নতুন সদস্য',
      fullNameEn: 'New Member',
      mobile: '01812345678',
      email: 'retry@example.com',
      address: 'কাঞ্চনা',
      addressEn: 'Kanchana',
    });

    expect(created.memberId).toMatch(/^KRC-\d{2}-\d{6}$/);
    expect(mockState.docs.get(`member_id_index/${created.memberId}`)).toMatchObject({
      uid: 'uid-retry',
      email: 'retry@example.com',
    });
    if (origImpl) vi.mocked(writeBatch).mockImplementation(origImpl);
  });

  it('blocks registerMember when target uid does not match authenticated user', async () => {
    mockState.currentUser = {
      uid: 'uid-real',
      email: 'real@example.com',
      emailVerified: true,
    };

    await expect(
      dataService.registerMember({
        id: 'uid-other',
        fullName: 'Spoof',
        fullNameEn: 'Spoof',
        mobile: '',
        email: 'real@example.com',
        address: '',
        addressEn: '',
      })
    ).rejects.toThrow();
  });

  it('keeps member_id_index consistent when admin updates memberId or deletes a member', async () => {
    mockState.currentUser = {
      uid: 'uid-super',
      email: 'abbasalictg01815@gmail.com',
      emailVerified: true,
    };

    const existing = {
      id: 'uid-m1',
      memberId: 'KRC-26-1001',
      fullName: 'সদস্য ১',
      fullNameEn: 'Member 1',
      mobile: '01811111111',
      email: 'm1@example.com',
      address: 'কাঞ্চনা',
      addressEn: 'Kanchana',
      role: 'member' as const,
      status: 'Active' as const,
      avatarUrl: '',
      joinedDate: '২০২৬',
      joinedDateEn: '2026',
    };
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify([existing]));
    mockState.docs.set('members/uid-m1', { ...existing });
    mockState.docs.set('member_directory/uid-m1', { id: 'uid-m1', memberId: 'KRC-26-1001', fullName: 'সদস্য ১', fullNameEn: 'Member 1', status: 'Active' });
    mockState.docs.set('member_id_index/KRC-26-1001', { memberId: 'KRC-26-1001', email: 'm1@example.com', uid: 'uid-m1', updatedAt: '2026-01-01' });

    // Rotating memberId creates new index doc and removes stale old index doc atomically
    await dataService.updateMemberProfile(
      { id: 'uid-m1', memberId: 'krc-26-2002', email: 'M1-NEW@example.com' },
      'super_admin',
      'uid-super'
    );
    expect(mockState.docs.get('member_id_index/KRC-26-1001')).toBeUndefined();
    expect(mockState.docs.get('member_id_index/KRC-26-2002')).toMatchObject({
      memberId: 'KRC-26-2002',
      email: 'm1-new@example.com',
      uid: 'uid-m1',
    });

    // Regular admin cannot delete another admin
    const adminTarget = { ...existing, id: 'uid-adm-2', memberId: 'KRC-ADM-2', role: 'admin' as const };
    mockState.docs.set('members/uid-adm-2', adminTarget);
    await expect(dataService.deleteMember('uid-adm-2', 'admin', 'uid-adm-1')).rejects.toThrow();

    // Super admin deleting member removes member, directory, and index records atomically
    await dataService.deleteMember('uid-m1', 'super_admin', 'uid-super');
    expect(mockState.docs.get('members/uid-m1')).toBeUndefined();
    expect(mockState.docs.get('member_directory/uid-m1')).toBeUndefined();
    expect(mockState.docs.get('member_id_index/KRC-26-2002')).toBeUndefined();
  });

  it('creates new non-master registrations as Pending guests with clean empty profile defaults', async () => {
    mockState.currentUser = {
      uid: 'uid-google-user',
      email: 'newapplicant@gmail.com',
      emailVerified: true,
    };

    const member = await dataService.registerMember({
      id: 'uid-google-user',
      fullName: 'নতুন আবেদনকারী',
      fullNameEn: 'New Applicant',
      mobile: '',
      email: 'newapplicant@gmail.com',
      address: '',
      addressEn: '',
      isVerifiedMasterAdmin: false,
    });

    expect(member.role).toBe('guest');
    expect(member.status).toBe('Pending');
    expect(member.address).toBe('');
    expect(member.avatarUrl).toBe('');
    expect(member.dateOfBirth).toBeUndefined();
    expect(mockState.docs.get(`member_id_index/${normalizeMemberId(member.memberId)}`)).toMatchObject({
      email: 'newapplicant@gmail.com',
      uid: 'uid-google-user',
    });
  });

  it('grants super_admin & Active status only for verified master admin bootstrap', async () => {
    mockState.currentUser = {
      uid: 'uid-master',
      email: 'abbasalictg01815@gmail.com',
      emailVerified: true,
    };

    const master = await dataService.registerMember({
      id: 'uid-master',
      fullName: 'Engr. Abbas Ali',
      fullNameEn: 'Engr. Abbas Ali',
      mobile: '01815000001',
      email: 'abbasalictg01815@gmail.com',
      address: '',
      addressEn: '',
      proposedMemberId: 'KRC-DEV-001',
      isVerifiedMasterAdmin: true,
    });

    expect(master.role).toBe('super_admin');
    expect(master.status).toBe('Active');
    expect(master.memberId).toBe('KRC-DEV-001');
  });

  it('clears all sensitive localStorage cache entries on logout while preserving onboarding flag', () => {
    localStorage.setItem('krc_onboarded', 'true');
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify([{ id: '1', mobile: '01800000000' }]));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([{ id: 'tx1', amount: 50000 }]));
    localStorage.setItem(STORAGE_KEYS.BLOOD_DONORS, JSON.stringify([{ id: 'bd1', phone: '01700000000' }]));
    localStorage.setItem(STORAGE_KEYS.MEETINGS, JSON.stringify([{ id: 'm1', title: 'Secret' }]));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([{ id: 'n1', title: 'Alert' }]));
    localStorage.setItem('krc_custom_sensitive_cache', 'leak');

    dataService.clearAllLocalCache();

    expect(localStorage.getItem('krc_onboarded')).toBe('true');
    expect(localStorage.getItem(STORAGE_KEYS.MEMBERS)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.BLOOD_DONORS)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.MEETINGS)).toBeNull();
    expect(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)).toBeNull();
    expect(localStorage.getItem('krc_custom_sensitive_cache')).toBeNull();
  });

  it('blocks unauthenticated sync/async access to members, finance, blood donors, meetings, and notifications', async () => {
    mockState.currentUser = null;
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify([{ id: 'm1' }]));
    localStorage.setItem(STORAGE_KEYS.BLOOD_DONORS, JSON.stringify([{ id: 'b1' }]));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([{ id: 'n1' }]));

    expect(dataService.getMembersSync()).toEqual([]);
    expect(dataService.getBloodDonors()).toEqual([]);
    expect(dataService.getNotifications()).toEqual([]);
    expect(dataService.getMeetings('member', 'Active')).toEqual([]);
    expect(() => dataService.getTransactions('member')).toThrow();
    await expect(dataService.fetchTransactions('member')).rejects.toThrow();
  });
});
