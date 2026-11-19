-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 7: COMPETITION & VENUE MANAGEMENT SCHEMA
-- Migration: 20261118000007_competition_and_venue_management.sql
-- Description: Establishes custom venues master table, atomic ID generator (VEN-2026-XXXXX),
--              competition extensions, sequence (COMP-2026-XXXXX), eligibility relationships,
--              indexes, triggers, and Row Level Security (RLS) policies.
-- =====================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. CRITICAL REQUIREMENT: CUSTOM VENUE MANAGEMENT SCHEMA
-- In strict accordance with Phase 7 instructions:
-- NO PRELOADED VENUE NAMES, NO DEFAULT VENUE RECORDS, NO AUTOMATIC VENUE CREATION.
-- =====================================================================

-- Clean any preloaded default venues from foundation migration to guarantee empty start
TRUNCATE TABLE venues CASCADE;

-- Atomic Sequence for Venue Identifiers (VEN-2026-XXXXX)
CREATE SEQUENCE IF NOT EXISTS venue_id_seq_2026 START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_venue_id()
RETURNS TEXT AS $$
BEGIN
  RETURN 'VEN-2026-' || LPAD(nextval('venue_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- Alter or Recreate Venues Master Table with Required Fields
DROP TABLE IF EXISTS venues CASCADE;
CREATE TABLE venues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venue_code TEXT NOT NULL UNIQUE DEFAULT generate_venue_id(), -- VEN-2026-XXXXX
  venue_name TEXT NOT NULL,                                   -- Manually entered by user
  venue_type TEXT NOT NULL DEFAULT 'Auditorium',              -- Configurable / Custom text
  venue_description TEXT,
  venue_location TEXT,
  venue_status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (venue_status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_venues_code ON venues(venue_code);
CREATE INDEX IF NOT EXISTS idx_venues_name ON venues(LOWER(venue_name));
CREATE INDEX IF NOT EXISTS idx_venues_status ON venues(venue_status);

-- =====================================================================
-- 2. EXTEND COMPETITIONS MASTER TABLE
-- =====================================================================
-- Atomic Sequence for New Competition Codes (starting from 15 for new additions)
CREATE SEQUENCE IF NOT EXISTS competition_id_seq_2026 START WITH 15 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION generate_competition_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'COMP-' || LPAD(nextval('competition_id_seq_2026')::TEXT, 2, '0');
END;
$$ LANGUAGE plpgsql;

-- Add missing columns to competitions if not present
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'competitions' AND column_name = 'description') THEN
    ALTER TABLE competitions ADD COLUMN description TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'competitions' AND column_name = 'venue_id') THEN
    ALTER TABLE competitions ADD COLUMN venue_id UUID REFERENCES venues(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'competitions' AND column_name = 'is_active') THEN
    ALTER TABLE competitions ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'competitions' AND column_name = 'created_by') THEN
    ALTER TABLE competitions ADD COLUMN created_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'competitions' AND column_name = 'updated_by') THEN
    ALTER TABLE competitions ADD COLUMN updated_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_competitions_venue_id ON competitions(venue_id);
CREATE INDEX IF NOT EXISTS idx_competitions_active ON competitions(is_active);

-- =====================================================================
-- 3. COMPETITION CATEGORIES RELATIONSHIP TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS competition_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_comp_cat_phase7 UNIQUE (competition_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_comp_cat_phase7_comp ON competition_categories(competition_id);
CREATE INDEX IF NOT EXISTS idx_comp_cat_phase7_cat ON competition_categories(category_id);

-- =====================================================================
-- 4. TRIGGERS: AUTOMATIC UPDATED_AT
-- =====================================================================
DROP TRIGGER IF EXISTS trg_venues_updated_at ON venues;
CREATE TRIGGER trg_venues_updated_at
BEFORE UPDATE ON venues
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_competitions_updated_at ON competitions;
CREATE TRIGGER trg_competitions_updated_at
BEFORE UPDATE ON competitions
FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

-- =====================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE competition_categories ENABLE ROW LEVEL SECURITY;

-- RLS: venues
CREATE POLICY "Authenticated users can view venues" ON venues
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin and Admin can manage venues" ON venues
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

-- RLS: competitions
CREATE POLICY "Authenticated users can view competitions" ON competitions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin and Admin can manage competitions" ON competitions
  FOR ALL USING (is_active_admin_or_super(auth.uid()));

-- RLS: competition_categories
CREATE POLICY "Authenticated users can view competition_categories" ON competition_categories
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin and Admin can manage competition_categories" ON competition_categories
  FOR ALL USING (is_active_admin_or_super(auth.uid()));
