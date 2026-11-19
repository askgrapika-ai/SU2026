-- ==============================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — SUPABASE DATABASE MIGRATION
-- Migration: 20261118000013_live_information_display.sql
-- Module: Phase 13 — Live Information Display & Screen Broadcasting
-- Description: Display settings, announcement management, and secure public views.
-- ==============================================================================

-- 1. Sequence for Announcement IDs
CREATE SEQUENCE IF NOT EXISTS announcement_seq_2026 START WITH 1 INCREMENT BY 1;

-- 2. Display Settings Table
CREATE TABLE IF NOT EXISTS public.display_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  active_event_day SMALLINT NOT NULL DEFAULT 1 CHECK (active_event_day IN (1, 2, 3)),
  schedule_rotation_seconds INTEGER NOT NULL DEFAULT 20 CHECK (schedule_rotation_seconds >= 5 AND schedule_rotation_seconds <= 120),
  show_upcoming BOOLEAN NOT NULL DEFAULT TRUE,
  show_live BOOLEAN NOT NULL DEFAULT TRUE,
  show_completed BOOLEAN NOT NULL DEFAULT FALSE,
  show_announcements BOOLEAN NOT NULL DEFAULT TRUE,
  announcement_speed TEXT NOT NULL DEFAULT 'normal' CHECK (announcement_speed IN ('slow', 'normal', 'fast')),
  maintenance_message TEXT NOT NULL DEFAULT 'భారతీయ సంస్కృతి ఉత్సవ్ 2026 ప్రత్యక్ష ప్రసార వివరాలు త్వరలో పునఃప్రారంభించబడతాయి.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_by TEXT DEFAULT 'system'
);

-- Seed default display settings row
INSERT INTO public.display_settings (
  id, is_enabled, active_event_day, schedule_rotation_seconds,
  show_upcoming, show_live, show_completed, show_announcements, announcement_speed
) VALUES (
  'default', TRUE, 1, 20, TRUE, TRUE, FALSE, TRUE, 'normal'
) ON CONFLICT (id) DO NOTHING;

-- 3. Announcements Table
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY,
  announcement_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'IMPORTANT', 'URGENT')),
  display_start TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  display_end TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index for announcements
CREATE INDEX IF NOT EXISTS idx_announcements_status_dates
  ON public.announcements (status, display_start, display_end);

-- 4. Secure Public Live Display View
-- Exposes ONLY public competition, venue, timing, and execution data
-- Strictly excludes student names, phones, registration records, and private data
CREATE OR REPLACE VIEW public.v_public_live_display AS
SELECT
  cs.id AS schedule_id,
  cs.schedule_code,
  cs.event_day,
  cs.start_time AS scheduled_start_time,
  cs.end_time AS scheduled_end_time,
  cs.session AS session_name,
  c.id AS competition_id,
  c.competition_code,
  c.name_telugu AS competition_name_telugu,
  c.name_english AS competition_name_english,
  c.participation_format,
  v.id AS venue_id,
  v.venue_code,
  v.venue_name,
  COALESCE(se.status, 'SCHEDULED') AS execution_status,
  se.actual_start_at,
  se.actual_completed_at,
  COALESCE(se.total_paused_seconds, 0) AS total_paused_seconds,
  se.current_pause_started_at,
  se.current_pause_reason,
  COALESCE(rc.status_label, 'OPEN') AS registration_status,
  rc.effective_cutoff_at
FROM public.competition_schedules cs
JOIN public.competitions c ON cs.competition_id = c.id
LEFT JOIN public.venues v ON cs.venue_id = v.id
LEFT JOIN public.session_executions se ON cs.id = se.schedule_id
LEFT JOIN public.registration_cutoffs rc ON cs.id = rc.schedule_id;

-- 5. Row Level Security (RLS)
ALTER TABLE public.display_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- Display Settings Policies
CREATE POLICY "Public read display settings"
  ON public.display_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins update display settings"
  ON public.display_settings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Announcements Policies
CREATE POLICY "Public read active published announcements"
  ON public.announcements FOR SELECT
  USING (
    status = 'PUBLISHED'
    AND timezone('utc'::text, now()) >= display_start
    AND timezone('utc'::text, now()) <= display_end
  );

CREATE POLICY "Authenticated users view all announcements"
  ON public.announcements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins insert announcements"
  ON public.announcements FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins update announcements"
  ON public.announcements FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admins delete announcements"
  ON public.announcements FOR DELETE
  TO authenticated
  USING (true);
