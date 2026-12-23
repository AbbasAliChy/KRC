import fs from 'node:fs';
import path from 'node:path';
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { describe, it, beforeAll, afterAll, beforeEach, expect } from 'vitest';

const PROJECT_ID = 'demo-krc-security-tests';
const SUPER_ADMIN_EMAIL = 'abbasalictg01815@gmail.com';

let testEnv: RulesTestEnvironment;

function makeMemberData(uid: string, memberId: string, email: string, overrides: Record<string, unknown> = {}) {
  return {
    id: uid,
    memberId,
    fullName: 'সদস্য',
    fullNameEn: 'Member',
    email,
    mobile: '01811111111',
    role: 'guest',
    status: 'Pending',
    avatarUrl: '',
    address: 'কাঞ্চনা',
    addressEn: 'Kanchana',
    designation: 'আবেদনকারী',
    designationEn: 'Applicant',
    ...overrides,
  };
}

function makeDirectoryData(uid: string, memberId: string, overrides: Record<string, unknown> = {}) {
  return {
    id: uid,
    memberId,
    fullName: 'সদস্য',
    fullNameEn: 'Member',
    status: 'Pending',
    avatarUrl: '',
    designation: 'আবেদনকারী',
    designationEn: 'Applicant',
    ...overrides,
  };
}

