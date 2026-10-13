import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'bn' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, fallback?: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  bn: {
    // Brand
    clubName: 'কাঞ্চনা রেনেসাঁ ক্লাব',
    clubTagline: 'একটি সামাজিক, উন্নয়নমূলক ও আলোকিত সংগঠন',
    motto: 'ঐক্য • উন্নয়ন • সেবা',
    togetherForTomorrow: 'একটি সুন্দর আগামী গড়ার প্রত্যয়ে',

    // Nav
    home: 'হোম',
    notices: 'নোটিশ',
    events: 'ইভেন্ট',
    members: 'সদস্যবৃন্দ',
    more: 'মোর',
    committee: 'কমিটি',
    gallery: 'গ্যালারি',
    meetings: 'সভাসমূহ',
    finance: 'আর্থিক হিসাব',
    documents: 'ডকুমেন্টস',
    activities: 'কার্যক্রম',
    myProfile: 'আমার প্রোফাইল',
    adminDashboard: 'অ্যাডমিন ড্যাশবোর্ড',
    annualProgram: 'বার্ষিক অনুষ্ঠান',
    sports: 'ক্রীড়া প্রতিযোগিতা',
    settings: 'সেটিংস',
    aboutUs: 'ক্লাব সম্পর্কে',
    contactUs: 'যোগাযোগ করুন',
    logout: 'লগআউট',
    login: 'লগইন',
    register: 'রেজিস্টার',

    // Status
    active: 'সক্রিয়',
    pending: 'অপেক্ষমাণ',
    rejected: 'প্রত্যাখ্যাত',
    suspended: 'স্থগিত',
    former: 'প্রাক্তন',

    // Common
    viewDetails: 'বিস্তারিত দেখুন',
    viewAll: 'সব দেখুন',
    search: 'অনুসন্ধান করুন...',
    save: 'সংরক্ষণ করুন',
    cancel: 'বাতিল',
    submit: 'জমা দিন',
    close: 'বন্ধ করুন',
    approve: 'অনুমোদন করুন',
    rejectAction: 'প্রত্যাখ্যান করুন',
    loading: 'লোড হচ্ছে...',
    total: 'মোট',
    date: 'তারিখ',
    time: 'সময়',
    location: 'স্থান',
    organizer: 'আয়োজক',
    participants: 'অংশগ্রহণকারী',
    callNow: 'কল করুন',
    share: 'শেয়ার করুন',
    download: 'ডাউনলোড',
    installApp: 'অ্যাপ ইনস্টল করুন',
    notifications: 'বিজ্ঞপ্তি',
    markAllRead: 'সব পঠিত হিসেবে চিহ্নিত করুন',
  },
  en: {
    // Brand
    clubName: 'Kanchana Renaissance Club',
    clubTagline: 'A social, developmental & enlightened organization',
    motto: 'Unity • Development • Service',
    togetherForTomorrow: 'Together for a Better Tomorrow',

    // Nav
    home: 'Home',
    notices: 'Notices',
    events: 'Events',
    members: 'Members',
    more: 'More',
    committee: 'Committee',
    gallery: 'Gallery',
    meetings: 'Meetings',
    finance: 'Finance',
    documents: 'Documents',
    activities: 'Activities',
    myProfile: 'My Profile',
    adminDashboard: 'Admin Dashboard',
    annualProgram: 'Annual Program',
    sports: 'Sports Competition',
    settings: 'Settings',
    aboutUs: 'About Club',
    contactUs: 'Contact Us',
    logout: 'Logout',
    login: 'Login',
    register: 'Register',

    // Status
    active: 'Active',
    pending: 'Pending',
    rejected: 'Rejected',
    suspended: 'Suspended',
    former: 'Former',

    // Common
    viewDetails: 'View Details',
    viewAll: 'View All',
    search: 'Search...',
    save: 'Save',
    cancel: 'Cancel',
    submit: 'Submit',
    close: 'Close',
    approve: 'Approve',
    rejectAction: 'Reject',
    loading: 'Loading...',
    total: 'Total',
    date: 'Date',
    time: 'Time',
    location: 'Location',
    organizer: 'Organizer',
    participants: 'Participants',
    callNow: 'Call Now',
    share: 'Share',
    download: 'Download',
    installApp: 'Install App',
    notifications: 'Notifications',
    markAllRead: 'Mark all as read',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('krc_lang') as Language) || 'bn';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('krc_lang', lang);
  };

  const toggleLanguage = () => {
    setLanguage(language === 'bn' ? 'en' : 'bn');
  };

  const t = (key: string, fallback?: string): string => {
    return translations[language][key] || fallback || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
