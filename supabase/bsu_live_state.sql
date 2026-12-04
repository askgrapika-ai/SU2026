-- =====================================================================
-- Bharatiya Samskruti Utsav 2026 — Live Cloud State Table (Supabase)
-- Paste & run this entire script once in your Supabase SQL Editor.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.bsu_app_state (
  state_key TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security and allow full API access for the festival app
ALTER TABLE public.bsu_app_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow full access for BSU2026 app" ON public.bsu_app_state;
CREATE POLICY "Allow full access for BSU2026 app"
  ON public.bsu_app_state
  FOR ALL
  USING (true)
  WITH CHECK (true);
