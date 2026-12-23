import React, { useState, useEffect, useCallback } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { dataService } from './services/dataService';
import {
  UserProfile,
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
  UserRole,
} from './types';

// Layout & Common Components
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { DrawerMenu } from './components/layout/DrawerMenu';
import { NotificationModal } from './components/common/NotificationModal';
import { OfflineBanner } from './components/common/OfflineBanner';
import { CreateNoticeModal } from './components/forms/CreateNoticeModal';
import { CreateEventModal } from './components/forms/CreateEventModal';
import { AddTransactionModal } from './components/forms/AddTransactionModal';

// Screens
import { SplashPage } from './pages/SplashPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/HomePage';
import { MembersPage } from './pages/MembersPage';
import { MemberProfilePage } from './pages/MemberProfilePage';
import { CommitteePage } from './pages/CommitteePage';
import { NoticesPage } from './pages/NoticesPage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { AnnualProgramPage } from './pages/AnnualProgramPage';
import { SportsPage } from './pages/SportsPage';
import { GalleryPage } from './pages/GalleryPage';
import { AlbumDetailPage } from './pages/AlbumDetailPage';
import { MeetingsPage } from './pages/MeetingsPage';
import { FinancePage } from './pages/FinancePage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ActivitiesPage } from './pages/ActivitiesPage';
import { MyProfilePage } from './pages/MyProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutContactPage } from './pages/AboutContactPage';
import { BloodBankPage } from './pages/BloodBankPage';
import { testConnection, getFriendlyErrorMessage } from './lib/firebase';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';

type ScreenName =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'register'
  | 'home'
  | 'members'
  | 'memberProfile'
  | 'committee'
  | 'notices'
  | 'events'
  | 'eventDetails'
  | 'annualProgram'
  | 'sports'
  | 'gallery'
  | 'albumDetail'
  | 'meetings'
  | 'finance'
  | 'documents'
  | 'activities'
  | 'bloodBank'
  | 'myProfile'
  | 'more'
  | 'admin'
  | 'about'
  | 'contact';

const EMPTY_FINANCE_SUMMARY: FinancialSummary = {
  period: '২০২৬',
  periodEn: '2026',
  totalIncome: 0,
  totalExpense: 0,
  balance: 0,
  incomeCategories: [],
  expenseCategories: [],
};

