-- ====================================================================
-- KANCHANA RENAISSANCE CLUB (কাঞ্চনা রেনেসাঁ ক্লাব)
-- PRODUCTION RELATIONAL DATABASE SCHEMA & SECURITY POLICIES FOR SUPABASE
-- ====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM (
    'guest',
    'member',
    'committee_member',
    'treasurer',
    'secretary',
    'admin',
    'super_admin'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE member_status AS ENUM (
    'Pending',
    'Active',
    'Rejected',
    'Suspended',
    'Former'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE notice_priority AS ENUM (
    'urgent',
    'important',
    'general',
    'meeting',
    'event'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE event_status AS ENUM (
    'upcoming',
    'ongoing',
    'completed',
    'cancelled'
  );
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. HELPER SECURITY FUNCTIONS
-- Check if current authenticated user has one of the specified roles
CREATE OR REPLACE FUNCTION auth_has_role(VARIADIC allowed_roles app_role[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = ANY(allowed_roles)
    AND status = 'Active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. PROFILES & MEMBERS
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

-- Privilege escalation protection trigger
CREATE OR REPLACE FUNCTION protect_profile_privileges()
RETURNS TRIGGER AS $$
BEGIN
  -- If role or status changed
  IF (NEW.role IS DISTINCT FROM OLD.role) OR (NEW.status IS DISTINCT FROM OLD.status) THEN
    -- Only admin or super_admin can alter roles or membership statuses
    IF NOT auth_has_role('admin', 'super_admin') THEN
      RAISE EXCEPTION 'Unauthorized: Only club administrators can approve members or alter roles.';
    END IF;
  END IF;

  -- Self-approval protection: an applicant or member cannot approve their own application
  IF (NEW.status = 'Active' AND OLD.status = 'Pending') AND (auth.uid() = NEW.id) THEN
    RAISE EXCEPTION 'Security violation: Members cannot approve their own membership status.';
  END IF;

  NEW.updated_at = NOW();
  NEW.updated_by = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_protect_profile_privileges ON profiles;
CREATE TRIGGER trg_protect_profile_privileges
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION protect_profile_privileges();

-- 4. MEMBER VERIFICATIONS (Approval Workflow)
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

-- 5. COMMITTEES & TERMS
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

-- 6. COMMITTEE MEMBERS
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

-- 7. NOTICES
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

-- 8. EVENTS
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

-- 9. EVENT PARTICIPANTS (RSVP)
CREATE TABLE IF NOT EXISTS event_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ DEFAULT NOW(),
  attended BOOLEAN DEFAULT false,
  UNIQUE(event_id, profile_id)
);

-- 10. SPORTS COMPETITIONS & RESULTS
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

-- 11. ALBUMS & PHOTOS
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

-- 12. MEETINGS & MINUTES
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

-- 13. FINANCIAL CATEGORIES & TRANSACTIONS (Role Restricted)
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

-- 14. ACTIVITIES (Community & Social Service)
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

-- 15. DOCUMENTS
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

-- 16. AUDIT LOGS & NOTIFICATIONS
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
-- PERFORMANCE INDEXES
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_member_id ON profiles(member_id);
CREATE INDEX IF NOT EXISTS idx_profiles_mobile ON profiles(mobile);
CREATE INDEX IF NOT EXISTS idx_notices_published ON notices(is_published, category);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_event_participants_lookup ON event_participants(event_id, profile_id);
CREATE INDEX IF NOT EXISTS idx_committee_members_rel ON committee_members(committee_id, profile_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_date ON financial_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(activity_date);
CREATE INDEX IF NOT EXISTS idx_photos_album ON photos(album_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

-- ====================================================================
-- SCHEMA ROLES & PERMISSIONS (CRITICAL FOR SUPABASE CLIENT ACCESS)
-- ====================================================================
-- Grant schema usage and table privileges to anon, authenticated, and service_role
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;

-- Ensure future tables and sequences automatically inherit permissions
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON ROUTINES TO anon, authenticated, service_role;

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES (IDEMPOTENT)
-- ====================================================================

-- 1. PROFILES
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by all users" ON profiles;
DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON profiles;
CREATE POLICY "Profiles are viewable by all users"
  ON profiles FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can insert initial pending profile" ON profiles;
CREATE POLICY "Users can insert initial pending profile"
  ON profiles FOR INSERT TO anon, authenticated
  WITH CHECK (
    (auth.uid() = id AND role = 'guest' AND status = 'Pending')
    OR (auth.uid() IS NULL AND role = 'guest' AND status = 'Pending')
    OR auth_has_role('admin', 'super_admin')
  );

DROP POLICY IF EXISTS "Users can update own contact details" ON profiles;
CREATE POLICY "Users can update own contact details"
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE TO authenticated
  USING (auth_has_role('admin', 'super_admin'));

-- 2. MEMBER VERIFICATIONS
ALTER TABLE member_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own verifications or admin views all" ON member_verifications;
CREATE POLICY "Users view own verifications or admin views all"
  ON member_verifications FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR auth_has_role('admin', 'super_admin'));

DROP POLICY IF EXISTS "Only admins insert or update verifications" ON member_verifications;
CREATE POLICY "Only admins insert or update verifications"
  ON member_verifications FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin'))
  WITH CHECK (auth_has_role('admin', 'super_admin'));

-- 3. NOTICES
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Published notices viewable by all" ON notices;
DROP POLICY IF EXISTS "Published notices viewable by all, all viewable by staff" ON notices;
CREATE POLICY "Published notices viewable by all"
  ON notices FOR SELECT TO anon, authenticated
  USING (is_published = true OR auth_has_role('admin', 'super_admin', 'secretary'));

DROP POLICY IF EXISTS "Staff can manage notices" ON notices;
CREATE POLICY "Staff can manage notices"
  ON notices FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 4. EVENTS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Events viewable by everyone" ON events;
DROP POLICY IF EXISTS "Events viewable by authenticated users" ON events;
CREATE POLICY "Events viewable by everyone"
  ON events FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Staff can manage events" ON events;
CREATE POLICY "Staff can manage events"
  ON events FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 5. EVENT PARTICIPANTS
ALTER TABLE event_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Event participants viewable by authenticated users" ON event_participants;
CREATE POLICY "Event participants viewable by authenticated users"
  ON event_participants FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users can register own participation" ON event_participants;
CREATE POLICY "Users can register own participation"
  ON event_participants FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid());

DROP POLICY IF EXISTS "Users can cancel own RSVP or admin can manage" ON event_participants;
CREATE POLICY "Users can cancel own RSVP or admin can manage"
  ON event_participants FOR DELETE TO authenticated
  USING (profile_id = auth.uid() OR auth_has_role('admin', 'super_admin'));

-- 6. COMMITTEES & COMMITTEE MEMBERS
ALTER TABLE committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Committees viewable by all" ON committees;
CREATE POLICY "Committees viewable by all"
  ON committees FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Committee members viewable by all" ON committee_members;
CREATE POLICY "Committee members viewable by all"
  ON committee_members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can manage committees" ON committees;
CREATE POLICY "Admins can manage committees"
  ON committees FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin'))
  WITH CHECK (auth_has_role('admin', 'super_admin'));

DROP POLICY IF EXISTS "Admins can manage committee members" ON committee_members;
CREATE POLICY "Admins can manage committee members"
  ON committee_members FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin'))
  WITH CHECK (auth_has_role('admin', 'super_admin'));

-- 7. SPORTS
ALTER TABLE sports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Sports viewable by all" ON sports;
CREATE POLICY "Sports viewable by all"
  ON sports FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can manage sports records" ON sports;
CREATE POLICY "Admins can manage sports records"
  ON sports FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin'))
  WITH CHECK (auth_has_role('admin', 'super_admin'));

-- 8. ALBUMS & PHOTOS
ALTER TABLE albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE photos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Albums viewable by all" ON albums;
CREATE POLICY "Albums viewable by all"
  ON albums FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Photos viewable by all" ON photos;
CREATE POLICY "Photos viewable by all"
  ON photos FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Staff can manage albums" ON albums;
CREATE POLICY "Staff can manage albums"
  ON albums FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

DROP POLICY IF EXISTS "Staff can manage photos" ON photos;
CREATE POLICY "Staff can manage photos"
  ON photos FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 9. MEETINGS
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Meetings viewable by active members" ON meetings;
CREATE POLICY "Meetings viewable by active members"
  ON meetings FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND status = 'Active'));

DROP POLICY IF EXISTS "Staff can manage meetings" ON meetings;
CREATE POLICY "Staff can manage meetings"
  ON meetings FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 10. FINANCIAL RECORDS (STRICTLY ROLE RESTRICTED)
ALTER TABLE financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Finance categories viewable by staff" ON financial_categories;
CREATE POLICY "Finance categories viewable by staff"
  ON financial_categories FOR SELECT TO authenticated
  USING (auth_has_role('treasurer', 'admin', 'super_admin'));

DROP POLICY IF EXISTS "Finance ledger accessible STRICTLY by authorized roles" ON financial_transactions;
CREATE POLICY "Finance ledger accessible STRICTLY by authorized roles"
  ON financial_transactions FOR ALL TO authenticated
  USING (auth_has_role('treasurer', 'admin', 'super_admin'))
  WITH CHECK (auth_has_role('treasurer', 'admin', 'super_admin'));

-- 11. ACTIVITIES
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Activities viewable by all" ON activities;
CREATE POLICY "Activities viewable by all"
  ON activities FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Staff can manage activities" ON activities;
CREATE POLICY "Staff can manage activities"
  ON activities FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 12. DOCUMENTS
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Documents viewable by active members" ON documents;
CREATE POLICY "Documents viewable by active members"
  ON documents FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND status = 'Active'));

