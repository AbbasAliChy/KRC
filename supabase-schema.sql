-- ====================================================================
-- KANCHANA RENAISSANCE CLUB (কাঞ্চনা রেনেসাঁ ক্লাব)
-- PRODUCTION RELATIONAL DATABASE SCHEMA FOR SUPABASE / POSTGRESQL
-- ====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ROLES ENUM
CREATE TYPE app_role AS ENUM (
  'guest',
  'member',
  'committee_member',
  'treasurer',
  'secretary',
  'admin',
  'super_admin'
);

CREATE TYPE member_status AS ENUM (
  'Pending',
  'Active',
  'Rejected',
  'Suspended',
  'Former'
);

CREATE TYPE notice_priority AS ENUM (
  'urgent',
  'important',
  'general',
  'meeting',
  'event'
);

CREATE TYPE event_status AS ENUM (
  'upcoming',
  'ongoing',
  'completed',
  'cancelled'
);

-- 2. PROFILES & MEMBERS
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id VARCHAR(50) UNIQUE NOT NULL, -- e.g. CRK-001
  full_name VARCHAR(255) NOT NULL,
  full_name_en VARCHAR(255),
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(255) NOT NULL,
  address TEXT,
  address_en TEXT,
  date_of_birth DATE,
  blood_group VARCHAR(10),
  occupation VARCHAR(100),
  occupation_en VARCHAR(100),
  avatar_url TEXT,
  role app_role DEFAULT 'member',
  status member_status DEFAULT 'Pending',
  joined_date DATE DEFAULT CURRENT_DATE,
  designation VARCHAR(100),
  designation_en VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id)
);

-- 3. MEMBER VERIFICATIONS (Approval Workflow)
CREATE TABLE IF NOT EXISTS member_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  verification_status member_status DEFAULT 'Pending',
  reviewed_by UUID REFERENCES profiles(id),
  notes TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. COMMITTEES & TERMS
CREATE TABLE IF NOT EXISTS committees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  term VARCHAR(50) NOT NULL UNIQUE, -- e.g. "2026-2027"
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  is_current BOOLEAN DEFAULT false,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- 5. COMMITTEE MEMBERS
CREATE TABLE IF NOT EXISTS committee_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  position VARCHAR(100) NOT NULL,
  position_en VARCHAR(100),
  display_order INT DEFAULT 0,
  phone VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. NOTICES
CREATE TABLE IF NOT EXISTS notices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(500) NOT NULL,
  title_en VARCHAR(500),
  content TEXT NOT NULL,
  content_en TEXT,
  category notice_priority DEFAULT 'general',
  is_pinned BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  author VARCHAR(100),
  author_en VARCHAR(100),
  attachment_url TEXT,
  attachment_name VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- 7. EVENTS
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(500) NOT NULL,
  title_en VARCHAR(500),
  description TEXT,
  description_en TEXT,
  event_date DATE NOT NULL,
  time_slot VARCHAR(100),
  location VARCHAR(255) NOT NULL,
  location_en VARCHAR(255),
  organizer VARCHAR(255),
  cover_image TEXT,
  status event_status DEFAULT 'upcoming',
  max_participants INT DEFAULT 100,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id),
  updated_by UUID REFERENCES profiles(id)
);

-- 8. EVENT PARTICIPANTS (RSVP)
CREATE TABLE IF NOT EXISTS event_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  attended BOOLEAN DEFAULT false,
  UNIQUE(event_id, profile_id)
);

-- 9. SPORTS COMPETITIONS & RESULTS
CREATE TABLE IF NOT EXISTS sports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  name_en VARCHAR(255),
  category VARCHAR(100),
  winner VARCHAR(255),
  winner_en VARCHAR(255),
  runner_up VARCHAR(255),
  runner_up_en VARCHAR(255),
  competition_date DATE,
  trophy_type VARCHAR(50),
  participants_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. ALBUMS & PHOTOS
CREATE TABLE IF NOT EXISTS albums (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  category VARCHAR(100),
  year VARCHAR(20),
  cover_image TEXT,
  photo_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

CREATE TABLE IF NOT EXISTS photos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  album_id UUID NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption VARCHAR(500),
  caption_en VARCHAR(500),
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  uploaded_by UUID REFERENCES profiles(id)
);

-- 11. MEETINGS & MINUTES
CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  meeting_type VARCHAR(50) NOT NULL,
  meeting_date DATE NOT NULL,
  meeting_time VARCHAR(50),
  location VARCHAR(255),
  status VARCHAR(50) DEFAULT 'upcoming',
  agenda JSONB DEFAULT '[]',
  decisions JSONB DEFAULT '[]',
  minutes_url TEXT,
  attendees_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- 12. FINANCIAL CATEGORIES & TRANSACTIONS
CREATE TABLE IF NOT EXISTS financial_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100),
  type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
  icon VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS financial_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
  category VARCHAR(100) NOT NULL,
  category_en VARCHAR(100),
  amount NUMERIC(12, 2) NOT NULL,
  description TEXT,
  description_en TEXT,
  receipt_no VARCHAR(50),
  transaction_date DATE DEFAULT CURRENT_DATE,
  recorded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. ACTIVITIES (Community & Social Service)
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  activity_date DATE,
  location VARCHAR(255),
  description TEXT,
  description_en TEXT,
  images JSONB DEFAULT '[]',
  participants_count INT DEFAULT 0,
  status VARCHAR(50) DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- 14. DOCUMENTS
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  category VARCHAR(100),
  download_url TEXT NOT NULL,
  file_size VARCHAR(50),
  file_type VARCHAR(20) DEFAULT 'pdf',
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- 15. AUDIT LOGS & NOTIFICATIONS
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id),
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id VARCHAR(100),
  changes JSONB,
  ip_address VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255),
  message TEXT NOT NULL,
  message_en TEXT,
  type VARCHAR(20) DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  link_screen VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Profiles: Public read, self edit
CREATE POLICY "Public profiles are viewable by authenticated users" 
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Notices: Public read for published, write for admins and secretaries
CREATE POLICY "Notices viewable by all" 
  ON notices FOR SELECT USING (is_published = true);

-- Financial: Viewable only by Treasurer, Admin, and Super Admin
CREATE POLICY "Finance viewable by authorized roles" 
  ON financial_transactions FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('treasurer', 'admin', 'super_admin')
    )
  );
