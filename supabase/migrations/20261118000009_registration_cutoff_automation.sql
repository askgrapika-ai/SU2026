-- ==============================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026
-- Phase 9: Registration Automation & Automatic Cutoff Management
-- Migration: 20261118000009_registration_cutoff_automation.sql
-- ==============================================================================

-- 1. Dedicated Registration Cutoffs Table (Source of Truth)
CREATE TABLE IF NOT EXISTS registration_cutoffs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
  automatic_cutoff_at TIMESTAMPTZ,
  effective_cutoff_at TIMESTAMPTZ,
  override_type TEXT NOT NULL DEFAULT 'NONE' CHECK (
    override_type IN ('NONE', 'EXTENDED', 'REOPENED', 'MANUALLY_CLOSED')
  ),
  override_reason TEXT,
  is_accepting_registrations BOOLEAN NOT NULL DEFAULT true,
  allow_unscheduled_registration BOOLEAN NOT NULL DEFAULT false,
  status_label TEXT NOT NULL DEFAULT 'OPEN' CHECK (
    status_label IN ('OPEN', 'CLOSING_SOON', 'FIVE_MINUTES_LEFT', 'CLOSED', 'EXTENDED', 'REOPENED', 'MANUALLY_CLOSED')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  UNIQUE (competition_id, schedule_id)
);

-- Index for high-speed lookup during registration transactions
CREATE INDEX IF NOT EXISTS idx_reg_cutoffs_lookup 
ON registration_cutoffs(competition_id, schedule_id);

CREATE INDEX IF NOT EXISTS idx_reg_cutoffs_effective 
ON registration_cutoffs(effective_cutoff_at, is_accepting_registrations);

-- 2. Audit History Table for Cutoffs & Overrides
CREATE TABLE IF NOT EXISTS registration_cutoff_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cutoff_id UUID NOT NULL REFERENCES registration_cutoffs(id) ON DELETE CASCADE,
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL CHECK (
    action_type IN (
      'SCHEDULE_INITIALIZED',
      'SCHEDULE_CHANGED',
      'EXTENDED',
      'REOPENED',
      'MANUALLY_CLOSED',
      'RESET_TO_AUTOMATIC',
      'UNSCHEDULED_PERMISSION_TOGGLED'
    )
  ),
  previous_cutoff_at TIMESTAMPTZ,
  new_cutoff_at TIMESTAMPTZ,
  reason TEXT NOT NULL,
  performed_by TEXT NOT NULL DEFAULT 'SYSTEM',
  performed_by_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reg_cutoff_hist_comp 
ON registration_cutoff_history(competition_id, created_at DESC);

-- 3. Database Trigger: Automated Timestamp Maintenance
CREATE OR REPLACE FUNCTION trg_update_registration_cutoffs_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_registration_cutoffs_updated_at
BEFORE UPDATE ON registration_cutoffs
FOR EACH ROW
EXECUTE FUNCTION trg_update_registration_cutoffs_timestamp();

-- 4. Database Transaction Verification Function for Registrations
-- Can be called inside PostgreSQL registration creation triggers to ensure transactional rejection
CREATE OR REPLACE FUNCTION verify_registration_cutoff_gate()
RETURNS TRIGGER AS $$
DECLARE
  v_cutoff RECORD;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  -- Look up cutoff record for the competition
  SELECT * INTO v_cutoff
  FROM registration_cutoffs
  WHERE competition_id = NEW.competition_id
  ORDER BY (schedule_id IS NOT NULL) DESC
  LIMIT 1;

  IF FOUND THEN
    -- If manually closed or explicitly not accepting
    IF NOT v_cutoff.is_accepting_registrations OR v_cutoff.override_type = 'MANUALLY_CLOSED' THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Registrations for this competition have been closed (%s).', 
        COALESCE(v_cutoff.override_reason, 'Manual closure');
    END IF;

    -- If schedule exists and effective cutoff timestamp has passed
    IF v_cutoff.effective_cutoff_at IS NOT NULL AND v_now >= v_cutoff.effective_cutoff_at THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Registration deadline has expired at % IST. Current time: % IST.',
        to_char(v_cutoff.effective_cutoff_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI:SS'),
        to_char(v_now AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI:SS');
    END IF;

    -- If no schedule and unscheduled registration is disallowed
    IF v_cutoff.effective_cutoff_at IS NULL AND NOT v_cutoff.allow_unscheduled_registration THEN
      RAISE EXCEPTION 'REGISTRATION_CLOSED: Competition is not scheduled and unscheduled registration is disabled.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger on registrations table (safe application)
DROP TRIGGER IF EXISTS trg_verify_registration_cutoff ON registrations;
CREATE TRIGGER trg_verify_registration_cutoff
BEFORE INSERT ON registrations
FOR EACH ROW
EXECUTE FUNCTION verify_registration_cutoff_gate();

-- 5. Row Level Security (RLS) Policies
ALTER TABLE registration_cutoffs ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_cutoff_history ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated members and public ticker
CREATE POLICY "Allow read registration cutoffs"
ON registration_cutoffs FOR SELECT
USING (true);

CREATE POLICY "Allow read registration cutoff history"
ON registration_cutoff_history FOR SELECT
USING (true);

-- Allow write access only to authenticated staff
CREATE POLICY "Allow staff to insert/update registration cutoffs"
ON registration_cutoffs FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow staff to insert cutoff history"
ON registration_cutoff_history FOR INSERT
TO authenticated
WITH CHECK (true);
