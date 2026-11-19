/**
 * Attendance Management System Types for Bharatiya Samskruti Utsav 2026
 * Module: Phase 10 — Attendance Management System
 */

export type AttendanceStatus = "NOT_MARKED" | "PRESENT" | "ABSENT";

export type TeamSummaryStatus = "NOT_MARKED" | "PRESENT" | "ABSENT" | "PARTIALLY_PRESENT";

export type AttendanceType = "STUDENT" | "TEAM" | "TEAM_MEMBER" | "TEACHER";

export interface StudentAttendanceRecord {
  id: string;
  registration_id: string;
  registration_code: string;
  student_id: string;
  student_code: string;
  student_name: string;
  institution_id: string;
  institution_name: string;
  branch_name?: string | null;
  class_name: string;
  category_name: string;
  parent_phone: string;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  schedule_id: string;
  schedule_code: string;
  venue_id: string;
  venue_name: string;
  event_day: 1 | 2 | 3;
  session: "MORNING" | "AFTERNOON" | "EVENING";
  start_time: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  notes?: string | null;
  marked_by_name?: string | null;
  updated_at: string;
}

export interface TeamMemberAttendanceRecord {
  id: string;
  team_attendance_id: string;
  student_id: string;
  student_code: string;
  student_name: string;
  class_name: string;
  category_name: string;
  parent_phone: string;
  member_role: "LEADER" | "MEMBER";
  status: AttendanceStatus;
  check_in_time: string | null;
  updated_at?: string;
}

export interface TeamAttendanceRecord {
  id: string;
  registration_id: string;
  registration_code: string;
  team_id: string;
  team_code: string;
  team_name: string;
  institution_id: string;
  institution_name: string;
  branch_name?: string | null;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  schedule_id: string;
  schedule_code: string;
  venue_id: string;
  venue_name: string;
  event_day: 1 | 2 | 3;
  session: "MORNING" | "AFTERNOON" | "EVENING";
  start_time: string;
  summary_status: TeamSummaryStatus;
  total_members: number;
  present_members: number;
  absent_members: number;
  members: TeamMemberAttendanceRecord[];
  notes?: string | null;
  marked_by_name?: string | null;
  updated_at: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  teacher_id: string;
  teacher_code: string;
  teacher_name: string;
  contact_number: string;
  institution_id: string;
  institution_name: string;
  designation: string;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  schedule_id: string;
  schedule_code: string;
  venue_id: string;
  venue_name: string;
  event_day: 1 | 2 | 3;
  session: "MORNING" | "AFTERNOON" | "EVENING";
  start_time: string;
  duty_role: string;
  status: AttendanceStatus;
  check_in_time: string | null;
  notes?: string | null;
  marked_by_name?: string | null;
  updated_at: string;
}

export interface AttendanceAuditRecord {
  id: string;
  attendance_type: "STUDENT" | "TEAM_MEMBER" | "TEACHER";
  record_id: string;
  participant_id: string;
  participant_code: string;
  participant_name: string;
  competition_name: string;
  schedule_code: string;
  previous_status: string;
  new_status: string;
  reason: string;
  corrected_by_name: string;
  created_at: string;
}

export interface AttendanceDashboardStats {
  total_registered_students: number;
  total_registered_teams: number;
  total_assigned_teachers: number;
  students_present: number;
  students_absent: number;
  students_not_marked: number;
  teams_present: number;
  teams_partially_present: number;
  teams_absent: number;
  teams_not_marked: number;
  teachers_present: number;
  teachers_absent: number;
  teachers_not_marked: number;
  student_turnout_percentage: number;
  team_turnout_percentage: number;
  teacher_turnout_percentage: number;
  overall_attendance_percentage: number;
  active_schedules_today: number;
}

export interface AttendanceFilterParams {
  event_day?: number | "ALL";
  competition_id?: string | "ALL";
  schedule_id?: string | "ALL";
  venue_id?: string | "ALL";
  status?: string | "ALL";
  institution_id?: string | "ALL";
  search?: string;
  page?: number;
  limit?: number;
}

export interface MarkAttendanceInput {
  record_id: string;
  status: AttendanceStatus;
  reason?: string;
  notes?: string;
}

export interface BulkMarkAttendanceInput {
  record_ids: string[];
  status: AttendanceStatus;
  notes?: string;
}

export type AttendanceReportDimension =
  | "STUDENT"
  | "TEAM"
  | "TEACHER"
  | "COMPETITION"
  | "INSTITUTION"
  | "DAY"
  | "VENUE"
  | "CATEGORY";

export interface AttendanceReportRow {
  key: string;
  code?: string;
  name: string;
  secondary_info?: string;
  event_day?: string;
  total_registered: number;
  present_count: number;
  absent_count: number;
  not_marked_count: number;
  turnout_rate: number;
}
