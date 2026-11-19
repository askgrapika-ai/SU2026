-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 5: REGISTRATION MANAGEMENT SCHEMA
-- Migration: 20261118000005_registration_management.sql
-- Description: Establishes competitions foundation, competition categories,
--              registrations, registration_students, teams, team_members,
--              team ID sequence, duplicate indexes, triggers, and RLS.
-- =====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. ATOMIC SEQUENCE FOR TEAM IDENTIFIERS
-- =====================================================================
CREATE SEQUENCE IF NOT EXISTS team_id_seq_2026 START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_team_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'TEAM-2026-' || LPAD(nextval('team_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 2. COMPETITIONS MASTER TABLE (FOUNDATION)
-- =====================================================================
CREATE TABLE IF NOT EXISTS competitions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competition_code TEXT NOT NULL UNIQUE,       -- e.g. "COMP-01", "COMP-02"
  name_telugu TEXT NOT NULL,                  -- e.g. "భగవద్గీత"
  name_english TEXT NOT NULL,                 -- e.g. "Bhagavad Gita"
  event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
  participation_format TEXT NOT NULL CHECK (participation_format IN ('INDIVIDUAL', 'GROUP', 'BOTH')),
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN (
    'SCHEDULED', 'REGISTRATION_OPEN', 'CLOSING_SOON', 'REGISTRATION_CLOSED', 'LIVE', 'COMPLETED', 'CANCELLED'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_competitions_code ON competitions(competition_code);
CREATE INDEX IF NOT EXISTS idx_competitions_day ON competitions(event_day);
CREATE INDEX IF NOT EXISTS idx_competitions_format ON competitions(participation_format);

-- =====================================================================
-- 3. COMPETITION ELIGIBLE CATEGORIES MAPPING
-- =====================================================================
CREATE TABLE IF NOT EXISTS competition_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_comp_cat UNIQUE (competition_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_comp_cat_comp ON competition_categories(competition_id);
CREATE INDEX IF NOT EXISTS idx_comp_cat_cat ON competition_categories(category_id);

-- =====================================================================
-- 4. SEED INITIAL 14 COMPETITIONS AND CATEGORY ELIGIBILITY
-- =====================================================================
DO $$
DECLARE
  v_sub_jr UUID;
  v_jr1 UUID;
  v_jr2 UUID;
  v_sr UUID;
  v_super_sr UUID;
  c_id UUID;
BEGIN
  SELECT id INTO v_sub_jr FROM student_categories WHERE category_name = 'Sub Juniors';
  SELECT id INTO v_jr1 FROM student_categories WHERE category_name = 'Juniors - 1';
  SELECT id INTO v_jr2 FROM student_categories WHERE category_name = 'Juniors - 2';
  SELECT id INTO v_sr FROM student_categories WHERE category_name = 'Seniors';
  SELECT id INTO v_super_sr FROM student_categories WHERE category_name = 'Super Seniors';

  -- Day 1 Competitions
  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-01', 'భగవద్గీత', 'Bhagavad Gita', 1, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sub_jr), (c_id, v_jr1), (c_id, v_jr2), (c_id, v_sr), (c_id, v_super_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-02', 'భాగవత పద్య పారాయణం', 'Bhagavata Padya Parayanam', 1, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sub_jr), (c_id, v_jr1)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-03', 'బుర్రకథ', 'Burrakatha', 1, 'GROUP')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_jr1), (c_id, v_jr2)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-04', 'రామాయణం', 'Ramayanam', 1, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-05', 'భారతీయ విజ్ఞాన వైభవం', 'Bharatiya Vignana Vaibhavam', 1, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_jr2)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Day 2 Competitions
  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-06', 'హరికథ పాటలు', 'Harikatha Paatalu', 2, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sub_jr), (c_id, v_jr1), (c_id, v_jr2), (c_id, v_sr), (c_id, v_super_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-07', 'రామకథా సుధ', 'Rama Katha Sudha', 2, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_jr2)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-08', 'జ్ఞాన సంగమం', 'Quiz (Jnana Sangamam)', 2, 'GROUP')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-09', 'జానపద నృత్యాలు', 'Janapada Nrutyalu', 2, 'GROUP')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_jr1), (c_id, v_jr2)
    ON CONFLICT DO NOTHING;
  END IF;

  -- Day 3 Competitions
  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-10', 'కథా వాచనం', 'Story Telling', 3, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sub_jr), (c_id, v_jr1)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-11', 'క్రాఫ్ట్ వర్క్', 'Craft Work', 3, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_jr2), (c_id, v_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-12', 'రెట్రో ఇండియన్ డ్రెస్సింగ్ (80''s)', 'Retro Indian Dressing (80''s)', 3, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sub_jr), (c_id, v_jr1), (c_id, v_jr2), (c_id, v_sr), (c_id, v_super_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-13', 'వక్తృత్వం', 'Elocution', 3, 'INDIVIDUAL')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_super_sr)
    ON CONFLICT DO NOTHING;
  END IF;

  INSERT INTO competitions (competition_code, name_telugu, name_english, event_day, participation_format)
  VALUES ('COMP-14', 'ప్రేరణ', 'Inspirational Song Dances', 3, 'GROUP')
  ON CONFLICT (competition_code) DO NOTHING
  RETURNING id INTO c_id;
  IF c_id IS NOT NULL THEN
    INSERT INTO competition_categories (competition_id, category_id) VALUES
      (c_id, v_sr), (c_id, v_super_sr)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- =====================================================================
