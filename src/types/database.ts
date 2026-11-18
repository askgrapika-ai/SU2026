/**
 * Database Entity Types for Bharatiya Samskruti Utsav 2026
 * PostgreSQL / Supabase Schema Types
 */

export type UserRole =
  | "super_admin"
  | "admin"
  | "registration_team"
  | "venue_coordinator"
  | "data_entry"
  | "viewer";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  last_login?: string | null;
}

export type InstitutionType = "School" | "College";

export interface Institution {
  id: string;
  name: string;
  type: InstitutionType;
  address?: string | null;
  contact_number: string;
  email?: string | null;
  principal_name?: string | null;
  coordinator_name?: string | null;
  created_at: string;
}

export interface InstitutionBranch {
  id: string;
  institution_id: string;
  branch_name: string;
  address?: string | null;
  contact_number?: string | null;
  created_at: string;
}

export interface StudentCategory {
  id: string;
  category_name: string;
  eligible_classes_desc: string;
  sort_order: number;
}

export interface StudentClass {
  id: string;
  class_name: string;
  category_id: string;
}

export interface Student {
  id: string; // STU-2026-XXXXX
  student_name: string;
  institution_id: string;
  branch_id?: string | null;
  institution_name: string;
  branch_name?: string | null;
  institution_type: InstitutionType;
  class_name: string;
  section?: string | null;
  category_id: string;
  category_name: string;
  parent_phone: string;
  institution_contact: string;
  created_at: string;
}

export interface Teacher {
  id: string;
  teacher_name: string;
  institution_id: string;
  branch_id?: string | null;
  designation?: string | null;
  contact_number: string;
  created_at: string;
}

export type RegistrationFormat = "Individual" | "Group" | "Both";

export type CompetitionStatus =
  | "NOT_SCHEDULED"
  | "SCHEDULED"
  | "REGISTRATION_OPEN"
  | "CLOSING_SOON"
  | "REGISTRATION_CLOSED"
  | "STARTING_SOON"
  | "LIVE"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";

export interface Competition {
  id: string;
  competition_code: string;
  name: string;
  telugu_name?: string | null;
  english_name: string;
  description?: string | null;
  format: RegistrationFormat;
  event_day: "Day 1" | "Day 2" | "Day 3";
  event_date: string;
  venue_id?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  registration_closing_time?: string | null;
  status: CompetitionStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventDay {
  id: string;
  day_number: 1 | 2 | 3;
  day_label: "Day 1" | "Day 2" | "Day 3";
  event_date: string; // YYYY-MM-DD
  day_of_week: string;
  is_active: boolean;
}

export type VenueType = "Stage" | "Hall" | "Room" | "Outdoor";

export interface Venue {
  id: string;
  name: string;
  venue_type: VenueType;
  location_description?: string | null;
  is_active: boolean;
  created_at: string;
}

export type RegistrationType = "Pre-registration" | "Spot registration";
export type RegistrationStatus = "Registered" | "Cancelled" | "Disqualified";

export interface Registration {
  id: string; // REG-2026-XXXXX
  registration_type: RegistrationType;
  entry_format: "Individual" | "Group";
  competition_id: string;
  team_id?: string | null;
  status: RegistrationStatus;
  registered_at: string;
  registered_by?: string | null;
}

export interface RegistrationStudent {
  id: string;
  registration_id: string;
  student_id: string;
  created_at: string;
}

export interface Team {
  id: string;
  team_name: string;
  competition_id: string;
  institution_id: string;
  branch_id?: string | null;
  leader_student_id?: string | null;
  teacher_id?: string | null;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  student_id: string;
  created_at: string;
}

export type AttendanceStatus = "Present" | "Absent" | "Not Marked";

export interface AttendanceRecord {
  id: string;
  registration_id: string;
  student_id: string;
  competition_id: string;
  event_day: string;
  status: AttendanceStatus;
  marked_by?: string | null;
  marked_at?: string | null;
}

export interface LiveAnnouncement {
  id: string;
  title: string;
  message: string;
  priority: "NORMAL" | "HIGH" | "URGENT";
  display_start: string;
  display_end: string;
  status: "ACTIVE" | "ARCHIVED";
  created_at: string;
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

export interface SystemSetting {
  key: string;
  value: string;
  description?: string | null;
  updated_at: string;
}
