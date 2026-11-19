-- ====================================================================
-- Bharatiya Samskruti Utsav 2026 (భారతీయ సంస్కృతి ఉత్సవ్ - 2026)
-- Migration: 20261118000012_live_competition_management.sql
-- Module: Phase 12 — Live Competition Management System
-- Description: Database schema for session-level live execution tracking,
--              pause intervals, immutable status history, and venue live status.
-- ====================================================================

-- 1. Session Execution Master Table (Tracks Live State per Schedule Slot)
CREATE TABLE IF NOT EXISTS session_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id UUID NOT NULL REFERENCES competition_schedules(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    venue_id UUID REFERENCES custom_venues(id) ON DELETE SET NULL,
    event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN (
        'NOT_SCHEDULED',
        'SCHEDULED',
        'REGISTRATION_OPEN',
        'CLOSING_SOON',
        'REGISTRATION_CLOSED',
        'STARTING_SOON',
        'LIVE',
        'PAUSED',
        'COMPLETED',
        'CANCELLED'
    )),
    
    -- Actual Execution Timestamps
    actual_start_at TIMESTAMPTZ,
    actual_completed_at TIMESTAMPTZ,
    
    -- Cancellation Tracking
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    cancelled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    cancelled_by_name VARCHAR(100),
    
    -- Pause State Tracking
    current_pause_started_at TIMESTAMPTZ,
    current_pause_reason TEXT,
    current_pause_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    current_pause_by_name VARCHAR(100),
    total_paused_seconds INT NOT NULL DEFAULT 0,
    
    -- Attribution & Sign-offs
    started_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    started_by_name VARCHAR(100),
    completed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    completed_by_name VARCHAR(100),
    last_action_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    last_action_by_name VARCHAR(100),
    last_action_at TIMESTAMPTZ DEFAULT NOW(),
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_session_execution UNIQUE (schedule_id)
);

-- 2. Competition Pause Intervals Table (Detailed Interval Log for Accurate Net Duration)
CREATE TABLE IF NOT EXISTS competition_pause_intervals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_execution_id UUID NOT NULL REFERENCES session_executions(id) ON DELETE CASCADE,
    schedule_id UUID NOT NULL REFERENCES competition_schedules(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    paused_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paused_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    paused_by_name VARCHAR(100),
    resumed_at TIMESTAMPTZ,
    resumed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    resumed_by_name VARCHAR(100),
    reason TEXT NOT NULL,
    duration_seconds INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Competition Status History Table (Immutable Audit Ledger)
CREATE TABLE IF NOT EXISTS competition_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    competition_code VARCHAR(50) NOT NULL,
    competition_name_english VARCHAR(255) NOT NULL,
    schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
    schedule_code VARCHAR(50),
    venue_id UUID REFERENCES custom_venues(id) ON DELETE SET NULL,
    venue_name VARCHAR(255),
    previous_status VARCHAR(30) NOT NULL,
    new_status VARCHAR(30) NOT NULL,
    action VARCHAR(50) NOT NULL,
    reason TEXT,
    performed_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    performed_by_name VARCHAR(100) NOT NULL,
    is_system_action BOOLEAN NOT NULL DEFAULT FALSE,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. High-Performance Indexes
CREATE INDEX IF NOT EXISTS idx_session_executions_comp ON session_executions(competition_id);
CREATE INDEX IF NOT EXISTS idx_session_executions_venue ON session_executions(venue_id);
CREATE INDEX IF NOT EXISTS idx_session_executions_status ON session_executions(status);
CREATE INDEX IF NOT EXISTS idx_session_executions_day ON session_executions(event_day);
CREATE INDEX IF NOT EXISTS idx_pause_intervals_session ON competition_pause_intervals(session_execution_id);
CREATE INDEX IF NOT EXISTS idx_competition_status_history_schedule ON competition_status_history(schedule_id);
CREATE INDEX IF NOT EXISTS idx_competition_status_history_comp ON competition_status_history(competition_id);
CREATE INDEX IF NOT EXISTS idx_competition_status_history_time ON competition_status_history(performed_at DESC);

-- 5. Auto-update Trigger for session_executions
CREATE OR REPLACE FUNCTION update_session_executions_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_session_executions_updated_at ON session_executions;
CREATE TRIGGER trg_session_executions_updated_at
    BEFORE UPDATE ON session_executions
    FOR EACH ROW
    EXECUTE FUNCTION update_session_executions_timestamp();

-- 6. Row Level Security Policies
ALTER TABLE session_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_pause_intervals ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_status_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read on session_executions"
    ON session_executions FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow authorized management on session_executions"
    ON session_executions FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow authenticated read on competition_pause_intervals"
    ON competition_pause_intervals FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow authorized write on competition_pause_intervals"
    ON competition_pause_intervals FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow authenticated read on competition_status_history"
    ON competition_status_history FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow insert only on competition_status_history"
    ON competition_status_history FOR INSERT
    TO authenticated
    WITH CHECK (true);
