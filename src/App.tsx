import React, { useState, useEffect } from 'react';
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

import { Smartphone, Monitor } from 'lucide-react';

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
  | 'myProfile'
  | 'more'
  | 'admin'
  | 'about'
  | 'contact';

function MainAppContent() {
  const { language } = useLanguage();
  const { currentUser, currentRole, logout } = useAuth();
  const isBn = language === 'bn';

  // Navigation State
  const [screen, setScreen] = useState<ScreenName>('splash');
  const [selectedParam, setSelectedParam] = useState<string | null>(null);

  // Layout UI states
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isMobileFrameView, setIsMobileFrameView] = useState(false);

  // Quick Action Modals from Admin
  const [isCreateNoticeOpen, setIsCreateNoticeOpen] = useState(false);
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);

  // Reactive Data State loaded from dataService
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [sports, setSports] = useState<SportsCompetition[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const emptyFinanceSummary: FinancialSummary = {
    period: '২০২৬',
    periodEn: '2026',
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    incomeCategories: [],
    expenseCategories: [],
  };

  const [financeSummary, setFinanceSummary] = useState<FinancialSummary>(() => {
    try {
      return dataService.getFinanceSummary(currentRole);
    } catch {
      return emptyFinanceSummary;
    }
  });
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [activities, setActivities] = useState<ClubActivity[]>([]);
  const [documents, setDocuments] = useState<ClubDocument[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [dbNotice, setDbNotice] = useState<string | null>(null);

  // Reload all reactive data
  const refreshData = async () => {
    try {
      const memberList = await dataService.getMembers();
      setMembers(memberList);
      const dbErr = dataService.getLastDatabaseError();
      setDbNotice(dbErr);
    } catch {
      setMembers(dataService.getMembersSync());
      setDbNotice(dataService.getLastDatabaseError());
    }
    setNotices(dataService.getNotices());
    setEvents(dataService.getEvents());
    setAlbums(dataService.getAlbums());
    setSports(dataService.getSports());
    setMeetings(dataService.getMeetings());

    // Only load finance data for authorized roles
    if (['treasurer', 'admin', 'super_admin'].includes(currentRole)) {
      try {
        setFinanceSummary(dataService.getFinanceSummary(currentRole));
        setTransactions(dataService.getTransactions(currentRole));
      } catch (e) {
        console.warn('Finance data restricted:', e);
      }
    } else {
      setFinanceSummary(emptyFinanceSummary);
      setTransactions([]);
    }

    setActivities(dataService.getActivities());
    setDocuments(dataService.getDocuments());
    setNotifications(dataService.getNotifications());
  };

  useEffect(() => {
    refreshData();
  }, [currentRole, currentUser?.id]);

  const navigateTo = (newScreen: ScreenName | string, param?: string) => {
    setSelectedParam(param || null);
    setScreen(newScreen as ScreenName);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Workflow Handlers
  const handleApproveMember = (id: string) => {
    try {
      dataService.updateMemberStatus(id, 'Active', currentRole, currentUser?.id);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'সদস্য অনুমোদন ব্যর্থ হয়েছে।');
    }
  };

  const handleRejectMember = (id: string) => {
    try {
      dataService.updateMemberStatus(id, 'Rejected', currentRole, currentUser?.id);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'প্রত্যাখ্যান ব্যর্থ হয়েছে।');
    }
  };

  const handleCreateNotice = (noticeData: Omit<Notice, 'id'>) => {
    try {
      dataService.createNotice(noticeData, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'নোটিশ তৈরি ব্যর্থ হয়েছে।');
    }
  };

  const handleDeleteNotice = (id: string) => {
    try {
      dataService.deleteNotice(id, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'নোটিশ মোছা ব্যর্থ হয়েছে।');
    }
  };

  const handleTogglePinNotice = (id: string) => {
    try {
      dataService.togglePinNotice(id, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'পিন পরিবর্তন ব্যর্থ হয়েছে।');
    }
  };

  const handleCreateEvent = (eventData: Omit<ClubEvent, 'id' | 'participantsCount'>) => {
    try {
      dataService.createEvent(eventData, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'ইভেন্ট তৈরি ব্যর্থ হয়েছে।');
    }
  };

  const handleToggleRSVP = (eventId: string) => {
    try {
      dataService.toggleEventRSVP(eventId);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'RSVP ব্যর্থ হয়েছে।');
    }
  };

  const handleAddTransaction = (txData: Omit<FinancialTransaction, 'id'>) => {
    try {
      dataService.addTransaction(txData, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'লেনদেন এন্ট্রি ব্যর্থ হয়েছে।');
    }
  };

  const handleAddPhotoToAlbum = (photo: { url: string; caption: string; captionEn: string }) => {
    if (selectedParam) {
      try {
        dataService.addPhotoToAlbum(selectedParam, photo, currentRole);
        refreshData();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'ছবি আপলোড ব্যর্থ হয়েছে।');
      }
    }
  };

  const handleCreateAlbum = (
    title: string,
    titleEn: string,
    category: Album['category'],
    year: string,
    coverImage: string
  ) => {
    try {
      const newAlb = dataService.createAlbum(title, titleEn, category, year, coverImage, currentRole);
      refreshData();
      navigateTo('albumDetail', newAlb.id);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'অ্যালবাম তৈরি ব্যর্থ হয়েছে।');
    }
  };

  const handleCreateMeeting = (meetingData: Omit<Meeting, 'id'>) => {
    try {
      dataService.createMeeting(meetingData, currentRole);
      refreshData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'সভা আহ্বান ব্যর্থ হয়েছে।');
    }
  };

  const handleUpdateMemberProfile = (updated: Partial<UserProfile>) => {
    if (selectedParam) {
      try {
        dataService.updateMemberProfile({ id: selectedParam, ...updated }, currentRole, currentUser?.id);
        refreshData();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'প্রোফাইল আপডেট ব্যর্থ হয়েছে।');
      }
    }
  };

  const handleMarkAllNotificationsRead = () => {
    dataService.markNotificationsAsRead();
    refreshData();
  };

  // Determine unread notifications count
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Selected item lookup
  const selectedMember = selectedParam
    ? dataService.getMemberById(selectedParam) || members[0]
    : members[0];

  const selectedEvent = selectedParam
    ? dataService.getEventById(selectedParam) || events[0]
    : events[0];

  const selectedAlbum = selectedParam
    ? dataService.getAlbumById(selectedParam) || albums[0]
    : albums[0];

  const committeeTerms = dataService.getCommitteeTerms();
  const currentCommitteeTerm = committeeTerms.find(t => t.isCurrent) || committeeTerms[0];

  // If on splash screen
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

  // If on onboarding screen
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

  // If on dedicated login screen
  if (screen === 'login') {
    return (
      <LoginPage
        onSuccess={() => setScreen('home')}
        onNavigateRegister={() => setScreen('register')}
      />
    );
  }

  // If on dedicated register screen
  if (screen === 'register') {
    return (
      <RegisterPage
        onSuccessNavigate={(dest) => {
          refreshData();
          setScreen(dest as ScreenName);
        }}
        onNavigateLogin={() => setScreen('login')}
      />
    );
  }

  // Active Screen Renderer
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
          />
        );

      case 'memberProfile':
        return (
          <MemberProfilePage
            member={selectedMember || members[0]}
            onBack={() => navigateTo('members')}
            onUpdateMember={handleUpdateMemberProfile}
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
        return (
          <EventDetailsPage
            event={selectedEvent || events[0]}
            onBack={() => navigateTo('events')}
            onToggleRSVP={handleToggleRSVP}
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
        return (
          <AlbumDetailPage
            album={selectedAlbum || albums[0]}
            onBack={() => navigateTo('gallery')}
            onAddPhoto={handleAddPhotoToAlbum}
          />
        );

      case 'meetings':
        return (
          <MeetingsPage
            meetings={meetings}
            onCreateMeeting={handleCreateMeeting}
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

      case 'myProfile':
        return (
          <MyProfilePage
            onLogout={() => {
              logout();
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
    <div className="min-h-screen bg-slate-100 flex flex-col items-center">
      <OfflineBanner />

      {/* Frame Container (Supports both responsive desktop view and 390px mobile phone simulation mode) */}
      <div
        className={`w-full bg-slate-50 min-h-screen flex flex-col relative transition-all duration-300 ${
          isMobileFrameView
            ? 'max-w-[420px] my-4 rounded-3xl shadow-2xl border-4 border-slate-800 overflow-hidden min-h-[850px]'
            : 'max-w-2xl shadow-sm'
        }`}
      >
        {/* Header */}
        <Header
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onOpenNotifications={() => setIsNotificationOpen(true)}
          unreadCount={unreadCount}
          currentScreen={screen}
          onNavigate={navigateTo}
        />

        {/* Supabase Connection Alert Banner (if database returned a permission or connection issue) */}
        {dbNotice && (
          <div className="mx-3 sm:mx-4 mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start justify-between gap-2 shadow-xs animate-in fade-in">
            <div className="flex items-start gap-2">
              <span className="text-base leading-none">⚠️</span>
              <div>
                <p className="font-bold">
                  {isBn ? 'সুপাবেস ডাটাবেজ পারমিশন সমস্যা:' : 'Supabase Permission Notice:'}
                </p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  {isBn
                    ? `সুপাবেস টেবিলে অ্যাক্সেস সমস্যা (${dbNotice})। অ্যাডমিন ড্যাশবোর্ডের গাইড থেকে ২-লাইনের পারমিশন ফিক্স SQL কোডটি রান করুন।`
                    : `Database permission error: ${dbNotice}. Please run the Quick Fix SQL in Supabase SQL Editor.`}
                </p>
                <button
                  onClick={() => navigateTo('admin')}
                  className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-[10px] transition cursor-pointer"
                >
                  <span>{isBn ? 'অ্যাডমিন ড্যাশবোর্ডে সমাধান দেখুন' : 'View Fix in Admin'}</span>
                  <span>→</span>
                </button>
              </div>
            </div>
            <button
              onClick={() => setDbNotice(null)}
              className="text-amber-500 hover:text-amber-700 p-1 rounded-lg text-xs font-bold cursor-pointer"
              title="Dismiss"
            >
              ✕
            </button>
          </div>
        )}

        {/* Main Body */}
        <main className="flex-1 p-3 sm:p-4">
          {renderScreen()}
        </main>

        {/* Bottom Navigation */}
        <BottomNav
          currentScreen={screen}
          onNavigate={navigateTo}
          onOpenMore={() => setIsDrawerOpen(true)}
        />

        {/* Drawer Menu (Screen 15) */}
        <DrawerMenu
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onNavigate={navigateTo}
          currentScreen={screen}
        />

        {/* Notifications Modal */}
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

        {/* Admin Quick Modals */}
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

      {/* View Mode Toggle Switcher at Bottom Corner for testing (Responsive vs Mobile frame) */}
      <div className="fixed bottom-3 right-3 z-40 hidden md:block">
        <button
          onClick={() => setIsMobileFrameView(!isMobileFrameView)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-semibold shadow-lg hover:bg-slate-950 transition cursor-pointer backdrop-blur-xs border border-slate-700"
          title="Toggle Mobile Screen Frame vs Full Width"
        >
          {isMobileFrameView ? (
            <>
              <Monitor className="w-3.5 h-3.5 text-blue-400" />
              <span>Full View</span>
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              <span>Mobile Phone Frame (390px)</span>
            </>
          )}
        </button>
      </div>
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
