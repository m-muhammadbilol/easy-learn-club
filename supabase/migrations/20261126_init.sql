-- ==============================================================================
-- EASY LEARN CLUB — SUPABASE POSTGRESQL SCHEMA & ATOMIC CONCURRENCY ENGINE
-- Version: 2.0
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles Table (Superadmin / Admin)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE, -- References auth.users(id) if Supabase Auth is active
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Activities Catalog
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_uz TEXT NOT NULL,
  title_en TEXT NOT NULL,
  description_uz TEXT NOT NULL,
  description_en TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'conversation', 'debate', 'public_speaking',
    'group_discussion', 'vocabulary', 'fluency', 'speaking_games'
  )),
  default_format TEXT NOT NULL CHECK (default_format IN ('online', 'offline')),
  target_level TEXT NOT NULL CHECK (target_level IN (
    'beginner', 'elementary', 'pre_intermediate',
    'intermediate', 'upper_intermediate', 'advanced'
  )),
  duration_minutes INT NOT NULL DEFAULT 90,
  icon_name TEXT NOT NULL DEFAULT 'MessageSquare',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Sessions Table (With Concurrency & Capacity Constraints)
CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  title_uz TEXT NOT NULL,
  title_en TEXT NOT NULL,
  format TEXT NOT NULL CHECK (format IN ('online', 'offline')),
  level TEXT NOT NULL CHECK (level IN (
    'beginner', 'elementary', 'pre_intermediate',
    'intermediate', 'upper_intermediate', 'advanced'
  )),
  session_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 90,
  location_or_link TEXT NOT NULL,
  total_capacity INT NOT NULL CHECK (total_capacity > 0),
  reserved_capacity INT NOT NULL DEFAULT 0 CHECK (reserved_capacity >= 0 AND reserved_capacity <= total_capacity),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Computed / View Helper or Function for available_capacity
CREATE OR REPLACE FUNCTION get_available_capacity(s public.sessions)
RETURNS INT AS $$
  SELECT s.total_capacity - s.reserved_capacity;
$$ LANGUAGE sql STABLE;

-- 4. Applications Table
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE RESTRICT,
  student_name TEXT NOT NULL,
  student_age INT NOT NULL CHECK (student_age >= 10 AND student_age <= 100),
  student_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  contact_status TEXT NOT NULL DEFAULT 'not_contacted' CHECK (contact_status IN (
    'not_contacted', 'contacted_successful', 'contacted_unreachable', 'follow_up_needed'
  )),
  internal_notes TEXT,
  seat_released BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Admin Activity Audit Logs
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for lightning-fast queries & race condition locking
CREATE INDEX IF NOT EXISTS idx_sessions_date_status ON public.sessions (session_date, status);
CREATE INDEX IF NOT EXISTS idx_applications_session_id ON public.applications (session_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications (status);
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON public.applications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_activity_logs (created_at DESC);

-- ==============================================================================
-- CRITICAL ATOMIC STORED PROCEDURES (Zero-Overbooking Guarantee)
-- ==============================================================================

-- Stored Procedure: Reserve Seat Atomically
CREATE OR REPLACE FUNCTION public.reserve_session_seat(
  p_session_id UUID,
  p_student_name TEXT,
  p_student_age INT,
  p_student_phone TEXT
)
RETURNS UUID AS $$
DECLARE
  v_session RECORD;
  v_application_id UUID;
BEGIN
  -- 1. Lock the session row with SELECT FOR UPDATE to prevent race conditions
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found';
  END IF;

  IF v_session.status <> 'open' THEN
    RAISE EXCEPTION 'Session is not open for registration';
  END IF;

  -- 2. Verify capacity atomically
  IF v_session.reserved_capacity >= v_session.total_capacity THEN
    -- Mark status as full if not already
    UPDATE public.sessions
    SET status = 'full', updated_at = NOW()
    WHERE id = p_session_id;

    RAISE EXCEPTION 'CAPACITY_FULL: No seats remaining for this session';
  END IF;

  -- 3. Atomically increment reserved capacity
  UPDATE public.sessions
  SET 
    reserved_capacity = reserved_capacity + 1,
    status = CASE 
      WHEN reserved_capacity + 1 >= total_capacity THEN 'full'
      ELSE 'open'
    END,
    updated_at = NOW()
  WHERE id = p_session_id;

  -- 4. Create the application with 'pending' status
  INSERT INTO public.applications (
    session_id,
    student_name,
    student_age,
    student_phone,
    status,
    contact_status
  ) VALUES (
    p_session_id,
    p_student_name,
    p_student_age,
    p_student_phone,
    'pending',
    'not_contacted'
  ) RETURNING id INTO v_application_id;

  RETURN v_application_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Stored Procedure: Reject Application & Atomically Release Seat (Once and only once)
CREATE OR REPLACE FUNCTION public.reject_application_and_release_seat(
  p_application_id UUID,
  p_admin_id TEXT,
  p_admin_email TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
  v_app RECORD;
  v_session RECORD;
BEGIN
  -- 1. Lock application row
  SELECT * INTO v_app
  FROM public.applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  IF v_app.status = 'rejected' AND v_app.seat_released = TRUE THEN
    -- Already rejected and seat released, do nothing
    RETURN TRUE;
  END IF;

  -- 2. Lock session row
  SELECT * INTO v_session
  FROM public.sessions
  WHERE id = v_app.session_id
  FOR UPDATE;

  -- 3. Release seat if not released yet
  IF NOT v_app.seat_released THEN
    UPDATE public.sessions
    SET 
      reserved_capacity = GREATEST(0, reserved_capacity - 1),
      status = 'open', -- opened up a slot
      updated_at = NOW()
    WHERE id = v_app.session_id;
  END IF;

  -- 4. Mark application as rejected and seat released
  UPDATE public.applications
  SET 
    status = 'rejected',
    seat_released = TRUE,
    internal_notes = COALESCE(p_notes, internal_notes),
    updated_at = NOW()
  WHERE id = p_application_id;

  -- 5. Write audit log
  INSERT INTO public.admin_activity_logs (
    admin_id, admin_email, action, entity_type, entity_id, details
  ) VALUES (
    p_admin_id,
    p_admin_email,
    'REJECT_APPLICATION_RELEASE_SEAT',
    'application',
    p_application_id::text,
    jsonb_build_object('session_id', v_app.session_id, 'notes', p_notes)
  );

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;

-- Public can view active activities and sessions
CREATE POLICY "Public can view active activities"
  ON public.activities FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "Public can view non-cancelled sessions"
  ON public.sessions FOR SELECT
  USING (status <> 'cancelled');

-- Public can submit applications (via RPC or restricted insert)
CREATE POLICY "Public can insert applications"
  ON public.applications FOR INSERT
  WITH CHECK (status = 'pending');

-- Admins full access
CREATE POLICY "Admins have full access to activities"
  ON public.activities FOR ALL
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins have full access to sessions"
  ON public.sessions FOR ALL
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins have full access to applications"
  ON public.applications FOR ALL
  TO authenticated
  USING (TRUE);

CREATE POLICY "Admins have full access to logs"
  ON public.admin_activity_logs FOR ALL
  TO authenticated
  USING (TRUE);
