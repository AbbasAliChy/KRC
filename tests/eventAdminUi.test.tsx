import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { ClubEvent, EventRsvp, UserProfile, UserRole } from '../src/types';

const mockCtx = vi.hoisted(() => ({
  role: 'admin' as UserRole,
  language: 'en' as 'bn' | 'en',
  rsvpsByEvent: new Map<string, EventRsvp[]>(),
  fetchEventRsvps: vi.fn(),
  cancelEventRSVPByAdmin: vi.fn(),
  deleteEventSafely: vi.fn(),
}));

vi.mock('../src/context/LanguageContext', () => ({
  useLanguage: () => ({ language: mockCtx.language, setLanguage: vi.fn(), t: (k: string) => k }),
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    currentRole: mockCtx.role,
    hasPermission: (roles: UserRole[]) => roles.includes(mockCtx.role),
  }),
}));

vi.mock('../src/services/dataService', () => ({
  dataService: {
    fetchEventRsvps: (...args: unknown[]) => mockCtx.fetchEventRsvps(...args),
    cancelEventRSVPByAdmin: (...args: unknown[]) => mockCtx.cancelEventRSVPByAdmin(...args),
    deleteEventSafely: (...args: unknown[]) => mockCtx.deleteEventSafely(...args),
  },
}));

vi.mock('../src/lib/firebase', () => ({
  getFriendlyErrorMessage: (err: unknown, fallback: string) =>
    err instanceof Error ? err.message : fallback,
}));

import { EventAdminPanel } from '../src/components/events/EventAdminPanel';

const sampleEvents: ClubEvent[] = [
  {
    id: 'ev-1',
    title: 'বার্ষিক সমাবেশ',
    titleEn: 'Annual Gathering',
    description: 'desc',
    descriptionEn: 'desc',
    date: '২০২৬-০৭-০১',
    dateEn: '2026-07-01',
    time: '১০:০০',
    timeEn: '10:00',
    location: 'কাঞ্চনা',
    locationEn: 'Kanchana',
    organizer: 'KRC',
    organizerEn: 'KRC',
    coverImage: '',
    status: 'upcoming',
    maxParticipants: 50,
    participantsCount: 2,
  },
  {
    id: 'ev-empty',
    title: 'খালি ইভেন্ট',
    titleEn: 'Empty Event',
    description: 'desc',
    descriptionEn: 'desc',
    date: '২০২৬-০৮-০১',
    dateEn: '2026-08-01',
    time: '১০:০০',
    timeEn: '10:00',
    location: 'কাঞ্চনা',
    locationEn: 'Kanchana',
    organizer: 'KRC',
    organizerEn: 'KRC',
    coverImage: '',
    status: 'upcoming',
    participantsCount: 0,
  },
];

const sampleMembers: UserProfile[] = [
  {
    id: 'uid-m1',
    memberId: 'KRC-26-1001',
    fullName: 'সদস্য এক',
    fullNameEn: 'Member One',
    email: 'm1@example.com',
    mobile: '01810000001',
    role: 'member',
    status: 'Active',
    avatarUrl: '',
    address: 'Kanchana',
    addressEn: 'Kanchana',
    joinedDate: '2026',
    joinedDateEn: '2026',
  },
  {
    id: 'uid-m2',
    memberId: 'KRC-26-1002',
    fullName: 'সদস্য দুই',
    fullNameEn: 'Member Two',
    email: 'm2@example.com',
    mobile: '01810000002',
    role: 'member',
    status: 'Active',
    avatarUrl: '',
    address: 'Kanchana',
    addressEn: 'Kanchana',
    joinedDate: '2026',
    joinedDateEn: '2026',
  },
];

