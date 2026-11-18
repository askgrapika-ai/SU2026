-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — MASTER DATABASE FOUNDATION MIGRATION
-- Migration: 20261118000001_initial_foundation.sql
-- Description: Establishes base sequences, reference enums, core tables,
--              and atomic ID generators for Bharatiya Samskruti Utsav 2026.
-- =====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================================
-- 1. ATOMIC SEQUENCES FOR IDENTIFICATION
-- =====================================================================
-- Generates thread-safe, gapless numbers for STU-2026-XXXXX & REG-2026-XXXXX
CREATE SEQUENCE IF NOT EXISTS stu_id_seq_2026 START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS reg_id_seq_2026 START WITH 1 INCREMENT BY 1;

-- Helper function to generate formatted Student ID: STU-2026-00001
CREATE OR REPLACE FUNCTION generate_student_id()
RETURNS TEXT AS $$
BEGIN
  RETURN 'STU-2026-' || LPAD(nextval('stu_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- Helper function to generate formatted Registration ID: REG-2026-00001
CREATE OR REPLACE FUNCTION generate_registration_id()
RETURNS TEXT AS $$
BEGIN
  RETURN 'REG-2026-' || LPAD(nextval('reg_id_seq_2026')::TEXT, 5, '0');
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 2. SYSTEM ROLES & ENUMS
-- =====================================================================
DO $$ BEGIN
  CREATE TYPE app_user_role AS ENUM (
    'super_admin',
    'admin',
    'registration_team',
    'venue_coordinator',
    'data_entry',
    'viewer'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE competition_lifecycle_status AS ENUM (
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
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE registration_mode AS ENUM (
    'PRE_REGISTRATION',
    'SPOT_REGISTRATION'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE registration_format_type AS ENUM (
    'INDIVIDUAL',
    'GROUP',
    'BOTH'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE attendance_state AS ENUM (
    'PRESENT',
    'ABSENT',
    'NOT_MARKED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =====================================================================
-- 3. CORE EVENT DAYS REFERENCE TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS event_days (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  day_number INT NOT NULL UNIQUE CHECK (day_number IN (1, 2, 3)),
  day_label TEXT NOT NULL UNIQUE,
  event_date DATE NOT NULL UNIQUE,
  day_of_week TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed 3 Festival Days (17, 18, 19 Dec 2026)
INSERT INTO event_days (day_number, day_label, event_date, day_of_week)
VALUES
  (1, 'Day 1', '2026-12-17', 'Thursday'),
  (2, 'Day 2', '2026-12-18', 'Friday'),
  (3, 'Day 3', '2026-12-19', 'Saturday')
ON CONFLICT (day_number) DO NOTHING;

-- =====================================================================
-- 4. STUDENT CATEGORIES & GRADE MAPPINGS
-- =====================================================================
CREATE TABLE IF NOT EXISTS student_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_name TEXT NOT NULL UNIQUE,
  eligible_classes_desc TEXT NOT NULL,
  sort_order INT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO student_categories (category_name, eligible_classes_desc, sort_order)
VALUES
  ('Sub Juniors', 'LKG - 2nd Grade', 1),
  ('Juniors - 1', '3rd - 5th Grade', 2),
  ('Juniors - 2', '6th - 8th Grade', 3),
  ('Seniors', '9th Grade - Intermediate', 4),
  ('Super Seniors', 'Degree - PG', 5)
ON CONFLICT (category_name) DO NOTHING;

-- Grade-to-Category Mappings Table
CREATE TABLE IF NOT EXISTS grade_mappings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grade_name TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES student_categories(id) ON DELETE RESTRICT,
  sort_order INT NOT NULL
);

-- Seed Predefined Class Mappings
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

  INSERT INTO grade_mappings (grade_name, category_id, sort_order) VALUES
    ('LKG', v_sub_jr, 1),
    ('UKG', v_sub_jr, 2),
    ('1st Grade', v_sub_jr, 3),
    ('2nd Grade', v_sub_jr, 4),
    ('3rd Grade', v_jr1, 5),
    ('4th Grade', v_jr1, 6),
    ('5th Grade', v_jr1, 7),
    ('6th Grade', v_jr2, 8),
    ('7th Grade', v_jr2, 9),
    ('8th Grade', v_jr2, 10),
    ('9th Grade', v_sr, 11),
    ('10th Grade', v_sr, 12),
    ('Intermediate 1st Year', v_sr, 13),
    ('Intermediate 2nd Year', v_sr, 14),
    ('Degree', v_super_sr, 15),
    ('Post Graduation (PG)', v_super_sr, 16)
  ON CONFLICT (grade_name) DO NOTHING;
END $$;

-- =====================================================================
-- 5. VENUES MASTER
-- =====================================================================
CREATE TABLE IF NOT EXISTS venues (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  venue_type TEXT NOT NULL DEFAULT 'Hall',
  location_description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO venues (name, venue_type, location_description)
VALUES
  ('Main Stage', 'Stage', 'Central Festival Auditorium'),
  ('Secondary Stage', 'Stage', 'Open Air Cultural Pavilion'),
  ('Hall 01', 'Hall', 'First Floor North Wing'),
  ('Hall 02', 'Hall', 'First Floor South Wing'),
  ('Room 01', 'Room', 'Ground Floor Seminar Room'),
  ('Room 02', 'Room', 'Ground Floor Activity Room')
ON CONFLICT (name) DO NOTHING;

-- =====================================================================
-- 6. SYSTEM SETTINGS TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO system_settings (key, value, description)
VALUES
  ('event_info', '{"name": "Bharatiya Samskruti Utsav 2026", "dates": "17-19 December 2026", "timezone": "Asia/Kolkata"}'::jsonb, 'Master Event Metadata'),
  ('registration_cutoff_minutes', '10'::jsonb, 'Automatic registration cutoff duration prior to competition start time'),
  ('led_display_config', '{"refresh_interval_seconds": 15, "show_announcements": true, "privacy_shield": true}'::jsonb, 'Central Public LED Display Configuration')
ON CONFLICT (key) DO NOTHING;
