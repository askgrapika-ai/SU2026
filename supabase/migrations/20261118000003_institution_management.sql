-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 3: INSTITUTION MANAGEMENT SCHEMA
-- Migration: 20261118000003_institution_management.sql
-- Description: Establishes institutions, institution_branches, sequences,
--              atomic ID generators, triggers, and Row Level Security (RLS).
-- =====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. ATOMIC SEQUENCES FOR INSTITUTION & BRANCH CODES
-- =====================================================================
-- Generates thread-safe numbers for INS-2026-XXXXX and BRN-2026-XXXXX
CREATE SEQUENCE IF NOT EXISTS ins_id_seq_2026 START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS brn_id_seq_2026 START WITH 1 INCREMENT BY 1;

-- Helper function to generate formatted Institution Code: INS-2026-00001
CREATE OR REPLACE FUNCTION generate_institution_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'INS-2026-' || LPAD(nextval('ins_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- Helper function to generate formatted Branch Code: BRN-2026-00001
CREATE OR REPLACE FUNCTION generate_branch_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'BRN-2026-' || LPAD(nextval('brn_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 2. ENUMS FOR INSTITUTION TYPE AND STATUS
-- =====================================================================
DO $$ BEGIN
  CREATE TYPE institution_type_enum AS ENUM ('SCHOOL', 'COLLEGE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE institution_status_enum AS ENUM ('ACTIVE', 'INACTIVE');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =====================================================================
-- 3. INSTITUTIONS MASTER TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS institutions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  institution_code TEXT NOT NULL UNIQUE DEFAULT generate_institution_code(),
  institution_name TEXT NOT NULL,
  institution_type institution_type_enum NOT NULL,
  address TEXT,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Andhra Pradesh',
  pincode TEXT,
  contact_number TEXT NOT NULL,
  email TEXT,
  principal_name TEXT,
  teacher_coordinator_name TEXT,
  teacher_coordinator_contact TEXT,
  has_multiple_branches BOOLEAN NOT NULL DEFAULT FALSE,
  institution_status institution_status_enum NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

-- Fast lookup indexes
CREATE INDEX IF NOT EXISTS idx_institutions_code ON institutions(institution_code);
CREATE INDEX IF NOT EXISTS idx_institutions_name ON institutions(institution_name);
CREATE INDEX IF NOT EXISTS idx_institutions_type ON institutions(institution_type);
CREATE INDEX IF NOT EXISTS idx_institutions_status ON institutions(institution_status);
CREATE INDEX IF NOT EXISTS idx_institutions_city ON institutions(city);
CREATE INDEX IF NOT EXISTS idx_institutions_district ON institutions(district);
CREATE INDEX IF NOT EXISTS idx_institutions_created_at ON institutions(created_at DESC);

-- =====================================================================
-- 4. INSTITUTION BRANCHES TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS institution_branches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  branch_code TEXT NOT NULL UNIQUE DEFAULT generate_branch_code(),
  institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
  branch_name TEXT NOT NULL,
  branch_address TEXT,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Andhra Pradesh',
  pincode TEXT,
  contact_number TEXT,
  email TEXT,
  branch_head_name TEXT,
  branch_status institution_status_enum NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

-- Branch lookup indexes
CREATE INDEX IF NOT EXISTS idx_branches_code ON institution_branches(branch_code);
CREATE INDEX IF NOT EXISTS idx_branches_institution_id ON institution_branches(institution_id);
CREATE INDEX IF NOT EXISTS idx_branches_status ON institution_branches(branch_status);
CREATE INDEX IF NOT EXISTS idx_branches_city ON institution_branches(city);
CREATE INDEX IF NOT EXISTS idx_branches_district ON institution_branches(district);

-- =====================================================================
-- 5. TRIGGERS: AUTOMATIC UPDATED_AT & BRANCH SYNCHRONIZATION
-- =====================================================================

-- Updated_at timestamp trigger
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_institutions_updated_at ON institutions;
CREATE TRIGGER trg_institutions_updated_at
BEFORE UPDATE ON institutions
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_branches_updated_at ON institution_branches;
CREATE TRIGGER trg_branches_updated_at
BEFORE UPDATE ON institution_branches
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- Synchronize has_multiple_branches on parent institution automatically
CREATE OR REPLACE FUNCTION sync_institution_has_branches()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE institutions
    SET has_multiple_branches = EXISTS (
      SELECT 1 FROM institution_branches
      WHERE institution_id = OLD.institution_id
        AND branch_status = 'ACTIVE'
    )
    WHERE id = OLD.institution_id;
    RETURN OLD;
  ELSE
    UPDATE institutions
    SET has_multiple_branches = EXISTS (
      SELECT 1 FROM institution_branches
      WHERE institution_id = NEW.institution_id
        AND branch_status = 'ACTIVE'
    )
    WHERE id = NEW.institution_id;
    RETURN NEW;
  END IF;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_institution_branches ON institution_branches;
CREATE TRIGGER trg_sync_institution_branches
AFTER INSERT OR UPDATE OR DELETE ON institution_branches
FOR EACH ROW EXECUTE FUNCTION sync_institution_has_branches();

-- =====================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE institution_branches ENABLE ROW LEVEL SECURITY;

-- Helper check for active super admin or admin
CREATE OR REPLACE FUNCTION is_active_admin_or_super(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    JOIN user_profiles up ON ur.user_id = up.id
    WHERE ur.user_id = check_user_id
      AND r.role_name IN ('super_admin', 'admin')
      AND up.account_status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS: institutions
-- Authenticated users with active accounts can view institutions
CREATE POLICY "Authenticated users can view institutions" ON institutions
  FOR SELECT USING (auth.role() = 'authenticated');

-- Super Admin and Admin have complete management access
CREATE POLICY "Admins can manage institutions" ON institutions
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

-- Authorized users can insert institutions (Registration Team, Data Entry)
CREATE POLICY "Authorized members can create institutions" ON institutions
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

-- Authorized members can update institutions
CREATE POLICY "Authorized members can update institutions" ON institutions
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

-- RLS: institution_branches
CREATE POLICY "Authenticated users can view branches" ON institution_branches
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can manage branches" ON institution_branches
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

CREATE POLICY "Authorized members can create branches" ON institution_branches
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      JOIN user_profiles up ON ur.user_id = up.id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('super_admin', 'admin', 'registration_team')
        AND up.account_status = 'ACTIVE'
    )
  );

CREATE POLICY "Authorized members can update branches" ON institution_branches
  FOR UPDATE USING (
    auth.role() = 'authenticated' AND
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN roles r ON ur.role_id = r.id
      JOIN user_profiles up ON ur.user_id = up.id
      WHERE ur.user_id = auth.uid()
        AND r.role_name IN ('super_admin', 'admin', 'registration_team')
        AND up.account_status = 'ACTIVE'
    )
  );
