/**
 * Authentication and RBAC Types for Bharatiya Samskruti Utsav 2026
 */

export type AccountStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type RoleName =
  | "super_admin"
  | "admin"
  | "live_manager"
  | "organization_member"
  | "printing_desk"
  | "registration_team"
  | "venue_coordinator"
  | "data_entry"
  | "viewer";

export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "import"
  | "export"
  | "manage"
  | "assign"
  | "print"
  | "reassign"
  | "void"
  | "configure";

export type ModuleName =
  | "Dashboard"
  | "Institutions"
  | "Students"
  | "Registrations"
  | "Teachers"
  | "Competitions"
  | "Event Management"
  | "Live Management"
  | "Attendance"
  | "Reports & Analytics"
  | "User Management"
  | "Settings"
  | "Token Management"
  | "Activity Logs";

export interface UserProfile {
  id: string; // UUID references auth.users
  email: string;
  full_name: string;
  phone_number?: string | null;
  profile_image?: string | null;
  account_status: AccountStatus;
  role: RoleName;
  role_display_name: string;
  assigned_venues?: string[]; // IDs of assigned venues for Venue Coordinators
  created_at: string;
  updated_at: string;
  last_login_at?: string | null;
}

export interface Role {
  id: string;
  role_name: RoleName;
  display_name: string;
  role_description: string;
  is_system_role: boolean;
  user_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Permission {
  id: string;
  permission_key: string;
  module_name: ModuleName;
  action_name: PermissionAction;
  description: string;
}

export interface RolePermission {
  role_id: string;
  permission_id: string;
  granted: boolean;
}

export interface UserPermissionOverride {
  user_id: string;
  permission_id: string;
  permission_key: string;
  granted: boolean;
  assigned_by?: string | null;
  assigned_at: string;
}

export interface UserVenueAssignment {
  id: string;
  user_id: string;
  venue_id: string;
  venue_name?: string;
  assigned_by?: string | null;
  assigned_at: string;
}

export interface ActivityLog {
  id: string;
  user_id?: string | null;
  user_name: string;
  action: string;
  module: string;
  record_id?: string | null;
  description: string;
  created_at: string;
}

export interface AuthSession {
  user: UserProfile | null;
  isAuthenticated: boolean;
  token?: string | null;
}

export type PermissionMatrix = Record<ModuleName, Record<PermissionAction, boolean>>;
