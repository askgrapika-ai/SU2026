-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 6: TEACHER MANAGEMENT SCHEMA
-- Migration: 20261118000006_teacher_management.sql
-- Description: Establishes teachers master table, atomic ID generator,
--              teacher-student assignments, teacher-competition assignments,
--              teacher-venue assignments (prepared architecture), indexes,
--              triggers, and Row Level Security (RLS) policies.
-- =====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. ATOMIC SEQUENCE FOR TEACHER IDENTIFIERS (TCH-2026-XXXXX)
-- =====================================================================
CREATE SEQUENCE IF NOT EXISTS teacher_id_seq_2026 START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_teacher_id()
RETURNS TEXT AS $$
BEGIN
  RETURN 'TCH-2026-' || LPAD(nextval('teacher_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 2. TEACHERS MASTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_code TEXT NOT NULL UNIQUE DEFAULT generate_teacher_id(), -- TCH-2026-XXXXX
  teacher_name TEXT NOT NULL,
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  branch_id UUID REFERENCES institution_branches(id) ON DELETE SET NULL,
  designation TEXT NOT NULL,                           -- e.g. "Senior Sanskrit Faculty", "Cultural Coordinator"
  department TEXT,                                     -- e.g. "Languages", "Arts & Culture", "Administration"
  contact_number TEXT NOT NULL,                        -- Primary phone (string)
  alternate_contact_number TEXT,                       -- Optional alternate phone
  email TEXT,                                          -- Optional email address
  teacher_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (teacher_status IN ('ACTIVE', 'INACTIVE')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

-- Fast lookup indexes for teacher queries
CREATE INDEX IF NOT EXISTS idx_teachers_code ON teachers(teacher_code);
CREATE INDEX IF NOT EXISTS idx_teachers_name ON teachers(teacher_name);
CREATE INDEX IF NOT EXISTS idx_teachers_institution_id ON teachers(institution_id);
CREATE INDEX IF NOT EXISTS idx_teachers_branch_id ON teachers(branch_id);
CREATE INDEX IF NOT EXISTS idx_teachers_status ON teachers(teacher_status);
CREATE INDEX IF NOT EXISTS idx_teachers_contact ON teachers(contact_number);
CREATE INDEX IF NOT EXISTS idx_teachers_created_at ON teachers(created_at DESC);

-- Composite index for search and filtering
CREATE INDEX IF NOT EXISTS idx_teachers_search ON teachers(
  LOWER(teacher_name),
  institution_id,
  teacher_status
);

-- =====================================================================
-- 3. TEACHER-STUDENT ASSIGNMENTS TABLE (MANY-TO-MANY)
-- =====================================================================
CREATE TABLE IF NOT EXISTS teacher_student_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  assignment_type TEXT NOT NULL DEFAULT 'STUDENT_COORDINATOR' CHECK (
    assignment_type IN ('CLASS_COORDINATOR', 'STUDENT_COORDINATOR', 'GENERAL_COORDINATOR')
  ),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REMOVED')),
  notes TEXT,
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  removed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique index to prevent duplicate ACTIVE assignments for the same teacher and student
CREATE UNIQUE INDEX IF NOT EXISTS idx_teacher_student_unique_active 
  ON teacher_student_assignments(teacher_id, student_id) 
  WHERE status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_tsa_teacher_id ON teacher_student_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_tsa_student_id ON teacher_student_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_tsa_status ON teacher_student_assignments(status);
CREATE INDEX IF NOT EXISTS idx_tsa_assigned_at ON teacher_student_assignments(assigned_at DESC);

-- =====================================================================
-- 4. TEACHER-COMPETITION ASSIGNMENTS TABLE (MANY-TO-MANY)
-- =====================================================================
CREATE TABLE IF NOT EXISTS teacher_competition_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE RESTRICT,
  assignment_type TEXT NOT NULL DEFAULT 'COMPETITION_COORDINATOR' CHECK (
    assignment_type IN ('COMPETITION_COORDINATOR', 'INSTITUTION_COORDINATOR', 'TEAM_COORDINATOR', 'GENERAL_COORDINATOR')
  ),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REMOVED')),
  notes TEXT,
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  removed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique index to prevent duplicate ACTIVE competition assignments for the same teacher
CREATE UNIQUE INDEX IF NOT EXISTS idx_teacher_comp_unique_active 
  ON teacher_competition_assignments(teacher_id, competition_id) 
  WHERE status = 'ACTIVE';

CREATE INDEX IF NOT EXISTS idx_tca_teacher_id ON teacher_competition_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_tca_competition_id ON teacher_competition_assignments(competition_id);
CREATE INDEX IF NOT EXISTS idx_tca_status ON teacher_competition_assignments(status);

-- =====================================================================
-- 5. TEACHER-VENUE ASSIGNMENTS TABLE (ARCHITECTURE PREPARATION FOR PHASE 8)
-- =====================================================================
CREATE TABLE IF NOT EXISTS teacher_venue_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  venue_id UUID,                                       -- Prepared for venues(id) in Phase 8
  venue_name TEXT NOT NULL,                            -- Placeholder descriptor until venues table is created
  assignment_type TEXT NOT NULL DEFAULT 'VENUE_INCHARGE' CHECK (
    assignment_type IN ('VENUE_INCHARGE', 'STAGE_MANAGER', 'DISCIPLINE_COORDINATOR', 'GENERAL_COORDINATOR')
  ),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REMOVED')),
  notes TEXT,
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tva_teacher_id ON teacher_venue_assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_tva_status ON teacher_venue_assignments(status);

-- =====================================================================
-- 6. TRIGGERS: AUTOMATIC UPDATED_AT
-- =====================================================================
DROP TRIGGER IF EXISTS trg_teachers_updated_at ON teachers;
CREATE TRIGGER trg_teachers_updated_at
BEFORE UPDATE ON teachers
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_teacher_student_assignments_updated_at ON teacher_student_assignments;
CREATE TRIGGER trg_teacher_student_assignments_updated_at
BEFORE UPDATE ON teacher_student_assignments
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_teacher_competition_assignments_updated_at ON teacher_competition_assignments;
CREATE TRIGGER trg_teacher_competition_assignments_updated_at
BEFORE UPDATE ON teacher_competition_assignments
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_teacher_venue_assignments_updated_at ON teacher_venue_assignments;
CREATE TRIGGER trg_teacher_venue_assignments_updated_at
BEFORE UPDATE ON teacher_venue_assignments
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- =====================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_student_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_competition_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_venue_assignments ENABLE ROW LEVEL SECURITY;

-- RLS: teachers
CREATE POLICY "Authenticated users can view teachers" ON teachers
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin and Admin can manage teachers" ON teachers
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

CREATE POLICY "Registration Team and Data Entry can insert teachers" ON teachers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND up.account_status = 'ACTIVE'
        AND r.role_name IN ('registration_team', 'data_entry')
    )
  );

CREATE POLICY "Registration Team and Data Entry can update teachers" ON teachers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND up.account_status = 'ACTIVE'
        AND r.role_name IN ('registration_team', 'data_entry')
    )
  );

-- RLS: teacher_student_assignments
CREATE POLICY "Authenticated users can view teacher_student_assignments" ON teacher_student_assignments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authorized staff can manage teacher_student_assignments" ON teacher_student_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND up.account_status = 'ACTIVE'
        AND r.role_name IN ('super_admin', 'admin', 'registration_team')
    )
  );

-- RLS: teacher_competition_assignments
CREATE POLICY "Authenticated users can view teacher_competition_assignments" ON teacher_competition_assignments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authorized staff can manage teacher_competition_assignments" ON teacher_competition_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND up.account_status = 'ACTIVE'
        AND r.role_name IN ('super_admin', 'admin')
    )
  );

-- RLS: teacher_venue_assignments
CREATE POLICY "Authenticated users can view teacher_venue_assignments" ON teacher_venue_assignments
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Authorized staff can manage teacher_venue_assignments" ON teacher_venue_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND up.account_status = 'ACTIVE'
        AND r.role_name IN ('super_admin', 'admin')
    )
  );