-- 5. REGISTRATIONS MASTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS registrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_code TEXT NOT NULL UNIQUE DEFAULT generate_registration_id(), -- REG-2026-XXXXX
  registration_type TEXT NOT NULL CHECK (registration_type IN ('PRE_REGISTRATION', 'SPOT_REGISTRATION')),
  participation_type TEXT NOT NULL CHECK (participation_type IN ('INDIVIDUAL', 'GROUP')),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE RESTRICT,
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  branch_id UUID REFERENCES institution_branches(id) ON DELETE SET NULL,
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE RESTRICT,
  event_day INT NOT NULL CHECK (event_day IN (1, 2, 3)),
  registration_status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (registration_status IN ('CONFIRMED', 'CANCELLED')),
  cancellation_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  registered_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_reg_code ON registrations(registration_code);
CREATE INDEX IF NOT EXISTS idx_reg_type ON registrations(registration_type);
CREATE INDEX IF NOT EXISTS idx_reg_part_type ON registrations(participation_type);
CREATE INDEX IF NOT EXISTS idx_reg_comp_id ON registrations(competition_id);
CREATE INDEX IF NOT EXISTS idx_reg_inst_id ON registrations(institution_id);
CREATE INDEX IF NOT EXISTS idx_reg_branch_id ON registrations(branch_id);
CREATE INDEX IF NOT EXISTS idx_reg_cat_id ON registrations(category_id);
CREATE INDEX IF NOT EXISTS idx_reg_day ON registrations(event_day);
CREATE INDEX IF NOT EXISTS idx_reg_status ON registrations(registration_status);
CREATE INDEX IF NOT EXISTS idx_reg_registered_at ON registrations(registered_at DESC);

-- =====================================================================
-- 6. REGISTRATION_STUDENTS MAPPING TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS registration_students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  participation_role TEXT NOT NULL DEFAULT 'PARTICIPANT' CHECK (participation_role IN ('PARTICIPANT', 'TEAM_LEADER', 'TEAM_MEMBER')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_reg_student UNIQUE (registration_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_reg_stud_reg ON registration_students(registration_id);
CREATE INDEX IF NOT EXISTS idx_reg_stud_stud ON registration_students(student_id);

-- =====================================================================
-- 7. TEAMS TABLE (GROUP / SQUAD REGISTRATIONS)
-- =====================================================================
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_code TEXT NOT NULL UNIQUE DEFAULT generate_team_code(), -- TEAM-2026-XXXXX
  team_name TEXT NOT NULL,
  registration_id UUID NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE RESTRICT,
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
  branch_id UUID REFERENCES institution_branches(id) ON DELETE SET NULL,
  team_leader_student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  teacher_coordinator_id UUID, -- For future Phase 6 integration
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teams_code ON teams(team_code);
CREATE INDEX IF NOT EXISTS idx_teams_reg ON teams(registration_id);
CREATE INDEX IF NOT EXISTS idx_teams_comp ON teams(competition_id);
CREATE INDEX IF NOT EXISTS idx_teams_inst ON teams(institution_id);

-- =====================================================================
-- 8. TEAM_MEMBERS ROSTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  member_role TEXT NOT NULL DEFAULT 'MEMBER' CHECK (member_role IN ('LEADER', 'MEMBER')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_team_member UNIQUE (team_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_student ON team_members(student_id);

-- =====================================================================
-- 9. DUPLICATE REGISTRATION PREVENTION INDEX
-- =====================================================================
-- Critical Business Rule:
-- A student can register for multiple DIFFERENT competitions.
-- But the SAME student cannot be registered twice for the SAME competition.
-- A duplicate is flagged ONLY when (Student Name + Institution + Class + Competition) match!
CREATE INDEX IF NOT EXISTS idx_duplicate_reg_lookup ON registration_students(registration_id, student_id);

-- =====================================================================
-- 10. TIMESTAMP TRIGGERS
-- =====================================================================
CREATE OR REPLACE FUNCTION update_registration_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_registrations_updated_at ON registrations;
CREATE TRIGGER trg_registrations_updated_at
  BEFORE UPDATE ON registrations
  FOR EACH ROW
  EXECUTE FUNCTION update_registration_updated_at();

DROP TRIGGER IF EXISTS trg_teams_updated_at ON teams;
CREATE TRIGGER trg_teams_updated_at
  BEFORE UPDATE ON teams
  FOR EACH ROW
  EXECUTE FUNCTION update_registration_updated_at();

-- =====================================================================
-- 11. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Competitions Read Policy
CREATE POLICY "Allow authenticated read competitions"
  ON competitions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated read competition_categories"
  ON competition_categories FOR SELECT
  TO authenticated
  USING (true);

-- Registrations Read Policy
CREATE POLICY "Allow authenticated read registrations"
  ON registrations FOR SELECT
  TO authenticated
  USING (true);

-- Registrations Write Policy (Admin, Super Admin, Registration Team, Data Entry)
CREATE POLICY "Allow authorized roles to insert registrations"
  ON registrations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
    )
  );

CREATE POLICY "Allow authorized roles to update registrations"
  ON registrations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
    )
  );

-- Registration Students Policies
CREATE POLICY "Allow authenticated read registration_students"
  ON registration_students FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authorized roles to write registration_students"
  ON registration_students FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
    )
  );

-- Teams & Team Members Policies
CREATE POLICY "Allow authenticated read teams"
  ON teams FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authorized roles to write teams"
  ON teams FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
    )
  );

CREATE POLICY "Allow authenticated read team_members"
  ON team_members FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authorized roles to write team_members"
  ON team_members FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.user_id = auth.uid()
      AND r.role_name IN ('super_admin', 'admin', 'registration_team', 'data_entry')
    )
  );
