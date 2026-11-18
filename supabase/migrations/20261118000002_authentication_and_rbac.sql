-- =====================================================================
-- BHARATIYA SAMSKRUTI UTSAV 2026 — PHASE 2: AUTHENTICATION & RBAC SCHEMA
-- Migration: 20261118000002_authentication_and_rbac.sql
-- Description: Establishes user profiles, roles, permissions, role-permission
--              mappings, user overrides, venue assignments, and RLS policies.
-- =====================================================================

-- 1. ACCOUNT STATUS ENUM
DO $$ BEGIN
  CREATE TYPE account_status_type AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 2. USER PROFILES TABLE (Linked to auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone_number TEXT,
  profile_image TEXT,
  account_status account_status_type NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

-- Index for fast lookup by email and account status
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_status ON user_profiles(account_status);

-- 3. ROLES MASTER TABLE
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_name TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role_description TEXT NOT NULL,
  is_system_role BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PERMISSIONS MASTER TABLE (13 Modules x Actions)
CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  permission_key TEXT NOT NULL UNIQUE, -- e.g. "students.create", "settings.manage"
  module_name TEXT NOT NULL,           -- e.g. "Students", "Settings"
  action_name TEXT NOT NULL,           -- e.g. "view", "create", "edit", "delete", "import", "export", "manage"
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions(module_name);

-- 5. ROLE PERMISSIONS TABLE (Default permissions mapped to roles)
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(role_id, permission_id)
);

-- 6. USER ROLES TABLE (User-to-Role assignments)
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, role_id)
);

-- 7. USER PERMISSIONS TABLE (Individual explicit permission overrides)
CREATE TABLE IF NOT EXISTS user_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL, -- TRUE: grant override; FALSE: revoke override
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, permission_id)
);

-- 8. USER VENUE ASSIGNMENTS (Venue Coordinator specific access)
CREATE TABLE IF NOT EXISTS user_venue_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  venue_id UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, venue_id)
);

-- 9. ACTIVITY LOGS TABLE (Immutable administrative audit trail)
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  record_id TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_module ON activity_logs(module);

-- =====================================================================
-- 10. SEED INITIAL 6 SYSTEM ROLES
-- =====================================================================
INSERT INTO roles (role_name, display_name, role_description, is_system_role)
VALUES
  ('super_admin', 'Super Admin', 'Complete unrestricted operational and administrative access across all modules', TRUE),
  ('admin', 'Admin', 'Operational management of registrations, competitions, schedules, and attendance', TRUE),
  ('registration_team', 'Registration Team', 'Handles student enrollment, pre-registration batches, and on-ground spot registration desks', TRUE),
  ('venue_coordinator', 'Venue Coordinator', 'Monitors assigned venue schedules, competition progression, and venue attendance', TRUE),
  ('data_entry', 'Data Entry Operator', 'Student record entry and Excel batch import operations', TRUE),
  ('viewer', 'Viewer', 'Read-only access to authorized reporting and dashboard summaries', TRUE)
ON CONFLICT (role_name) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  role_description = EXCLUDED.role_description;

-- =====================================================================
-- 11. SEED 13 MODULE PERMISSIONS
-- =====================================================================
DO $$
DECLARE
  v_modules TEXT[] := ARRAY[
    'Dashboard', 'Institutions', 'Students', 'Registrations',
    'Teachers', 'Competitions', 'Event Management', 'Live Management',
    'Attendance', 'Reports & Analytics', 'User Management', 'Settings', 'Activity Logs'
  ];
  v_mod TEXT;
  v_act TEXT;
  v_actions TEXT[] := ARRAY['view', 'create', 'edit', 'delete', 'import', 'export', 'manage'];
BEGIN
  FOREACH v_mod IN ARRAY v_modules LOOP
    FOREACH v_act IN ARRAY v_actions LOOP
      -- Create granular permission key e.g. "students.view", "students.create"
      INSERT INTO permissions (permission_key, module_name, action_name, description)
      VALUES (
        LOWER(REPLACE(v_mod, ' ', '_')) || '.' || v_act,
        v_mod,
        v_act,
        'Allows ' || v_act || ' action on ' || v_mod || ' module'
      )
      ON CONFLICT (permission_key) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- =====================================================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_venue_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: check if authenticated user is active Super Admin
CREATE OR REPLACE FUNCTION is_active_super_admin(check_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    JOIN user_profiles up ON ur.user_id = up.id
    WHERE ur.user_id = check_user_id
      AND r.role_name = 'super_admin'
      AND up.account_status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS: user_profiles
-- Users can read their own profile if active
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id AND account_status = 'ACTIVE');

-- Super Admin has full management access to user_profiles
CREATE POLICY "Super Admin can manage user profiles" ON user_profiles
  FOR ALL USING (is_active_super_admin(auth.uid()));

-- RLS: roles & permissions (Read-only for authenticated active users, full for Super Admin)
CREATE POLICY "Authenticated users can read roles" ON roles
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin can manage roles" ON roles
  FOR ALL USING (is_active_super_admin(auth.uid()));

CREATE POLICY "Authenticated users can read permissions" ON permissions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin can manage permissions" ON permissions
  FOR ALL USING (is_active_super_admin(auth.uid()));

CREATE POLICY "Authenticated users can read role_permissions" ON role_permissions
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Super Admin can manage role_permissions" ON role_permissions
  FOR ALL USING (is_active_super_admin(auth.uid()));

-- RLS: user_roles & user_permissions
CREATE POLICY "Users can view own role" ON user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Super Admin can manage user roles" ON user_roles
  FOR ALL USING (is_active_super_admin(auth.uid()));

CREATE POLICY "Users can view own permissions" ON user_permissions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Super Admin can manage user permissions" ON user_permissions
  FOR ALL USING (is_active_super_admin(auth.uid()));

-- RLS: user_venue_assignments
CREATE POLICY "Users can view own venue assignments" ON user_venue_assignments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Super Admin can manage venue assignments" ON user_venue_assignments
  FOR ALL USING (is_active_super_admin(auth.uid()));

-- RLS: activity_logs (Append-only by authenticated users, readable by Super Admin & authorized roles)
CREATE POLICY "Authenticated users can insert activity logs" ON activity_logs
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Super Admin can view all activity logs" ON activity_logs
  FOR SELECT USING (is_active_super_admin(auth.uid()));

-- Ensure activity_logs cannot be deleted or modified
CREATE OR REPLACE FUNCTION prevent_activity_log_tampering()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit activity logs are immutable and cannot be updated or deleted.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_activity_log_tampering ON activity_logs;
CREATE TRIGGER trg_prevent_activity_log_tampering
BEFORE UPDATE OR DELETE ON activity_logs
FOR EACH ROW EXECUTE FUNCTION prevent_activity_log_tampering();
