/**
 * Reports & Analytics Management Types for Bharatiya Samskruti Utsav 2026
 * Module: Phase 11 — Reports & Analytics Management
 */

export interface AnalyticsOverviewStats {
  total_institutions: number;
  total_schools: number;
  total_colleges: number;
  total_students: number;
  total_teachers: number;
  total_competitions: number;
  total_registrations: number;
  individual_registrations: number;
  group_registrations: number;
  pre_registrations: number;
  spot_registrations: number;
  students_present: number;
  students_absent: number;
  students_not_marked: number;
  total_marked_attendance: number;
  attendance_percentage: number;
  schools_ratio: number;
  colleges_ratio: number;
  active_venues_count: number;
  total_scheduled_sessions: number;
  total_teams: number;
  total_team_members: number;
  unique_registered_students: number;
}

export interface InstitutionReportItem {
  institution_id: string;
  institution_code: string;
  institution_name: string;
  institution_type: "SCHOOL" | "COLLEGE";
  city: string;
  district: string;
  branch_count: number;
  enrolled_students: number;
  total_registrations: number;
  individual_registrations: number;
  group_registrations: number;
  competitions_count: number;
  present_count: number;
  absent_count: number;
  not_marked_count: number;
  attendance_rate: number;
}

export interface StudentReportItem {
  student_id: string;
  student_code: string;
  student_name: string;
  institution_id: string;
  institution_name: string;
  branch_name?: string | null;
  class_name: string;
  category_name: string;
  parent_phone: string;
  total_competitions: number;
  individual_competitions: number;
  group_competitions: number;
  competitions_list: string[];
  attendance_status: "PRESENT" | "ABSENT" | "NOT_MARKED" | "MULTIPLE";
}

export interface RegistrationReportItem {
  registration_id: string;
  registration_code: string;
  registration_type: "PRE_REGISTRATION" | "SPOT_REGISTRATION";
  participation_type: "INDIVIDUAL" | "GROUP";
  competition_id: string;
  competition_code: string;
  competition_name: string;
  event_day: number;
  institution_name: string;
  participant_name: string;
  participant_code: string;
  member_count: number;
  status: string;
  created_at: string;
}

export interface CompetitionReportItem {
  competition_id: string;
  competition_code: string;
  name_english: string;
  name_telugu: string;
  event_day: number;
  participation_format: "INDIVIDUAL" | "GROUP" | "BOTH";
  eligible_categories: string[];
  total_registrations: number;
  individual_registrations: number;
  team_registrations: number;
  total_participants: number;
  unique_students: number;
  institutions_count: number;
  schedules_count: number;
  venues_list: string[];
  present_count: number;
  absent_count: number;
  attendance_rate: number;
  cutoff_status: string;
}

export interface DayWiseReportItem {
  event_day: 1 | 2 | 3;
  date_label: string;
  day_of_week: string;
  theme: string;
  total_competitions: number;
  total_registrations: number;
  individual_registrations: number;
  team_registrations: number;
  participating_students: number;
  participating_institutions: number;
  assigned_teachers: number;
  present_count: number;
  absent_count: number;
  attendance_rate: number;
  venues_active: string[];
}

export interface CategoryWiseReportItem {
  category_code: string;
  category_name: string;
  eligible_classes: string;
  total_students: number;
  total_registrations: number;
  individual_registrations: number;
  team_registrations: number;
  competitions_count: number;
  institutions_count: number;
  present_count: number;
  absent_count: number;
  attendance_rate: number;
}

export interface TeacherReportItem {
  teacher_id: string;
  teacher_code: string;
  teacher_name: string;
  institution_name: string;
  branch_name?: string | null;
  designation: string;
  contact_number: string;
  competition_assignments_count: number;
  venue_assignments_count: number;
  duty_roles: string[];
  attendance_status: string;
}

export interface TeamReportItem {
  team_id: string;
  team_code: string;
  team_name: string;
  registration_code: string;
  competition_code: string;
  competition_name: string;
  institution_name: string;
  branch_name?: string | null;
  team_leader_name: string;
  team_leader_code: string;
  member_count: number;
  present_members: number;
  absent_members: number;
  summary_status: string;
  schedule_code: string;
  venue_name: string;
}

export interface VenueScheduleReportItem {
  venue_id: string;
  venue_code: string;
  venue_name: string;
  venue_type: string;
  venue_location: string;
  total_sessions: number;
  total_competitions: number;
  total_allocated_participants: number;
  day1_sessions: number;
  day2_sessions: number;
  day3_sessions: number;
  present_count: number;
  absent_count: number;
  attendance_rate: number;
}

export interface CutoffAnalyticsReportItem {
  competition_id: string;
  competition_code: string;
  competition_name: string;
  event_day: number;
  start_time: string;
  cutoff_time: string;
  current_status: string;
  override_type: string;
  override_reason?: string | null;
  last_updated: string;
  history_events_count: number;
}

export interface ReportFilterParams {
  event_day?: number | "ALL";
  date_range?: string;
  competition_id?: string | "ALL";
  institution_id?: string | "ALL";
  institution_type?: "ALL" | "SCHOOL" | "COLLEGE";
  branch_id?: string | "ALL";
  category_code?: string | "ALL";
  class_name?: string | "ALL";
  participation_type?: "ALL" | "INDIVIDUAL" | "GROUP";
  registration_type?: "ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION";
  attendance_status?: string | "ALL";
  venue_id?: string | "ALL";
  search?: string;
  sort_by?: string;
  sort_order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export type ExportDatasetType =
  | "ALL_STUDENTS"
  | "ALL_INSTITUTIONS"
  | "ALL_REGISTRATIONS"
  | "COMPETITION_REGISTRATIONS"
  | "DAY_WISE_REGISTRATIONS"
  | "CATEGORY_REGISTRATIONS"
  | "TEAM_REGISTRATIONS"
  | "TEACHER_ASSIGNMENTS"
  | "ATTENDANCE_REPORTS"
  | "VENUE_REPORTS"
  | "SCHEDULE_REPORTS"
  | "CUTOFF_HISTORY";

export type ExportFormatType = "XLSX" | "CSV" | "PRINT";