function makeIndexData(uid: string, memberId: string, email: string) {
  return {
    memberId,
    email,
    uid,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

async function seedBaseFixtures() {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();

    await setDoc(doc(db, 'admins', 'uid-super'), {
      uid: 'uid-super',
      email: SUPER_ADMIN_EMAIL,
      role: 'super_admin',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    await setDoc(doc(db, 'admins', 'uid-admin'), {
      uid: 'uid-admin',
      email: 'admin@example.com',
      role: 'admin',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    await setDoc(doc(db, 'members', 'uid-super'), makeMemberData('uid-super', 'KRC-DEV-001', SUPER_ADMIN_EMAIL, {
      role: 'super_admin',
      status: 'Active',
      designation: 'সুপার অ্যাডমিন',
      designationEn: 'Super Admin',
    }));
    await setDoc(doc(db, 'member_directory', 'uid-super'), makeDirectoryData('uid-super', 'KRC-DEV-001', {
      status: 'Active',
      designation: 'সুপার অ্যাডমিন',
      designationEn: 'Super Admin',
    }));
    await setDoc(doc(db, 'member_id_index', 'KRC-DEV-001'), makeIndexData('uid-super', 'KRC-DEV-001', SUPER_ADMIN_EMAIL));

    await setDoc(doc(db, 'members', 'uid-admin'), makeMemberData('uid-admin', 'KRC-ADM-001', 'admin@example.com', {
      role: 'admin',
      status: 'Active',
      designation: 'অ্যাডমিন',
      designationEn: 'Admin',
    }));
    await setDoc(doc(db, 'member_directory', 'uid-admin'), makeDirectoryData('uid-admin', 'KRC-ADM-001', {
      status: 'Active',
      designation: 'অ্যাডমিন',
      designationEn: 'Admin',
    }));
    await setDoc(doc(db, 'member_id_index', 'KRC-ADM-001'), makeIndexData('uid-admin', 'KRC-ADM-001', 'admin@example.com'));

    await setDoc(doc(db, 'members', 'uid-active-1'), makeMemberData('uid-active-1', 'KRC-26-1001', 'active1@example.com', {
      role: 'member',
      status: 'Active',
      designation: 'সাধারণ সদস্য',
      designationEn: 'General Member',
    }));
    await setDoc(doc(db, 'member_directory', 'uid-active-1'), makeDirectoryData('uid-active-1', 'KRC-26-1001', {
      status: 'Active',
      designation: 'সাধারণ সদস্য',
      designationEn: 'General Member',
    }));
    await setDoc(doc(db, 'member_id_index', 'KRC-26-1001'), makeIndexData('uid-active-1', 'KRC-26-1001', 'active1@example.com'));

    await setDoc(doc(db, 'members', 'uid-active-2'), makeMemberData('uid-active-2', 'KRC-26-1002', 'active2@example.com', {
      role: 'member',
      status: 'Active',
      designation: 'সাধারণ সদস্য',
      designationEn: 'General Member',
    }));
    await setDoc(doc(db, 'member_directory', 'uid-active-2'), makeDirectoryData('uid-active-2', 'KRC-26-1002', {
      status: 'Active',
      designation: 'সাধারণ সদস্য',
      designationEn: 'General Member',
    }));
    await setDoc(doc(db, 'member_id_index', 'KRC-26-1002'), makeIndexData('uid-active-2', 'KRC-26-1002', 'active2@example.com'));

    await setDoc(doc(db, 'members', 'uid-secretary'), makeMemberData('uid-secretary', 'KRC-SEC-001', 'secretary@example.com', {
      role: 'secretary',
      status: 'Active',
      designation: 'সাধারণ সম্পাদক',
      designationEn: 'Secretary',
    }));
    await setDoc(doc(db, 'member_directory', 'uid-secretary'), makeDirectoryData('uid-secretary', 'KRC-SEC-001', {
      status: 'Active',
      designation: 'সাধারণ সম্পাদক',
      designationEn: 'Secretary',
    }));
    await setDoc(doc(db, 'member_id_index', 'KRC-SEC-001'), makeIndexData('uid-secretary', 'KRC-SEC-001', 'secretary@example.com'));

    await setDoc(doc(db, 'events', 'ev-open'), {
      id: 'ev-open',
      title: 'বার্ষিক সভা',
      description: 'বার্ষিক সাধারণ সভা',
      date: '2026-06-01',
      location: 'কাঞ্চনা',
      status: 'upcoming',
      maxParticipants: 2,
      participantsCount: 0,
    });

    await setDoc(doc(db, 'events', 'ev-with-rsvps'), {
      id: 'ev-with-rsvps',
      title: 'বার্ষিক ক্রীড়া',
      description: 'বার্ষিক ক্রীড়া প্রতিযোগিতা',
      date: '2026-07-01',
      location: 'কাঞ্চনা',
      status: 'upcoming',
      maxParticipants: 10,
      participantsCount: 2,
    });
    await setDoc(doc(db, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'), {
      uid: 'uid-active-1',
      eventId: 'ev-with-rsvps',
      memberName: 'Member 1',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    await setDoc(doc(db, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-2'), {
      uid: 'uid-active-2',
      eventId: 'ev-with-rsvps',
      memberName: 'Member 2',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    await setDoc(doc(db, 'events', 'ev-closed'), {
      id: 'ev-closed',
      title: 'সম্পন্ন অনুষ্ঠান',
      description: 'সম্পন্ন',
      date: '2025-01-01',
      location: 'কাঞ্চনা',
      status: 'completed',
      participantsCount: 1,
    });

    await setDoc(doc(db, 'meetings', 'mt-members'), {
      id: 'mt-members',
      title: 'সাধারণ সভা',
      type: 'monthly',
      visibility: 'members',
      date: '2026-05-01',
      time: '16:00',
      location: 'ক্লাব',
      status: 'upcoming',
    });
    await setDoc(doc(db, 'meetings', 'mt-exec'), {
      id: 'mt-exec',
      title: 'নির্বাহী সভা',
      type: 'executive',
      visibility: 'executive',
      date: '2026-05-02',
      time: '16:00',
      location: 'ক্লাব',
      status: 'upcoming',
    });
    await setDoc(doc(db, 'blood_donors', 'bd-listed'), {
      id: 'bd-listed',
      ownerUid: 'uid-active-1',
      name: 'দাতা ১',
      bloodGroup: 'O+',
      phone: '01810000001',
      phoneConsent: true,
      directoryListed: true,
      location: 'কাঞ্চনা',
      isAvailable: true,
    });
    await setDoc(doc(db, 'blood_donors', 'bd-private'), {
      id: 'bd-private',
      ownerUid: 'uid-active-1',
      name: 'গোপন দাতা',
      bloodGroup: 'A+',
      phone: '01810000002',
      phoneConsent: false,
      directoryListed: false,
      location: 'কাঞ্চনা',
      isAvailable: true,
    });
  });
}

describe('Firestore Emulator Security Rules Verification', () => {
  beforeAll(async () => {
    const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  afterAll(async () => {
    if (testEnv) {
      await testEnv.cleanup();
    }
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await seedBaseFixtures();
  });

  describe('Anonymous access restrictions & enumeration protection', () => {
    it('denies unauthenticated get/list/create on member_id_index even for non-existent keys', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(anonDb, 'member_id_index', 'KRC-26-1001')));
      await assertFails(getDoc(doc(anonDb, 'member_id_index', 'KRC-99-9999')));
      await assertFails(getDocs(collection(anonDb, 'member_id_index')));
      await assertFails(
        setDoc(doc(anonDb, 'member_id_index', 'KRC-99-9999'), makeIndexData('uid-anon', 'KRC-99-9999', 'a@b.com'))
      );
    });

    it('denies unauthenticated access to members, member_directory, meetings, and blood_donors', async () => {
      const anonDb = testEnv.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(anonDb, 'members', 'uid-active-1')));
      await assertFails(getDocs(collection(anonDb, 'member_directory')));
      await assertFails(getDoc(doc(anonDb, 'meetings', 'mt-members')));
      await assertFails(getDoc(doc(anonDb, 'blood_donors', 'bd-listed')));
    });
  });

  describe('Member ID index reservation, duplicates & cross-document consistency', () => {
    it('prevents non-owner probing and arbitrary Member ID reservations', async () => {
      const userDb = testEnv.authenticatedContext('uid-new', { email: 'new@example.com' }).firestore();

      // Cannot probe existing or free Member IDs belonging to others
      await assertFails(getDoc(doc(userDb, 'member_id_index', 'KRC-26-1001')));
      await assertFails(getDoc(doc(userDb, 'member_id_index', 'KRC-26-9999')));

      // Cannot reserve an orphan Member ID without creating matching members/{uid} + member_directory/{uid}
      await assertFails(
        setDoc(doc(userDb, 'member_id_index', 'KRC-26-9999'), makeIndexData('uid-new', 'KRC-26-9999', 'new@example.com'))
      );
    });

    it('allows atomic Pending self-registration when member, directory, and index all match', async () => {
      const userDb = testEnv.authenticatedContext('uid-new', { email: 'new@example.com' }).firestore();
      const batch = writeBatch(userDb);
      batch.set(doc(userDb, 'members', 'uid-new'), makeMemberData('uid-new', 'KRC-26-5000', 'new@example.com'));
      batch.set(doc(userDb, 'member_directory', 'uid-new'), makeDirectoryData('uid-new', 'KRC-26-5000'));
      batch.set(doc(userDb, 'member_id_index', 'KRC-26-5000'), makeIndexData('uid-new', 'KRC-26-5000', 'new@example.com'));
      await assertSucceeds(batch.commit());

      // Owner can read their own index document after creation
      await assertSucceeds(getDoc(doc(userDb, 'member_id_index', 'KRC-26-5000')));
    });

    it('rejects duplicate Member ID claiming, mismatched keys, and mismatched emails', async () => {
      const userDb = testEnv.authenticatedContext('uid-new', { email: 'new@example.com' }).firestore();

      // Duplicate ID already owned by uid-active-1
      const dupBatch = writeBatch(userDb);
      dupBatch.set(doc(userDb, 'members', 'uid-new'), makeMemberData('uid-new', 'KRC-26-1001', 'new@example.com'));
      dupBatch.set(doc(userDb, 'member_directory', 'uid-new'), makeDirectoryData('uid-new', 'KRC-26-1001'));
      dupBatch.set(doc(userDb, 'member_id_index', 'KRC-26-1001'), makeIndexData('uid-new', 'KRC-26-1001', 'new@example.com'));
      await assertFails(dupBatch.commit());

      // Mismatched memberId between members doc and member_directory doc
      const mismatchBatch = writeBatch(userDb);
      mismatchBatch.set(doc(userDb, 'members', 'uid-new'), makeMemberData('uid-new', 'KRC-26-5001', 'new@example.com'));
      mismatchBatch.set(doc(userDb, 'member_directory', 'uid-new'), makeDirectoryData('uid-new', 'KRC-26-5002'));
      mismatchBatch.set(doc(userDb, 'member_id_index', 'KRC-26-5001'), makeIndexData('uid-new', 'KRC-26-5001', 'new@example.com'));
      await assertFails(mismatchBatch.commit());

      // Wrong email claim (does not match auth token email)
      const spoofEmailBatch = writeBatch(userDb);
      spoofEmailBatch.set(doc(userDb, 'members', 'uid-new'), makeMemberData('uid-new', 'KRC-26-5003', 'victim@example.com'));
      spoofEmailBatch.set(doc(userDb, 'member_directory', 'uid-new'), makeDirectoryData('uid-new', 'KRC-26-5003'));
      spoofEmailBatch.set(doc(userDb, 'member_id_index', 'KRC-26-5003'), makeIndexData('uid-new', 'KRC-26-5003', 'victim@example.com'));
      await assertFails(spoofEmailBatch.commit());
    });
  });

  describe('Profile modification, role escalation & admin separation', () => {
    it('prevents regular member from escalating role/status or reading another member PII', async () => {
      const m1Db = testEnv.authenticatedContext('uid-active-1', { email: 'active1@example.com' }).firestore();

      await assertFails(getDoc(doc(m1Db, 'members', 'uid-active-2')));
      await assertSucceeds(getDoc(doc(m1Db, 'member_directory', 'uid-active-2')));

      await assertFails(updateDoc(doc(m1Db, 'members', 'uid-active-1'), { role: 'admin' }));
      await assertFails(updateDoc(doc(m1Db, 'members', 'uid-active-1'), { memberId: 'KRC-26-8888' }));
      await assertSucceeds(updateDoc(doc(m1Db, 'members', 'uid-active-1'), { mobile: '01899999999' }));
    });

    it('separates regular Admin from Super Admin authority', async () => {
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();
      const superDb = testEnv.authenticatedContext('uid-super', { email: SUPER_ADMIN_EMAIL, email_verified: true }).firestore();

      // Regular admin cannot create/edit/delete /admins records or modify another admin/super_admin
      await assertFails(
        setDoc(doc(adminDb, 'admins', 'uid-active-1'), {
          uid: 'uid-active-1',
          email: 'active1@example.com',
          role: 'admin',
          updatedAt: '2026-01-02T00:00:00.000Z',
        })
      );
      await assertFails(deleteDoc(doc(adminDb, 'members', 'uid-super')));
      await assertFails(updateDoc(doc(adminDb, 'members', 'uid-super'), { status: 'Suspended' }));
      await assertFails(updateDoc(doc(adminDb, 'members', 'uid-active-1'), { role: 'admin' }));

      // Super Admin CAN appoint regular Admin and delete non-super-admin member atomically
      await assertSucceeds(
        setDoc(doc(superDb, 'admins', 'uid-active-1'), {
          uid: 'uid-active-1',
          email: 'active1@example.com',
          role: 'admin',
          updatedAt: '2026-01-02T00:00:00.000Z',
        })
      );

      const delBatch = writeBatch(superDb);
      delBatch.delete(doc(superDb, 'members', 'uid-active-2'));
      delBatch.delete(doc(superDb, 'member_directory', 'uid-active-2'));
      delBatch.delete(doc(superDb, 'member_id_index', 'KRC-26-1002'));
      await assertSucceeds(delBatch.commit());
    });
  });

  describe('RSVP consistency, capacity & concurrent transactions', () => {
    it('enforces atomic RSVP create/cancel, capacity limit, and closed event protection', async () => {
      const m1Db = testEnv.authenticatedContext('uid-active-1', { email: 'active1@example.com' }).firestore();
      const m2Db = testEnv.authenticatedContext('uid-active-2', { email: 'active2@example.com' }).firestore();

      // Cannot RSVP without matching event count update
      await assertFails(
        setDoc(doc(m1Db, 'events', 'ev-open', 'rsvps', 'uid-active-1'), {
          uid: 'uid-active-1',
          eventId: 'ev-open',
          memberName: 'Member 1',
          createdAt: '2026-01-01T00:00:00.000Z',
        })
      );

      // Cannot RSVP to completed event
      const closedBatch = writeBatch(m1Db);
      closedBatch.set(doc(m1Db, 'events', 'ev-closed', 'rsvps', 'uid-active-1'), {
        uid: 'uid-active-1',
        eventId: 'ev-closed',
        memberName: 'Member 1',
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      closedBatch.update(doc(m1Db, 'events', 'ev-closed'), { participantsCount: 2 });
      await assertFails(closedBatch.commit());

      // Concurrent transactions from two active members cleanly reach count === 2
      const rsvpTx = async (db: typeof m1Db, uid: string) => {
        const eventRef = doc(db, 'events', 'ev-open');
        const rsvpRef = doc(db, 'events', 'ev-open', 'rsvps', uid);
        await runTransaction(db, async (tx) => {
          const evSnap = await tx.get(eventRef);
          const count = Number(evSnap.data()?.participantsCount || 0);
          tx.set(rsvpRef, { uid, eventId: 'ev-open', memberName: uid, createdAt: '2026-01-01T00:00:00.000Z' });
          tx.update(eventRef, { participantsCount: count + 1 });
        });
      };

      await Promise.all([rsvpTx(m1Db, 'uid-active-1'), rsvpTx(m2Db, 'uid-active-2')]);

      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const evSnap = await getDoc(doc(ctx.firestore(), 'events', 'ev-open'));
        expect(evSnap.data()?.participantsCount).toBe(2);
      });
    });

    it('blocks secretary and admin from deleting RSVPs without atomic counter decrement and binding', async () => {
      const secDb = testEnv.authenticatedContext('uid-secretary', { email: 'secretary@example.com' }).firestore();
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();

      // Secretary deleting an RSVP without decrementing participantsCount must fail
      await assertFails(deleteDoc(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1')));

      // Admin deleting another member's RSVP without decrementing participantsCount must fail
      await assertFails(deleteDoc(doc(adminDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1')));

      // Admin decrementing count without setting matching lastCancelledRsvpUid must fail
      const missingBindBatch = writeBatch(adminDb);
      missingBindBatch.delete(doc(adminDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'));
      missingBindBatch.update(doc(adminDb, 'events', 'ev-with-rsvps'), { participantsCount: 1 });
      await assertFails(missingBindBatch.commit());

      // Admin setting wrong lastCancelledRsvpUid must fail
      const wrongBindBatch = writeBatch(adminDb);
      wrongBindBatch.delete(doc(adminDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'));
      wrongBindBatch.update(doc(adminDb, 'events', 'ev-with-rsvps'), {
        participantsCount: 1,
        lastCancelledRsvpUid: 'uid-active-2',
      });
      await assertFails(wrongBindBatch.commit());

      // Secretary deleting 2 RSVPs while only decrementing by 1 must fail
      const doubleDeleteBatch = writeBatch(secDb);
      doubleDeleteBatch.delete(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'));
      doubleDeleteBatch.delete(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-2'));
      doubleDeleteBatch.update(doc(secDb, 'events', 'ev-with-rsvps'), {
        participantsCount: 1,
        lastCancelledRsvpUid: 'uid-active-1',
      });
      await assertFails(doubleDeleteBatch.commit());

      // Secretary cannot arbitrarily reset participantsCount or delete an event with active RSVPs
      await assertFails(updateDoc(doc(secDb, 'events', 'ev-with-rsvps'), { participantsCount: 0 }));
      await assertFails(deleteDoc(doc(secDb, 'events', 'ev-with-rsvps')));

      // Secretary mixing own RSVP delete with lastCancelledRsvpUid targeting another member must fail
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        const db = ctx.firestore();
        await setDoc(doc(db, 'events', 'ev-with-rsvps', 'rsvps', 'uid-secretary'), {
          uid: 'uid-secretary',
          eventId: 'ev-with-rsvps',
          memberName: 'Secretary',
          createdAt: '2026-01-01T00:00:00.000Z',
        });
        await updateDoc(doc(db, 'events', 'ev-with-rsvps'), { participantsCount: 3 });
      });

      const mixedBatch = writeBatch(secDb);
      mixedBatch.delete(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-secretary'));
      mixedBatch.delete(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'));
      mixedBatch.update(doc(secDb, 'events', 'ev-with-rsvps'), {
        participantsCount: 2,
        lastCancelledRsvpUid: 'uid-active-1',
      });
      await assertFails(mixedBatch.commit());
    });

    it('allows valid atomic administrative RSVP cancellations and event deletion once count reaches 0', async () => {
      const secDb = testEnv.authenticatedContext('uid-secretary', { email: 'secretary@example.com' }).firestore();
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();

      // Secretary atomically cancels uid-active-1 (2 -> 1)
      const secCancelBatch = writeBatch(secDb);
      secCancelBatch.delete(doc(secDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-1'));
      secCancelBatch.update(doc(secDb, 'events', 'ev-with-rsvps'), {
        participantsCount: 1,
        lastCancelledRsvpUid: 'uid-active-1',
      });
      await assertSucceeds(secCancelBatch.commit());

      // Admin atomically cancels uid-active-2 (1 -> 0)
      const adminCancelBatch = writeBatch(adminDb);
      adminCancelBatch.delete(doc(adminDb, 'events', 'ev-with-rsvps', 'rsvps', 'uid-active-2'));
      adminCancelBatch.update(doc(adminDb, 'events', 'ev-with-rsvps'), {
        participantsCount: 0,
        lastCancelledRsvpUid: 'uid-active-2',
      });
      await assertSucceeds(adminCancelBatch.commit());

      // Pure metadata update leaving counter untouched continues to succeed
      await assertSucceeds(updateDoc(doc(secDb, 'events', 'ev-with-rsvps'), { location: 'নতুন মাঠ' }));

      // Event deletion succeeds only after participantsCount == 0
      await assertSucceeds(deleteDoc(doc(secDb, 'events', 'ev-with-rsvps')));
    });
  });

  describe('Cross-document consistency for Member ID, email, and directory updates', () => {
    it('rejects Member ID and email updates on members without synchronized index and directory updates', async () => {
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();
      const superDb = testEnv.authenticatedContext('uid-super', { email: SUPER_ADMIN_EMAIL, email_verified: true }).firestore();

      // Member ID change without updating member_id_index or member_directory
      await assertFails(updateDoc(doc(adminDb, 'members', 'uid-active-1'), { memberId: 'KRC-26-7001' }));

      // Member ID change with new index & directory, but forgetting to delete old index
      const staleOldIndexBatch = writeBatch(adminDb);
      staleOldIndexBatch.update(doc(adminDb, 'members', 'uid-active-1'), { memberId: 'KRC-26-7001' });
      staleOldIndexBatch.update(doc(adminDb, 'member_directory', 'uid-active-1'), { memberId: 'KRC-26-7001' });
      staleOldIndexBatch.set(doc(adminDb, 'member_id_index', 'KRC-26-7001'), makeIndexData('uid-active-1', 'KRC-26-7001', 'active1@example.com'));
      await assertFails(staleOldIndexBatch.commit());

      // Email change without updating member_id_index
      await assertFails(updateDoc(doc(adminDb, 'members', 'uid-active-1'), { email: 'newemail1@example.com' }));

      // Super Admin also cannot bypass cross-document consistency for email change
      await assertFails(updateDoc(doc(superDb, 'members', 'uid-active-1'), { email: 'supernew@example.com' }));
    });

    it('rejects directory Member ID or status changes that do not match the member profile', async () => {
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();
      const superDb = testEnv.authenticatedContext('uid-super', { email: SUPER_ADMIN_EMAIL, email_verified: true }).firestore();

      // Directory memberId mismatch
      await assertFails(updateDoc(doc(adminDb, 'member_directory', 'uid-active-1'), { memberId: 'KRC-26-8888' }));
      await assertFails(updateDoc(doc(superDb, 'member_directory', 'uid-active-1'), { memberId: 'KRC-26-8888' }));

      // Directory status mismatch
      await assertFails(updateDoc(doc(adminDb, 'member_directory', 'uid-active-1'), { status: 'Suspended' }));
      await assertFails(updateDoc(doc(superDb, 'member_directory', 'uid-active-1'), { status: 'Suspended' }));

      // Regular admin cannot edit a super admin directory entry even if matching
      await assertFails(updateDoc(doc(adminDb, 'member_directory', 'uid-super'), { designation: 'হ্যাকড' }));
    });

    it('allows valid atomic Member ID rotation, email update, and status approval across all docs', async () => {
      const adminDb = testEnv.authenticatedContext('uid-admin', { email: 'admin@example.com', email_verified: true }).firestore();

      // 1. Atomic Member ID rotation (members + member_directory + new index + delete old index)
      const rotateBatch = writeBatch(adminDb);
      rotateBatch.update(doc(adminDb, 'members', 'uid-active-1'), { memberId: 'KRC-26-7777' });
      rotateBatch.update(doc(adminDb, 'member_directory', 'uid-active-1'), { memberId: 'KRC-26-7777' });
      rotateBatch.set(doc(adminDb, 'member_id_index', 'KRC-26-7777'), makeIndexData('uid-active-1', 'KRC-26-7777', 'active1@example.com'));
      rotateBatch.delete(doc(adminDb, 'member_id_index', 'KRC-26-1001'));
      await assertSucceeds(rotateBatch.commit());

      // 2. Atomic email update (members + member_id_index)
      const emailBatch = writeBatch(adminDb);
      emailBatch.update(doc(adminDb, 'members', 'uid-active-1'), { email: 'updated1@example.com' });
      emailBatch.update(doc(adminDb, 'member_id_index', 'KRC-26-7777'), { email: 'updated1@example.com' });
      await assertSucceeds(emailBatch.commit());

      // 3. Atomic status update (members + member_directory)
      const statusBatch = writeBatch(adminDb);
      statusBatch.update(doc(adminDb, 'members', 'uid-active-1'), { status: 'Suspended' });
      statusBatch.update(doc(adminDb, 'member_directory', 'uid-active-1'), { status: 'Suspended' });
      await assertSucceeds(statusBatch.commit());
    });
  });

  describe('Blood donor consent and meetings privacy', () => {
    it('blocks non-consenting blood donors and executive meetings for regular active members', async () => {
      const m2Db = testEnv.authenticatedContext('uid-active-2', { email: 'active2@example.com' }).firestore();
      await assertSucceeds(getDoc(doc(m2Db, 'blood_donors', 'bd-listed')));
      await assertFails(getDoc(doc(m2Db, 'blood_donors', 'bd-private')));
      await assertSucceeds(getDoc(doc(m2Db, 'meetings', 'mt-members')));
      await assertFails(getDoc(doc(m2Db, 'meetings', 'mt-exec')));
    });
  });
});
