/**
 * Registration Management Types for Bharatiya Samskruti Utsav 2026
 */

import { StudentCategoryCode, StudentCategoryName } from "@/types/student";

export type RegistrationType = "PRE_REGISTRATION" | "SPOT_REGISTRATION";
export type ParticipationType = "INDIVIDUAL" | "GROUP";
export type RegistrationStatus = "CONFIRMED" | "CANCELLED";
export type ParticipationRole = "PARTICIPANT" | "TEAM_LEADER" | "TEAM_MEMBER";
export type MemberRole = "LEADER" | "MEMBER";
export type AttendanceStatus = "NOT_ARRIVED" | "PRESENT" | "ABSENT";

export interface Competition {
  id: string;
  competition_code: string; // e.g. "COMP-01", "COMP-02"
  name_telugu: string;
  name_english: string;
  event_day: number; // 1, 2, 3
  participation_format: "INDIVIDUAL" | "GROUP" | "BOTH";
  eligible_categories: StudentCategoryName[];
  status: "SCHEDULED" | "REGISTRATION_OPEN" | "CLOSING_SOON" | "REGISTRATION_CLOSED" | "LIVE" | "COMPLETED" | "CANCELLED";
}

export interface RegistrationStudent {
  student_id: string;
  student_code: string;
  student_name: string;
  institution_id: string;
  institution_name: string;
  branch_id?: string | null;
  branch_name?: string | null;
  class_id: string;
  class_name: string;
  category_id: string;
  category_code: StudentCategoryCode;
  category_name: StudentCategoryName;
  parent_phone: string;
  participation_role: ParticipationRole;
}

export interface TeamMember {
  student_id: string;
  student_code: string;
  student_name: string;
  class_name: string;
  category_name: StudentCategoryName;
  parent_phone: string;
  member_role: MemberRole;
}

export interface Team {
  id: string;
  team_code: string; // e.g. "TEAM-2026-00001"
  team_name: string;
  registration_id: string;
  competition_id: string;
  institution_id: string;
  branch_id?: string | null;
  team_leader_student_id?: string | null;
  team_leader_name?: string | null;
  member_count: number;
  members: TeamMember[];
}

export interface Registration {
  id: string;
  registration_code: string; // e.g. "REG-2026-00001"
  registration_type: RegistrationType;
  participation_type: ParticipationType;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  institution_id: string;
  institution_name: string;
  institution_code: string;
  branch_id?: string | null;
  branch_name?: string | null;
  category_id: string;
  category_code: StudentCategoryCode;
  category_name: StudentCategoryName;
  event_day: number;
  registration_status: RegistrationStatus;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  cancelled_by_name?: string | null;
  registered_at: string;
  registered_by?: string | null;
  registered_by_name?: string | null;
  updated_at: string;
  updated_by?: string | null;
  token_number?: string; // e.g. "BG-01", "BK-02"
  venue_name?: string; // e.g. "Joyru"
  scheduled_time?: string; // e.g. "10:00 AM"
  place_name?: string | null;
  team_member_names?: string[];
  attendance_status?: AttendanceStatus;
  verified_at?: string | null;
  verified_by?: string | null;
  verified_by_name?: string | null;
  attendance_notes?: string | null;
  students: RegistrationStudent[];
  team?: Team | null;
}

export interface RegistrationFilterParams {
  query?: string;
  registrationType?: RegistrationType | "ALL";
  participationType?: ParticipationType | "ALL";
  competitionId?: string | "ALL";
  institutionId?: string | "ALL";
  branchId?: string | "ALL";
  categoryId?: string | "ALL";
  eventDay?: number | "ALL";
  status?: RegistrationStatus | "ALL";
  attendanceStatus?: AttendanceStatus | "ALL";
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  sortBy?: "registration_code" | "registered_at" | "competition" | "institution" | "status";
  sortOrder?: "asc" | "desc";
}

export interface DuplicateCheckParams {
  studentName: string;
  institutionId: string;
  className: string;
  competitionId: string;
  studentId?: string;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  matchedRegistration?: Registration | null;
  matchedOn?: string;
  message?: string;
}

export interface IndividualRegistrationInput {
  registrationType: RegistrationType;
  eventDay: number;
  competitionId: string;
  institutionId: string;
  branchId?: string | null;
  studentId: string;
  placeName?: string;
}

export interface GroupRegistrationInput {
  registrationType: RegistrationType;
  eventDay: number;
  competitionId: string;
  institutionId: string;
  branchId?: string | null;
  teamName?: string;
  teamLeaderStudentId?: string | null;
  memberStudentIds: string[];
  placeName?: string;
  additionalMemberNames?: string[];
}

export interface ExcelImportRow {
  rowNumber: number;
  studentName: string;
  institutionName: string;
  branchName?: string;
  institutionType: string;
  className: string;
  section?: string;
  categoryName?: string;
  parentGuardianName?: string;
  parentPhone: string;
  institutionContactNumber?: string;
  competitionName: string;
  registrationType: string;
  city?: string;
  dob?: string;
  gender?: string;
  email?: string;
  receiptId?: string;
  audioUrl?: string;
  status: "VALID" | "EXISTING_STUDENT" | "POTENTIAL_DUPLICATE_STUDENT" | "DUPLICATE_REGISTRATION" | "INVALID";
  errors: string[];
  matchedStudentId?: string;
  matchedInstitutionId?: string;
  matchedCompetitionId?: string;
}

export interface ExcelImportValidationResult {
  totalRows: number;
  validCount: number;
  existingStudentsCount: number;
  potentialDuplicateStudentsCount: number;
  duplicateRegistrationsCount: number;
  invalidCount: number;
  rows: ExcelImportRow[];
}

export interface RegistrationStats {
  totalRegistrations: number;
  preRegistrations: number;
  spotRegistrations: number;
  individualRegistrations: number;
  groupRegistrations: number;
  confirmedRegistrations: number;
  cancelledRegistrations: number;
  byCompetition: {
    competitionCode: string;
    nameEnglish: string;
    nameTelugu: string;
    count: number;
    eventDay: number;
  }[];
  byInstitution: {
    institutionName: string;
    count: number;
  }[];
  byCategory: {
    categoryName: StudentCategoryName;
    count: number;
  }[];
  byDay: {
    dayNumber: number;
    count: number;
  }[];
}

export interface ExternalRegistrationPayload {
  student_name: string;
  dob?: string;
  gender?: string;
  class_name?: string;
  institution_name: string;
  institution_type?: string;
  city?: string;
  phone: string;
  email?: string;
  category_name?: string;
  competition_name?: string;
  competition_code?: string;
  audio_url?: string;
  external_reference_id?: string;
  notes?: string;
}

export interface ExternalRegistrationResult {
  success: boolean;
  registration_code?: string;
  token_number?: string;
  student_name?: string;
  competition?: string;
  event_day?: number;
  attendance_status?: AttendanceStatus;
  message?: string;
  is_existing?: boolean;
  error?: string;
}