DROP POLICY IF EXISTS "Staff can manage documents" ON documents;
CREATE POLICY "Staff can manage documents"
  ON documents FOR ALL TO authenticated
  USING (auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (auth_has_role('admin', 'super_admin', 'secretary'));

-- 13. NOTIFICATIONS & AUDIT LOGS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view and manage their own notifications" ON notifications;
CREATE POLICY "Users view and manage their own notifications"
  ON notifications FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
CREATE POLICY "Admins can view audit logs"
  ON audit_logs FOR SELECT TO authenticated
  USING (auth_has_role('admin', 'super_admin'));

-- ====================================================================
-- STORAGE BUCKETS & POLICIES
-- ====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('avatars', 'avatars', true),
  ('gallery', 'gallery', true),
  ('documents', 'documents', false),
  ('receipts', 'receipts', false)
ON CONFLICT (id) DO NOTHING;

-- Avatars: Public read, authenticated users can upload their own avatar
DROP POLICY IF EXISTS "Public avatar read" ON storage.objects;
CREATE POLICY "Public avatar read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Authenticated user upload own avatar" ON storage.objects;
CREATE POLICY "Authenticated user upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "Authenticated user update own avatar" ON storage.objects;
CREATE POLICY "Authenticated user update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Gallery: Public read, staff can upload/delete
DROP POLICY IF EXISTS "Public gallery read" ON storage.objects;
CREATE POLICY "Public gallery read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS "Staff manage gallery" ON storage.objects;
CREATE POLICY "Staff manage gallery"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'gallery' AND auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (bucket_id = 'gallery' AND auth_has_role('admin', 'super_admin', 'secretary'));

-- Documents: Active members read, staff can manage
DROP POLICY IF EXISTS "Active members read documents" ON storage.objects;
CREATE POLICY "Active members read documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documents' AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND status = 'Active'));

DROP POLICY IF EXISTS "Staff manage documents" ON storage.objects;
CREATE POLICY "Staff manage documents"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'documents' AND auth_has_role('admin', 'super_admin', 'secretary'))
  WITH CHECK (bucket_id = 'documents' AND auth_has_role('admin', 'super_admin', 'secretary'));

-- Receipts: Finance staff (treasurer, admin, super_admin) only
DROP POLICY IF EXISTS "Finance staff view receipts" ON storage.objects;
CREATE POLICY "Finance staff view receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'receipts' AND auth_has_role('treasurer', 'admin', 'super_admin'));

DROP POLICY IF EXISTS "Finance staff manage receipts" ON storage.objects;
CREATE POLICY "Finance staff manage receipts"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'receipts' AND auth_has_role('treasurer', 'admin', 'super_admin'))
  WITH CHECK (bucket_id = 'receipts' AND auth_has_role('treasurer', 'admin', 'super_admin'));

-- ====================================================================
-- AUTOMATIC NEW USER INITIALIZATION TRIGGER
-- Initializes every auth signup safely as 'Pending' status and 'guest' role
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    member_id,
    full_name,
    full_name_en,
    email,
    mobile,
    role,
    status
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'member_id', 'CRK-' || LPAD(FLOOR(RANDOM() * 900 + 100)::TEXT, 3, '0')),
    COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name_en', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'mobile', ''),
    'guest'::app_role,
    'Pending'::member_status
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

