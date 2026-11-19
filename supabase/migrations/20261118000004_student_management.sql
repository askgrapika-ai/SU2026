-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 4: STUDENT MANAGEMENT SCHEMA
-- Migration: 20261118000004_student_management.sql
-- Description: Establishes classes master, class-category relationships,
--              students master table, atomic ID generator, triggers, and RLS.
-- =====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. CLASSES MASTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS classes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_code TEXT NOT NULL UNIQUE,       -- e.g. "CLS-LKG", "CLS-G01", "CLS-INT1", "CLS-DEG"
  class_name TEXT NOT NULL UNIQUE,       -- e.g. "LKG", "1st Grade", "Intermediate 1st Year", "Degree"
  education_level TEXT NOT NULL,         -- 'PRIMARY', 'UPPER_PRIMARY', 'HIGH_SCHOOL', 'INTERMEDIATE', 'HIGHER_EDUCATION'
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE RESTRICT,
  institution_type institution_type_enum NOT NULL, -- 'SCHOOL' or 'COLLEGE'
  display_order INT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_classes_institution_type ON classes(institution_type);
CREATE INDEX IF NOT EXISTS idx_classes_category_id ON classes(category_id);
CREATE INDEX IF NOT EXISTS idx_classes_display_order ON classes(display_order);

-- =====================================================================
-- 2. SEED 16 CONFIGURABLE CLASSES WITH CATEGORY MAPPINGS
-- =====================================================================
DO $$
DECLARE
  v_sub_jr UUID;
  v_jr1 UUID;
  v_jr2 UUID;
  v_sr UUID;
  v_super_sr UUID;
BEGIN
  SELECT id INTO v_sub_jr FROM student_categories WHERE category_name = 'Sub Juniors';
  SELECT id INTO v_jr1 FROM student_categories WHERE category_name = 'Juniors - 1';
  SELECT id INTO v_jr2 FROM student_categories WHERE category_name = 'Juniors - 2';
  SELECT id INTO v_sr FROM student_categories WHERE category_name = 'Seniors';
  SELECT id INTO v_super_sr FROM student_categories WHERE category_name = 'Super Seniors';

  -- School Classes (CAT-01, CAT-02, CAT-03, CAT-04 School part)
  INSERT INTO classes (class_code, class_name, education_level, category_id, institution_type, display_order)
  VALUES
    ('CLS-LKG', 'LKG', 'PRIMARY', v_sub_jr, 'SCHOOL', 1),
    ('CLS-UKG', 'UKG', 'PRIMARY', v_sub_jr, 'SCHOOL', 2),
    ('CLS-G01', '1st Grade', 'PRIMARY', v_sub_jr, 'SCHOOL', 3),
    ('CLS-G02', '2nd Grade', 'PRIMARY', v_sub_jr, 'SCHOOL', 4),
    ('CLS-G03', '3rd Grade', 'PRIMARY', v_jr1, 'SCHOOL', 5),
    ('CLS-G04', '4th Grade', 'PRIMARY', v_jr1, 'SCHOOL', 6),
    ('CLS-G05', '5th Grade', 'UPPER_PRIMARY', v_jr1, 'SCHOOL', 7),
    ('CLS-G06', '6th Grade', 'UPPER_PRIMARY', v_jr2, 'SCHOOL', 8),
    ('CLS-G07', '7th Grade', 'UPPER_PRIMARY', v_jr2, 'SCHOOL', 9),
    ('CLS-G08', '8th Grade', 'HIGH_SCHOOL', v_jr2, 'SCHOOL', 10),
    ('CLS-G09', '9th Grade', 'HIGH_SCHOOL', v_sr, 'SCHOOL', 11),
    ('CLS-G10', '10th Grade', 'HIGH_SCHOOL', v_sr, 'SCHOOL', 12),
    -- College Classes (CAT-04 Intermediate & CAT-05 Higher Education)
    ('CLS-INT1', 'Intermediate 1st Year', 'INTERMEDIATE', v_sr, 'COLLEGE', 13),
    ('CLS-INT2', 'Intermediate 2nd Year', 'INTERMEDIATE', v_sr, 'COLLEGE', 14),
    ('CLS-DEG', 'Degree', 'HIGHER_EDUCATION', v_super_sr, 'COLLEGE', 15),
    ('CLS-PG', 'Postgraduate (PG)', 'HIGHER_EDUCATION', v_super_sr, 'COLLEGE', 16)
  ON CONFLICT (class_code) DO UPDATE SET
    class_name = EXCLUDED.class_name,
    education_level = EXCLUDED.education_level,
    category_id = EXCLUDED.category_id,
    institution_type = EXCLUDED.institution_type,
    display_order = EXCLUDED.display_order;
END $$;

-- =====================================================================
-- 3. STUDENTS MASTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_code TEXT NOT NULL UNIQUE DEFAULT generate_student_id(), -- STU-2026-XXXXX
  student_name TEXT NOT NULL,
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  branch_id UUID REFERENCES institution_branches(id) ON DELETE SET NULL,
  institution_type institution_type_enum NOT NULL,
  class_id UUID NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  class_name TEXT NOT NULL,
  section TEXT,
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE RESTRICT,
  category_name TEXT NOT NULL,
  parent_guardian_name TEXT,
  parent_phone TEXT NOT NULL,
  institution_contact_number TEXT NOT NULL,
  email TEXT,
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')),
  student_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (student_status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

-- Fast lookup indexes
CREATE INDEX IF NOT EXISTS idx_students_code ON students(student_code);
CREATE INDEX IF NOT EXISTS idx_students_name ON students(student_name);
CREATE INDEX IF NOT EXISTS idx_students_institution_id ON students(institution_id);
CREATE INDEX IF NOT EXISTS idx_students_branch_id ON students(branch_id);
CREATE INDEX IF NOT EXISTS idx_students_class_id ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_students_category_id ON students(category_id);
CREATE INDEX IF NOT EXISTS idx_students_parent_phone ON students(parent_phone);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(student_status);
CREATE INDEX IF NOT EXISTS idx_students_created_at ON students(created_at DESC);

-- Composite index for fast duplicate detection queries
CREATE INDEX IF NOT EXISTS idx_students_dup_check ON students(
  LOWER(student_name),
  institution_id,
  class_id,
  parent_phone
);

-- =====================================================================
-- 4. TRIGGERS: AUTOMATIC UPDATED_AT
-- =====================================================================
DROP TRIGGER IF EXISTS trg_classes_updated_at ON classes;
CREATE TRIGGER trg_classes_updated_at
BEFORE UPDATE ON classes
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON students
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- =====================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- RLS: classes
CREATE POLICY "Authenticated users can view classes" ON classes
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin and Admin can manage classes" ON classes
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

-- RLS: students
CREATE POLICY "Authenticated users can view students" ON students
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage students" ON students
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

CREATE POLICY "Authorized members can create students" ON students
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      JOIN user_profiles up ON ur.user_id = up.id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
        AND up.account_status = 'ACTIVE'
    )
  );

CREATE POLICY "Authorized members can update students" ON students
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      JOIN user_profiles up ON ur.user_id = up.id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
        AND up.account_status = 'ACTIVE'
    )
  );
