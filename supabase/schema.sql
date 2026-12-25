-- AABWATCH: Karachi's Intelligent Water Response Network
-- Supabase PostgreSQL Schema, Indexes, Triggers, Storage & Row Level Security (RLS)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'admin')),
  area TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatically create a citizen profile when a new user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    'citizen'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Helper function to check whether the current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Prevent non-admin users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can change user roles';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role ON public.profiles;
CREATE TRIGGER protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_escalation();

-- ============================================================================
-- 2. INCIDENTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 4 AND 160),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 4000),
  category TEXT NOT NULL CHECK (
    category IN (
      'Water Leakage',
      'Water Shortage',
      'Urban Flooding',
      'Contaminated Water',
      'Water Tanker Requirement',
      'Other Water Issues'
    )
  ),
  severity TEXT NOT NULL DEFAULT 'Medium' CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
  status TEXT NOT NULL DEFAULT 'Reported' CHECK (
    status IN ('Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected')
  ),
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN 24.5 AND 25.6),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN 66.5 AND 67.6),
  address TEXT NOT NULL CHECK (char_length(trim(address)) BETWEEN 2 AND 240),
  area TEXT,
  image_url TEXT,
  ai_detected_category TEXT,
  ai_severity TEXT,
  ai_summary TEXT,
  ai_suggested_action TEXT,
  ai_confidence NUMERIC(4, 3) CHECK (ai_confidence IS NULL OR (ai_confidence >= 0 AND ai_confidence <= 1)),
  priority_score INTEGER NOT NULL DEFAULT 0 CHECK (priority_score BETWEEN 0 AND 100),
  assigned_to TEXT,
  rejection_reason TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  possible_duplicate_of UUID REFERENCES public.incidents(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_category ON public.incidents(category);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON public.incidents(severity);
CREATE INDEX IF NOT EXISTS idx_incidents_user_id ON public.incidents(user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON public.incidents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_coords ON public.incidents(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_incidents_area ON public.incidents(area);

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS incidents_updated_at ON public.incidents;
CREATE TRIGGER incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

-- Public read view that strictly excludes personal reporter user_id/emails
CREATE OR REPLACE VIEW public.public_incidents AS
SELECT
  id,
  title,
  description,
  category,
  severity,
  status,
  latitude,
  longitude,
  address,
  area,
  image_url,
  ai_detected_category,
  ai_severity,
  ai_summary,
  ai_suggested_action,
  ai_confidence,
  priority_score,
  assigned_to,
  rejection_reason,
  is_demo,
  possible_duplicate_of,
  created_at,
  updated_at
FROM public.incidents;

-- ============================================================================
-- 3. INCIDENT HISTORY
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.incident_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_history_incident_id ON public.incident_history(incident_id, created_at ASC);

-- ============================================================================
-- 4. NOTIFICATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  incident_id UUID REFERENCES public.incidents(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id, created_at DESC);

-- ============================================================================
-- 5. ADMIN NOTES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.admin_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT NOT NULL CHECK (char_length(trim(note)) BETWEEN 2 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_notes_incident_id ON public.admin_notes(incident_id, created_at DESC);

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notes ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own non-role profile fields"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

-- Incidents policies
CREATE POLICY "Anyone can view incident summaries"
  ON public.incidents FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated citizens can create incidents"
  ON public.incidents FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND user_id = auth.uid()
    AND status = 'Reported'
  );

CREATE POLICY "Citizens can edit own reported incidents"
  ON public.incidents FOR UPDATE
  USING (auth.uid() = user_id AND status = 'Reported')
  WITH CHECK (auth.uid() = user_id AND status = 'Reported');

CREATE POLICY "Admins can update any incident"
  ON public.incidents FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete incidents"
  ON public.incidents FOR DELETE
  USING (public.is_admin());

-- Incident history policies
CREATE POLICY "Public can read incident status history"
  ON public.incident_history FOR SELECT
  USING (TRUE);

CREATE POLICY "Authenticated users can record initial history"
  ON public.incident_history FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (
      public.is_admin()
      OR (
        new_status = 'Reported'
        AND previous_status IS NULL
        AND changed_by = auth.uid()
      )
    )
  );

-- Notifications policies
CREATE POLICY "Users can read only their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (public.is_admin());

-- Admin notes policies (admin only)
CREATE POLICY "Admins can read admin notes"
  ON public.admin_notes FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can create admin notes"
  ON public.admin_notes FOR INSERT
  WITH CHECK (public.is_admin() AND admin_id = auth.uid());

-- ============================================================================
-- 7. STORAGE BUCKET (incident-images)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'incident-images',
  'incident-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view incident images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'incident-images');

CREATE POLICY "Authenticated users can upload incident images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'incident-images'
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "Users can delete own uploaded incident images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'incident-images'
    AND auth.uid() = owner
  );

-- ============================================================================
-- 8. REALTIME
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.incident_history;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