async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('EventAdminPanel UI Integration', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    mockCtx.role = 'admin';
    mockCtx.language = 'en';
    mockCtx.rsvpsByEvent = new Map([
      [
        'ev-1',
        [
          { uid: 'uid-m1', eventId: 'ev-1', memberName: 'Member One', createdAt: '2026-01-01T00:00:00Z' },
          { uid: 'uid-m2', eventId: 'ev-1', memberName: 'Member Two', createdAt: '2026-01-02T00:00:00Z' },
        ],
      ],
      ['ev-empty', []],
    ]);

    mockCtx.fetchEventRsvps.mockImplementation(async (eventId: string) => {
      return [...(mockCtx.rsvpsByEvent.get(eventId) || [])];
    });
    mockCtx.cancelEventRSVPByAdmin.mockReset();
    mockCtx.deleteEventSafely.mockReset();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it('hides the Event & RSVP management panel from regular members and guests', async () => {
    mockCtx.role = 'member';
    await act(async () => {
      root.render(<EventAdminPanel events={sampleEvents} members={sampleMembers} />);
    });
    expect(container.querySelector('[data-testid="event-admin-panel"]')).toBeNull();
    expect(mockCtx.fetchEventRsvps).not.toHaveBeenCalled();
  });

  it('selects an attendee, confirms cancellation, shows loading/success feedback, and invokes cancel handler', async () => {
    const onCancelRsvp = vi.fn(async (eventId: string, uid: string) => {
      const remaining = (mockCtx.rsvpsByEvent.get(eventId) || []).filter(r => r.uid !== uid);
      mockCtx.rsvpsByEvent.set(eventId, remaining);
    });

    await act(async () => {
      root.render(
        <EventAdminPanel
          events={sampleEvents}
          members={sampleMembers}
          onCancelRsvp={onCancelRsvp}
        />
      );
    });
    await flushPromises();

    const select = container.querySelector('[data-testid="rsvp-member-select"]') as HTMLSelectElement;
    expect(select).not.toBeNull();
    expect(select.options.length).toBe(2);

    // Choose Member Two (uid-m2) and ensure raw UID is not exposed in visible label
    expect(select.options[1].textContent).toContain('Member Two (KRC-26-1002)');
    expect(select.options[1].textContent).not.toContain('uid-m2');

    await act(async () => {
      select.value = 'uid-m2';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const openBtn = container.querySelector('[data-testid="open-cancel-rsvp-btn"]') as HTMLButtonElement;
    await act(async () => {
      openBtn.click();
    });

    expect(container.querySelector('[data-testid="cancel-rsvp-modal"]')).not.toBeNull();

    const confirmBtn = container.querySelector('[data-testid="confirm-cancel-rsvp-btn"]') as HTMLButtonElement;
    await act(async () => {
      confirmBtn.click();
    });
    await flushPromises();

    expect(onCancelRsvp).toHaveBeenCalledWith('ev-1', 'uid-m2');
    const feedback = container.querySelector('[data-testid="event-admin-feedback-success"]');
    expect(feedback?.textContent).toContain('Member Two');
    expect(container.querySelector('[data-testid="cancel-rsvp-modal"]')).toBeNull();
  });

  it('displays inline error feedback when RSVP cancellation fails', async () => {
    const failingCancel = vi.fn(async () => {
      throw new Error('Permission denied by rules');
    });

    await act(async () => {
      root.render(
        <EventAdminPanel
          events={sampleEvents}
          members={sampleMembers}
          onCancelRsvp={failingCancel}
        />
      );
    });
    await flushPromises();

    await act(async () => {
      (container.querySelector('[data-testid="open-cancel-rsvp-btn"]') as HTMLButtonElement).click();
    });
    await act(async () => {
      (container.querySelector('[data-testid="confirm-cancel-rsvp-btn"]') as HTMLButtonElement).click();
    });
    await flushPromises();

    const errorBanner = container.querySelector('[data-testid="event-admin-feedback-error"]');
    expect(errorBanner?.textContent).toContain('Permission denied by rules');
  });

  it('warns about active RSVPs, executes cancel-all cleanup deletion, and notifies parent', async () => {
    const onDeleteEvent = vi.fn(async () => ({ cancelledRsvps: 2 }));
    const onEventDeleted = vi.fn();

    await act(async () => {
      root.render(
        <EventAdminPanel
          events={sampleEvents}
          members={sampleMembers}
          onDeleteEvent={onDeleteEvent}
          onEventDeleted={onEventDeleted}
        />
      );
    });
    await flushPromises();

    await act(async () => {
      (container.querySelector('[data-testid="open-delete-event-btn"]') as HTMLButtonElement).click();
    });
    await flushPromises();

    const modal = container.querySelector('[data-testid="delete-event-modal"]');
    expect(modal?.textContent).toContain('2 RSVP record(s)');
    // Direct delete button must NOT be shown while RSVPs remain; only safe cleanup-and-delete
    expect(container.querySelector('[data-testid="confirm-delete-event-btn"]')).toBeNull();

    const cleanupBtn = container.querySelector('[data-testid="confirm-cleanup-delete-event-btn"]') as HTMLButtonElement;
    expect(cleanupBtn).not.toBeNull();

    await act(async () => {
      cleanupBtn.click();
    });
    await flushPromises();

    expect(onDeleteEvent).toHaveBeenCalledWith('ev-1', { cancelAllRsvps: true });
    expect(onEventDeleted).toHaveBeenCalledWith('ev-1');
    expect(container.querySelector('[data-testid="event-admin-feedback-success"]')?.textContent).toContain('2 RSVP');
  });

  it('keeps delete modal open and shows error message when safe event deletion fails', async () => {
    const failingDelete = vi.fn(async () => {
      throw new Error('Concurrent RSVP detected');
    });

    await act(async () => {
      root.render(
        <EventAdminPanel
          events={[sampleEvents[1]]}
          members={sampleMembers}
          singleEventMode
          onDeleteEvent={failingDelete}
        />
      );
    });
    await flushPromises();

    await act(async () => {
      (container.querySelector('[data-testid="open-delete-event-btn"]') as HTMLButtonElement).click();
    });
    await flushPromises();

    const confirmBtn = container.querySelector('[data-testid="confirm-delete-event-btn"]') as HTMLButtonElement;
    expect(confirmBtn).not.toBeNull();
    await act(async () => {
      confirmBtn.click();
    });
    await flushPromises();

    expect(failingDelete).toHaveBeenCalledWith('ev-empty', { cancelAllRsvps: false });
    expect(container.querySelector('[data-testid="delete-event-error"]')?.textContent).toContain('Concurrent RSVP detected');
  });
});
