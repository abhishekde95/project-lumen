-- Project Lumen: Supabase Schema with Authenticated Member RLS
-- Run this inside the Supabase SQL Editor when enabling private two-phone cloud sync.

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Postpartum Care',
  delivery_date DATE NOT NULL DEFAULT CURRENT_DATE,
  volume_unit TEXT NOT NULL DEFAULT 'oz',
  distance_unit TEXT NOT NULL DEFAULT 'mi',
  temp_unit TEXT NOT NULL DEFAULT 'F',
  weight_unit TEXT NOT NULL DEFAULT 'lbs',
  water_goal_ml INT NOT NULL DEFAULT 2957,
  walk_goal_mins INT NOT NULL DEFAULT 20,
  sleep_goal_hours NUMERIC NOT NULL DEFAULT 7,
  bp_check_times JSONB NOT NULL DEFAULT '["08:00","20:00"]'::jsonb,
  medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.health_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'bp',
      'medication',
      'water',
      'walk',
      'sleep',
      'pain',
      'temp',
      'weight',
      'bleeding',
      'mood',
      'symptom',
      'note'
    )
  ),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  systolic INT,
  diastolic INT,
  pulse INT,
  bp_arm TEXT,
  bp_posture TEXT,
  med_schedule_id TEXT,
  med_slot_time TEXT,
  med_name TEXT,
  med_dose TEXT,
  is_bp_med BOOLEAN,
  amount_ml NUMERIC,
  distance_km NUMERIC,
  steps INT,
  effort TEXT,
  sleep_quality TEXT,
  pain_score INT,
  pain_site TEXT,
  temp_c NUMERIC,
  weight_kg NUMERIC,
  bleeding_flow TEXT,
  has_clots BOOLEAN,
  mood_score INT,
  mood_tags JSONB,
  symptom_tags JSONB,
  is_warning_sign BOOLEAN,
  logged_by_name TEXT,
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'app',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Allowlist mapping each profile_id to authorized family/caregiver email addresses
CREATE TABLE IF NOT EXISTS public.profile_members (
  profile_id UUID NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (profile_id, email)
);

CREATE INDEX IF NOT EXISTS idx_health_events_profile_started
  ON public.health_events (profile_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_profile_members_email_lower
  ON public.profile_members (LOWER(email));

-- =============================================================================
-- STRICT ROW-LEVEL SECURITY (RLS)
-- Revokes all anonymous access so public visitors cannot read or modify data.
-- Only signed-in users listed in public.profile_members can access their profile_id.
-- =============================================================================

REVOKE ALL ON TABLE public.profiles, public.health_events, public.profile_members FROM anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles, public.health_events TO authenticated;
GRANT SELECT ON TABLE public.profile_members TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can read own memberships" ON public.profile_members;
DROP POLICY IF EXISTS "Members can manage assigned profiles" ON public.profiles;
DROP POLICY IF EXISTS "Members can manage assigned health_events" ON public.health_events;

CREATE POLICY "Members can read own memberships"
  ON public.profile_members FOR SELECT TO authenticated
  USING (LOWER(email) = LOWER(COALESCE(auth.jwt() ->> 'email', '')));

CREATE POLICY "Members can manage assigned profiles"
  ON public.profiles FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profile_members pm
      WHERE pm.profile_id = profiles.id
        AND LOWER(pm.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profile_members pm
      WHERE pm.profile_id = profiles.id
        AND LOWER(pm.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

CREATE POLICY "Members can manage assigned health_events"
  ON public.health_events FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profile_members pm
      WHERE pm.profile_id = health_events.profile_id
        AND LOWER(pm.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profile_members pm
      WHERE pm.profile_id = health_events.profile_id
        AND LOWER(pm.email) = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
    )
  );

-- Enable Realtime replication for instant updates across authenticated devices
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'health_events'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE health_events;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
  END IF;
END $$;

-- =============================================================================
-- REQUIRED ONE-TIME STEP: Authorize your email(s)!
-- Replace the profile_id (from Settings -> Shared Sync ID) and email(s) below,
-- then run this INSERT in the Supabase SQL Editor:
--
-- INSERT INTO public.profile_members (profile_id, email)
-- VALUES
--   ('YOUR-PROFILE-SYNC-UUID-HERE', 'mom@example.com'),
--   ('YOUR-PROFILE-SYNC-UUID-HERE', 'partner@example.com')
-- ON CONFLICT DO NOTHING;
-- =============================================================================