function MainAppContent() {
  const { language } = useLanguage();
  const { currentUser, currentRole, firebaseUser, authError, logout } = useAuth();
  const isBn = language === 'bn';

  useEffect(() => {
    testConnection();
  }, []);

  // Navigation State
  const [screen, setScreen] = useState<ScreenName>('splash');
  const [selectedParam, setSelectedParam] = useState<string | null>(null);

  // Layout UI states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'error' | 'success' | 'info'; message: string } | null>(null);

  const showToast = useCallback((type: 'error' | 'success' | 'info', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Quick Action Modals from Admin
  const [isCreateNoticeOpen, setIsCreateNoticeOpen] = useState(false);
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);

  // Reactive Data State loaded from cloud-synced dataService
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [sports, setSports] = useState<SportsCompetition[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinancialSummary>(EMPTY_FINANCE_SUMMARY);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [activities, setActivities] = useState<ClubActivity[]>([]);
  const [documents, setDocuments] = useState<ClubDocument[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Reload all reactive data from Firestore + local cache
  const refreshData = useCallback(async () => {
    const uid = firebaseUser?.uid;
    const actorStatus = currentUser?.status;

    if (!uid) {
      // Security: Ensure no cached private/member/donor/finance/meeting state remains when signed out
      setMembers([]);
      setTransactions([]);
      setFinanceSummary(EMPTY_FINANCE_SUMMARY);
      setMeetings([]);
      setNotifications([]);
      setNotices(dataService.getNotices());
      setEvents(dataService.getEvents());
      setAlbums(dataService.getAlbums(undefined, undefined));
      setSports(dataService.getSports());
      setActivities(dataService.getActivities());
      setDocuments(dataService.getDocuments());

      const [cloudNotices, cloudEvents, cloudAlbums] = await Promise.all([
        dataService.fetchNotices(),
        dataService.fetchEvents(undefined),
        dataService.fetchAlbums(undefined, undefined),
      ]);
      setNotices(cloudNotices);
      setEvents(cloudEvents);
      setAlbums(cloudAlbums);
      return;
    }

    // Immediate local cache hydration for responsive rendering (authenticated)
    setNotices(dataService.getNotices());
    setEvents(dataService.getEvents());
    setAlbums(dataService.getAlbums(currentRole, actorStatus));
    setSports(dataService.getSports());
    setMeetings(dataService.getMeetings(currentRole, actorStatus));
    setActivities(dataService.getActivities());
    setDocuments(dataService.getDocuments());
    setNotifications(dataService.getNotifications());
    setMembers(dataService.getMembersSync());

    // Parallel cloud synchronization
    const [cloudNotices, cloudEvents, cloudAlbums, cloudMeetings, cloudMembers] = await Promise.all([
      dataService.fetchNotices(),
      dataService.fetchEvents(uid),
      dataService.fetchAlbums(currentRole, actorStatus),
      dataService.fetchMeetings(currentRole, actorStatus),
      dataService.getMembers(currentRole, uid, actorStatus),
    ]);

    setNotices(cloudNotices);
    setEvents(cloudEvents);
    setAlbums(cloudAlbums);
    setMeetings(cloudMeetings);
    setMembers(cloudMembers);

    // Only load finance data for authorized roles
    if (['treasurer', 'admin', 'super_admin'].includes(currentRole)) {
      try {
        const remoteTxs = await dataService.fetchTransactions(currentRole);
        setTransactions(remoteTxs);
        setFinanceSummary(dataService.computeFinanceSummary(remoteTxs));
      } catch (e) {
        console.warn('Finance data restricted:', e);
      }
    } else {
      setFinanceSummary(EMPTY_FINANCE_SUMMARY);
      setTransactions([]);
    }

    setNotifications(dataService.getNotifications());
  }, [currentRole, currentUser?.status, firebaseUser?.uid]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const navigateTo = (newScreen: ScreenName | string, param?: string) => {
    setSelectedParam(param || null);
    setScreen(newScreen as ScreenName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Workflow Handlers (zero window.alert, sanitized error display)
  const handleApproveMember = async (id: string) => {
    try {
      await dataService.updateMemberStatus(id, 'Active', currentRole, currentUser?.id);
      await refreshData();
      showToast('success', isBn ? 'সদস্যপদ সফলভাবে অনুমোদন করা হয়েছে।' : 'Member approved successfully.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'সদস্য অনুমোদন ব্যর্থ হয়েছে।' : 'Approval failed.', isBn));
    }
  };

  const handleRejectMember = async (id: string) => {
    try {
      await dataService.updateMemberStatus(id, 'Rejected', currentRole, currentUser?.id);
      await refreshData();
      showToast('info', isBn ? 'আবেদনটি বাতিল করা হয়েছে।' : 'Application rejected.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'প্রত্যাখ্যান ব্যর্থ হয়েছে।' : 'Rejection failed.', isBn));
    }
  };

  const handleAssignRole = async (id: string, newRole: UserRole) => {
    try {
      await dataService.assignMemberRole(id, newRole, currentRole, currentUser?.id);
      await refreshData();
      showToast('success', isBn ? 'সদস্যের ভূমিকা ও অনুমতি হালনাগাদ হয়েছে।' : 'Member role updated.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'রোল পরিবর্তন ব্যর্থ হয়েছে।' : 'Role assignment failed.', isBn));
    }
  };

  const handleCreateNotice = async (noticeData: Omit<Notice, 'id'>) => {
    try {
      await dataService.createNotice(noticeData, currentRole);
      await refreshData();
      showToast('success', isBn ? 'নতুন নোটিশ প্রকাশিত হয়েছে।' : 'Notice published.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'নোটিশ তৈরি ব্যর্থ হয়েছে।' : 'Failed to create notice.', isBn));
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      await dataService.deleteNotice(id, currentRole);
      await refreshData();
      showToast('info', isBn ? 'নোটিশ মুছে ফেলা হয়েছে।' : 'Notice deleted.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'নোটিশ মোছা ব্যর্থ হয়েছে।' : 'Failed to delete notice.', isBn));
    }
  };

  const handleTogglePinNotice = async (id: string) => {
    try {
      await dataService.togglePinNotice(id, currentRole);
      await refreshData();
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'পিন পরিবর্তন ব্যর্থ হয়েছে।' : 'Failed to update pin.', isBn));
    }
  };

  const handleCreateEvent = async (eventData: Omit<ClubEvent, 'id' | 'participantsCount'>) => {
    try {
      await dataService.createEvent(eventData, currentRole);
      await refreshData();
      showToast('success', isBn ? 'নতুন ইভেন্ট প্রকাশিত হয়েছে।' : 'Event published.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'ইভেন্ট তৈরি ব্যর্থ হয়েছে।' : 'Failed to create event.', isBn));
    }
  };

  const handleToggleRSVP = async (eventId: string) => {
    if (!firebaseUser || !currentUser) {
      showToast('info', isBn ? 'ইভেন্টে নিবন্ধন করতে অনুগ্রহ করে লগইন করুন।' : 'Please sign in to RSVP for events.');
      navigateTo('login');
      return;
    }
    try {
      await dataService.toggleEventRSVP(
        eventId,
        firebaseUser.uid,
        currentUser.fullName,
        currentUser.status,
        currentRole
      );
      await refreshData();
      showToast('success', isBn ? 'ইভেন্ট অংশগ্রহণ আপডেট হয়েছে।' : 'Event RSVP updated.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'RSVP ব্যর্থ হয়েছে।' : 'RSVP update failed.', isBn));
    }
  };

  const handleCancelEventRsvp = async (eventId: string, targetUserId: string) => {
    try {
      await dataService.cancelEventRSVPByAdmin(eventId, targetUserId, currentRole);
      await refreshData();
      showToast('success', isBn ? 'সদস্যের ইভেন্ট RSVP বাতিল করা হয়েছে।' : 'Member event RSVP cancelled.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'RSVP বাতিল ব্যর্থ হয়েছে।' : 'Failed to cancel RSVP.', isBn));
      throw err;
    }
  };

  const handleDeleteEvent = async (eventId: string, options?: { cancelAllRsvps?: boolean }) => {
    try {
      const result = await dataService.deleteEventSafely(eventId, currentRole, options);
      await refreshData();
      showToast(
        'success',
        result.cancelledRsvps > 0
          ? isBn
            ? `ইভেন্ট এবং ${result.cancelledRsvps}টি RSVP নিরাপদে মুছে ফেলা হয়েছে।`
            : `Event and ${result.cancelledRsvps} RSVP(s) deleted safely.`
          : isBn
          ? 'ইভেন্ট নিরাপদে মুছে ফেলা হয়েছে।'
          : 'Event deleted safely.'
      );
      return result;
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'ইভেন্ট মোছা ব্যর্থ হয়েছে।' : 'Failed to delete event.', isBn));
      throw err;
    }
  };

  const handleAddTransaction = async (txData: Omit<FinancialTransaction, 'id'>) => {
    try {
      await dataService.addTransaction(txData, currentRole);
      await refreshData();
      showToast('success', isBn ? 'আর্থিক লেনদেন সংরক্ষণ করা হয়েছে।' : 'Transaction recorded.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'লেনদেন এন্ট্রি ব্যর্থ হয়েছে।' : 'Failed to record transaction.', isBn));
    }
  };

  const handleAddPhotoToAlbum = async (photo: { url: string; caption: string; captionEn: string }) => {
    if (selectedParam) {
      try {
        await dataService.addPhotoToAlbum(selectedParam, photo, currentRole);
        await refreshData();
        showToast('success', isBn ? 'ছবি অ্যালবামে যুক্ত করা হয়েছে।' : 'Photo added to album.');
      } catch (err: unknown) {
        showToast('error', getFriendlyErrorMessage(err, isBn ? 'ছবি আপলোড ব্যর্থ হয়েছে।' : 'Photo upload failed.', isBn));
      }
    }
  };

  const handleCreateAlbum = async (
    title: string,
    titleEn: string,
    category: Album['category'],
    year: string,
    coverImage: string,
    visibility: NonNullable<Album['visibility']> = 'members'
  ) => {
    try {
      const newAlb = await dataService.createAlbum(
        title,
        titleEn,
        category,
        year,
        coverImage,
        currentRole,
        visibility
      );
      await refreshData();
      navigateTo('albumDetail', newAlb.id);
      showToast('success', isBn ? 'নতুন অ্যালবাম তৈরি হয়েছে।' : 'Album created.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'অ্যালবাম তৈরি ব্যর্থ হয়েছে।' : 'Album creation failed.', isBn));
    }
  };

  const handleCreateMeeting = async (meetingData: Omit<Meeting, 'id'>) => {
    try {
      await dataService.createMeeting(meetingData, currentRole);
      await refreshData();
      showToast('success', isBn ? 'নতুন সভা সংরক্ষণ করা হয়েছে।' : 'Meeting created.');
    } catch (err: unknown) {
      showToast('error', getFriendlyErrorMessage(err, isBn ? 'সভা আহ্বান ব্যর্থ হয়েছে।' : 'Failed to schedule meeting.', isBn));
    }
  };

  const handleUpdateMemberProfile = async (updated: Partial<UserProfile>) => {
    if (selectedParam) {
      try {
        await dataService.updateMemberProfile({ id: selectedParam, ...updated }, currentRole, currentUser?.id);
        await refreshData();
        showToast('success', isBn ? 'প্রোফাইল সফলভাবে আপডেট হয়েছে।' : 'Profile updated.');
      } catch (err: unknown) {
        showToast('error', getFriendlyErrorMessage(err, isBn ? 'প্রোফাইল আপডেট ব্যর্থ হয়েছে।' : 'Profile update failed.', isBn));
      }
    }
  };

  const handleMarkAllNotificationsRead = () => {
    dataService.markNotificationsAsRead();
    setNotifications(dataService.getNotifications());
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const selectedMember = selectedParam
    ? members.find(m => m.id === selectedParam || m.memberId === selectedParam) || dataService.getMemberById(selectedParam) || members[0]
    : members[0];

  const selectedEvent = selectedParam
    ? events.find(e => e.id === selectedParam) || dataService.getEventById(selectedParam) || events[0]
    : events[0];

  const selectedAlbum = selectedParam
    ? albums.find(a => a.id === selectedParam) || dataService.getAlbumById(selectedParam, currentRole, currentUser?.status) || albums[0]
    : albums[0];

  const committeeTerms = dataService.getCommitteeTerms();
  const currentCommitteeTerm = committeeTerms.find(t => t.isCurrent) || committeeTerms[0];

  if (screen === 'splash') {
    return (
      <SplashPage
        onFinish={() => {
          const hasSeen = localStorage.getItem('krc_onboarded');
          if (!hasSeen) {
            setScreen('onboarding');
          } else {
            setScreen('home');
          }
        }}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <OnboardingPage
        onComplete={() => {
          localStorage.setItem('krc_onboarded', 'true');
          setScreen('home');
        }}
      />
    );
  }

  if (screen === 'login') {
    return (
      <LoginPage
        onSuccess={() => setScreen('home')}
        onNavigateRegister={() => setScreen('register')}
        onNavigateHome={() => setScreen('home')}
      />
    );
  }

  if (screen === 'register') {
    return (
      <RegisterPage
        onSuccessNavigate={(dest) => {
          refreshData();
          setScreen(dest as ScreenName);
        }}
        onNavigateLogin={() => setScreen('login')}
        onNavigateHome={() => setScreen('home')}
      />
    );
  }

  const renderScreen = () => {
    switch (screen) {
      case 'home':
        return (
          <HomePage
            onNavigate={navigateTo}
            upcomingEvent={events.find(e => e.status === 'upcoming') || events[0]}
            latestNotice={notices[0]}
            currentCommittee={currentCommitteeTerm}
            activities={activities}
          />
        );

      case 'members':
        return (
          <MembersPage
            members={members}
            onSelectMember={(id) => navigateTo('memberProfile', id)}
            onNavigateRegister={() => navigateTo('register')}
            onNavigateLogin={() => navigateTo('login')}
          />
        );

      case 'memberProfile':
        return selectedMember ? (
          <MemberProfilePage
            member={selectedMember}
            onBack={() => navigateTo('members')}
            onUpdateMember={handleUpdateMemberProfile}
          />
        ) : (
          <MembersPage
            members={members}
            onSelectMember={(id) => navigateTo('memberProfile', id)}
            onNavigateRegister={() => navigateTo('register')}
            onNavigateLogin={() => navigateTo('login')}
          />
        );

      case 'committee':
        return (
          <CommitteePage
            terms={committeeTerms}
            onSelectMember={(id) => navigateTo('memberProfile', id)}
          />
        );

      case 'notices':
        return (
          <NoticesPage
            notices={notices}
            onCreateNotice={handleCreateNotice}
            onDeleteNotice={handleDeleteNotice}
            onTogglePin={handleTogglePinNotice}
          />
        );

      case 'events':
        return (
          <EventsPage
            events={events}
            onSelectEvent={(id) => navigateTo('eventDetails', id)}
            onCreateEvent={handleCreateEvent}
            onNavigateAnnual={() => navigateTo('annualProgram')}
          />
        );

      case 'eventDetails':
        return selectedEvent ? (
          <EventDetailsPage
            event={selectedEvent}
            members={members}
            onBack={() => navigateTo('events')}
            onToggleRSVP={handleToggleRSVP}
            onCancelEventRsvp={handleCancelEventRsvp}
            onDeleteEvent={handleDeleteEvent}
          />
        ) : (
          <EventsPage
            events={events}
            onSelectEvent={(id) => navigateTo('eventDetails', id)}
            onCreateEvent={handleCreateEvent}
            onNavigateAnnual={() => navigateTo('annualProgram')}
          />
        );

      case 'annualProgram':
        return (
          <AnnualProgramPage
            onBack={() => navigateTo('events')}
            onNavigateSports={() => navigateTo('sports')}
            onNavigateGallery={() => navigateTo('gallery')}
          />
        );

      case 'sports':
        return (
          <SportsPage
            sports={sports}
            onBack={() => navigateTo('annualProgram')}
            onNavigateGallery={() => navigateTo('gallery')}
          />
        );

      case 'gallery':
        return (
          <GalleryPage
            albums={albums}
            onSelectAlbum={(id) => navigateTo('albumDetail', id)}
            onCreateAlbum={handleCreateAlbum}
          />
        );

      case 'albumDetail':
        return selectedAlbum ? (
          <AlbumDetailPage
            album={selectedAlbum}
            onBack={() => navigateTo('gallery')}
            onAddPhoto={handleAddPhotoToAlbum}
          />
        ) : (
          <GalleryPage
            albums={albums}
            onSelectAlbum={(id) => navigateTo('albumDetail', id)}
            onCreateAlbum={handleCreateAlbum}
          />
        );

      case 'meetings':
        return (
          <MeetingsPage
            meetings={meetings}
            onCreateMeeting={handleCreateMeeting}
            onNavigateLogin={() => navigateTo('login')}
          />
        );

      case 'finance':
        return (
          <FinancePage
            summary={financeSummary}
            transactions={transactions}
            onAddTransaction={handleAddTransaction}
          />
        );

      case 'documents':
        return <DocumentsPage documents={documents} />;

      case 'activities':
        return <ActivitiesPage activities={activities} />;

      case 'bloodBank':
        return <BloodBankPage onNavigateLogin={() => navigateTo('login')} />;

      case 'myProfile':
        return (
          <MyProfilePage
            onLogout={async () => {
              await logout();
              dataService.clearAllLocalCache();
              setMembers([]);
              setTransactions([]);
              setFinanceSummary(EMPTY_FINANCE_SUMMARY);
              setMeetings([]);
              setNotifications([]);
              navigateTo('home');
            }}
            onNavigateLogin={() => navigateTo('login')}
          />
        );

      case 'admin':
        return (
          <AdminDashboardPage
            members={members}
            notices={notices}
            events={events}
            financeSummary={financeSummary}
            onApproveMember={handleApproveMember}
            onRejectMember={handleRejectMember}
            onAssignRole={handleAssignRole}
            onCancelEventRsvp={handleCancelEventRsvp}
            onDeleteEvent={handleDeleteEvent}
            onNavigate={navigateTo}
            onOpenCreateNotice={() => setIsCreateNoticeOpen(true)}
            onOpenCreateEvent={() => setIsCreateEventOpen(true)}
            onOpenAddTransaction={() => setIsAddTransactionOpen(true)}
          />
        );

      case 'about':
      case 'contact':
        return <AboutContactPage />;

      default:
        return (
          <HomePage
            onNavigate={navigateTo}
            upcomingEvent={events[0]}
            latestNotice={notices[0]}
            currentCommittee={currentCommitteeTerm}
            activities={activities}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <OfflineBanner />

      <Header
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onOpenNotifications={() => setIsNotificationOpen(true)}
        unreadCount={unreadCount}
        currentScreen={screen}
        onNavigate={navigateTo}
      />

      {/* Authentication Profile Sync Error Banner */}
      {authError && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 pt-2 z-40">
          <div className="p-3 rounded-2xl border bg-rose-50 border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        </div>
      )}

      {/* Non-blocking In-App Toast Banner */}
      {toast && (
        <div className="w-full max-w-5xl mx-auto px-3 sm:px-4 pt-2 z-40">
            <div
              className={`p-3 rounded-2xl border text-xs font-semibold flex items-start justify-between gap-2 shadow-sm animate-in fade-in duration-150 ${
                toast.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : toast.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
            >
              <div className="flex items-start gap-2">
                {toast.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-slate-400 hover:text-slate-600 p-0.5"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 pb-24">
        {renderScreen()}
      </main>

      <BottomNav
        currentScreen={screen}
        onNavigate={navigateTo}
        onOpenMore={() => setIsDrawerOpen(true)}
      />

      <DrawerMenu
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onNavigate={navigateTo}
        currentScreen={screen}
      />

      <NotificationModal
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        notifications={notifications}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onSelectNotification={(notif) => {
          if (notif.linkScreen) {
            navigateTo(notif.linkScreen);
          }
        }}
      />

      <CreateNoticeModal
        isOpen={isCreateNoticeOpen}
        onClose={() => setIsCreateNoticeOpen(false)}
        onSave={handleCreateNotice}
      />

      <CreateEventModal
        isOpen={isCreateEventOpen}
        onClose={() => setIsCreateEventOpen(false)}
        onSave={handleCreateEvent}
      />

      <AddTransactionModal
        isOpen={isAddTransactionOpen}
        onClose={() => setIsAddTransactionOpen(false)}
        onSave={handleAddTransaction}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </LanguageProvider>
  );
}
