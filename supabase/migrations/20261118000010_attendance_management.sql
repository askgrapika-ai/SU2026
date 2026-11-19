-- ====================================================================
-- Bharatiya Samskruti Utsav 2026 (భారతీయ సంస్కృతి ఉత్సవ్ - 2026)
-- Migration: 20261118000010_attendance_management.sql
-- Module: Phase 10 — Attendance Management System
-- Description: Database schema for student, team, and teacher attendance,
--              status tracking, audit history, and reporting views.
-- ====================================================================

-- 1. Student Attendance Table (Individual Participants)
CREATE TABLE IF NOT EXISTS student_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
    venue_id UUID REFERENCES custom_venues(id) ON DELETE SET NULL,
    event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_MARKED' CHECK (status IN ('NOT_MARKED', 'PRESENT', 'ABSENT')),
    check_in_time TIMESTAMPTZ,
    notes TEXT,
    marked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    marked_by_name VARCHAR(100),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_student_attendance UNIQUE (registration_id, student_id, schedule_id)
);

-- 2. Team Attendance Master Table (Group Overview)
CREATE TABLE IF NOT EXISTS team_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
    team_id UUID NOT NULL REFERENCES registration_teams(id) ON DELETE CASCADE,
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
    venue_id UUID REFERENCES custom_venues(id) ON DELETE SET NULL,
    event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
    summary_status VARCHAR(20) NOT NULL DEFAULT 'NOT_MARKED' CHECK (summary_status IN ('NOT_MARKED', 'PRESENT', 'ABSENT', 'PARTIALLY_PRESENT')),
    total_members INT NOT NULL DEFAULT 0,
    present_members INT NOT NULL DEFAULT 0,
    absent_members INT NOT NULL DEFAULT 0,
    notes TEXT,
    marked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    marked_by_name VARCHAR(100),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_team_attendance UNIQUE (team_id, schedule_id)
);

-- 3. Team Member Individual Attendance Table
CREATE TABLE IF NOT EXISTS team_member_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_attendance_id UUID NOT NULL REFERENCES team_attendance(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_MARKED' CHECK (status IN ('NOT_MARKED', 'PRESENT', 'ABSENT')),
    check_in_time TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_team_member_attendance UNIQUE (team_attendance_id, student_id)
);

-- 4. Teacher Attendance Table
CREATE TABLE IF NOT EXISTS teacher_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    competition_id UUID REFERENCES competitions(id) ON DELETE SET NULL,
    schedule_id UUID REFERENCES competition_schedules(id) ON DELETE SET NULL,
    venue_id UUID REFERENCES custom_venues(id) ON DELETE SET NULL,
    event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
    duty_role VARCHAR(100) NOT NULL DEFAULT 'GENERAL_DUTY',
    status VARCHAR(20) NOT NULL DEFAULT 'NOT_MARKED' CHECK (status IN ('NOT_MARKED', 'PRESENT', 'ABSENT')),
    check_in_time TIMESTAMPTZ,
    notes TEXT,
    marked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    marked_by_name VARCHAR(100),
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_by_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_teacher_attendance UNIQUE (teacher_id, schedule_id)
);

-- 5. Attendance Audit History Ledger Table
CREATE TABLE IF NOT EXISTS attendance_audit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_type VARCHAR(20) NOT NULL CHECK (attendance_type IN ('STUDENT', 'TEAM_MEMBER', 'TEACHER')),
    record_id UUID NOT NULL,
    participant_id UUID NOT NULL,
    participant_code VARCHAR(50),
    participant_name VARCHAR(150) NOT NULL,
    competition_name VARCHAR(150),
    schedule_code VARCHAR(50),
    previous_status VARCHAR(20) NOT NULL,
    new_status VARCHAR(20) NOT NULL,
    reason TEXT NOT NULL,
    corrected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    corrected_by_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_student_att_comp ON student_attendance(competition_id, status);
CREATE INDEX IF NOT EXISTS idx_student_att_sched ON student_attendance(schedule_id);
CREATE INDEX IF NOT EXISTS idx_student_att_student ON student_attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_student_att_day ON student_attendance(event_day);

CREATE INDEX IF NOT EXISTS idx_team_att_comp ON team_attendance(competition_id, summary_status);
CREATE INDEX IF NOT EXISTS idx_team_att_sched ON team_attendance(schedule_id);
CREATE INDEX IF NOT EXISTS idx_team_att_team ON team_attendance(team_id);
CREATE INDEX IF NOT EXISTS idx_team_member_att ON team_member_attendance(team_attendance_id, student_id);

CREATE INDEX IF NOT EXISTS idx_teacher_att_teacher ON teacher_attendance(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_att_sched ON teacher_attendance(schedule_id);
CREATE INDEX IF NOT EXISTS idx_teacher_att_comp ON teacher_attendance(competition_id);

CREATE INDEX IF NOT EXISTS idx_att_audit_record ON attendance_audit_history(record_id);
CREATE INDEX IF NOT EXISTS idx_att_audit_type ON attendance_audit_history(attendance_type, created_at DESC);

-- 7. Updated At Trigger Function
CREATE OR REPLACE FUNCTION update_attendance_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_student_attendance_updated_at ON student_attendance;
CREATE TRIGGER trg_student_attendance_updated_at
    BEFORE UPDATE ON student_attendance
    FOR EACH ROW
    EXECUTE FUNCTION update_attendance_timestamp();

DROP TRIGGER IF EXISTS trg_team_attendance_updated_at ON team_attendance;
CREATE TRIGGER trg_team_attendance_updated_at
    BEFORE UPDATE ON team_attendance
    FOR EACH ROW
    EXECUTE FUNCTION update_attendance_timestamp();

DROP TRIGGER IF EXISTS trg_team_member_attendance_updated_at ON team_member_attendance;
CREATE TRIGGER trg_team_member_attendance_updated_at
    BEFORE UPDATE ON team_member_attendance
    FOR EACH ROW
    EXECUTE FUNCTION update_attendance_timestamp();

DROP TRIGGER IF EXISTS trg_teacher_attendance_updated_at ON teacher_attendance;
CREATE TRIGGER trg_teacher_attendance_updated_at
    BEFORE UPDATE ON teacher_attendance
    FOR EACH ROW
    EXECUTE FUNCTION update_attendance_timestamp();

-- 8. Row Level Security (RLS)
ALTER TABLE student_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_member_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_audit_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read attendance"
    ON student_attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated write attendance"
    ON student_attendance FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read team attendance"
    ON team_attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated write team attendance"
    ON team_attendance FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read team member attendance"
    ON team_member_attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated write team member attendance"
    ON team_member_attendance FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read teacher attendance"
    ON teacher_attendance FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated write teacher attendance"
    ON teacher_attendance FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated read audit history"
    ON attendance_audit_history FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated insert audit history"
    ON attendance_audit_history FOR INSERT TO authenticated WITH CHECK (true);
