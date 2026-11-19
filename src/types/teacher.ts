/**
 * Teacher Management Types for Bharatiya Samskruti Utsav 2026
 * Module: Phase 6
 */

export type TeacherStatus = "ACTIVE" | "INACTIVE";

export type StudentAssignmentType =
  | "CLASS_COORDINATOR"
  | "STUDENT_COORDINATOR"
  | "GENERAL_COORDINATOR";

export type CompetitionAssignmentType =
  | "COMPETITION_COORDINATOR"
  | "INSTITUTION_COORDINATOR"
  | "TEAM_COORDINATOR"
  | "GENERAL_COORDINATOR";

export type VenueAssignmentType =
  | "VENUE_INCHARGE"
  | "STAGE_MANAGER"
  | "DISCIPLINE_COORDINATOR"
  | "GENERAL_COORDINATOR";

export interface Teacher {
  id: string; // UUID primary key
  teacher_code: string; // TCH-2026-XXXXX
  teacher_name: string;
  institution_id: string;
  institution_name: string;
  institution_code: string;
  institution_type: "SCHOOL" | "COLLEGE";
  branch_id?: string | null;
  branch_name?: string | null;
  designation: string;
  department?: string | null;
  contact_number: string;
  alternate_contact_number?: string | null;
  email?: string | null;
  teacher_status: TeacherStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  // Computed assignment counters
  assigned_students_count?: number;
  assigned_competitions_count?: number;
}

export interface TeacherStudentAssignment {
  id: string;
  teacher_id: string;
  teacher_name?: string;
  teacher_code?: string;
  student_id: string;
  student_code: string;
  student_name: string;
  class_name: string;
  category_name: string;
  institution_id: string;
  institution_name: string;
  branch_name?: string | null;
  assignment_type: StudentAssignmentType;
  status: "ACTIVE" | "REMOVED";
  notes?: string | null;
  assigned_by?: string | null;
  assigned_by_name?: string | null;
  assigned_at: string;
  removed_at?: string | null;
  removed_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherCompetitionAssignment {
  id: string;
  teacher_id: string;
  teacher_name?: string;
  teacher_code?: string;
  competition_id: string;
  competition_code: string;
  competition_name: string;
  competition_name_telugu?: string;
  event_day: number;
  participation_format?: string;
  assignment_type: CompetitionAssignmentType;
  status: "ACTIVE" | "REMOVED";
  notes?: string | null;
  assigned_by?: string | null;
  assigned_by_name?: string | null;
  assigned_at: string;
  removed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherVenueAssignment {
  id: string;
  teacher_id: string;
  teacher_name?: string;
  venue_id?: string;
  venue_name: string;
  assignment_type: VenueAssignmentType;
  status: "ACTIVE" | "REMOVED";
  notes?: string | null;
  assigned_by?: string | null;
  assigned_at: string;
  removed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherFilterParams {
  query?: string;
  institution_type?: "SCHOOL" | "COLLEGE" | "ALL";
  institution_id?: string;
  branch_id?: string;
  designation?: string;
  teacher_status?: "ACTIVE" | "INACTIVE" | "ALL";
  assigned_student_id?: string;
  assigned_competition_id?: string;
  page?: number;
  limit?: number;
  sort_by?: "teacher_code" | "teacher_name" | "created_at" | "institution_name";
  sort_direction?: "asc" | "desc";
}

export interface CreateTeacherInput {
  teacher_name: string;
  institution_id: string;
  branch_id?: string | null;
  designation: string;
  department?: string | null;
  contact_number: string;
  alternate_contact_number?: string | null;
  email?: string | null;
  notes?: string | null;
}

export interface UpdateTeacherInput {
  teacher_name?: string;
  institution_id?: string;
  branch_id?: string | null;
  designation?: string;
  department?: string | null;
  contact_number?: string;
  alternate_contact_number?: string | null;
  email?: string | null;
  teacher_status?: TeacherStatus;
  notes?: string | null;
}

export interface TeacherReportsData {
  total_teachers: number;
  active_teachers: number;
  inactive_teachers: number;
  school_teachers: number;
  college_teachers: number;
  total_student_assignments: number;
  total_competition_assignments: number;
  teachers_by_institution: Array<{
    institution_id: string;
    institution_code: string;
    institution_name: string;
    institution_type: "SCHOOL" | "COLLEGE";
    teacher_count: number;
    active_count: number;
  }>;
  teachers_by_branch: Array<{
    branch_id: string;
    branch_name: string;
    institution_name: string;
    teacher_count: number;
  }>;
  teachers_by_designation: Array<{
    designation: string;
    count: number;
  }>;
  teachers_by_student_assignments: Array<{
    teacher_code: string;
    teacher_name: string;
    institution_name: string;
    assigned_students_count: number;
  }>;
  teachers_by_competition: Array<{
    competition_code: string;
    competition_name: string;
    event_day: number;
    coordinator_count: number;
  }>;
  teachers_by_assignment_type: Array<{
    assignment_type: string;
    count: number;
  }>;
}
