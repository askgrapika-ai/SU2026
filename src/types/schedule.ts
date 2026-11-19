/**
 * Event Days, Multi-Venue Scheduling, and Conflict Prevention Types
 * Module: Phase 8 — Bharatiya Samskruti Utsav 2026
 */

import { ParticipationFormat } from "./competition";

export type ScheduleSession = "MORNING" | "AFTERNOON" | "EVENING";

export type ScheduleStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "RESCHEDULED"
  | "CANCELLED";

export interface EventDayConfig {
  id: string;
  day_number: 1 | 2 | 3;
  day_label: string; // e.g. "Day 1"
  event_date: string; // "2026-12-17"
  formatted_date: string; // "17 December 2026"
  day_of_week: string; // "Thursday"
  theme_telugu: string;
  theme_english: string;
  gates_open_time: string; // "07:30"
  start_time: string; // "08:30"
  end_time: string; // "19:00"
  is_active: boolean;
  notes?: string | null;
  total_competitions_count?: number;
  total_slots_count?: number;
}

export interface CompetitionSchedule {
  id: string; // UUID primary key
  schedule_code: string; // SCH-2026-XXXXX
  slot_code: string; // Backward compatibility alias
  competition_id: string;
  competition_code: string; // e.g. "COMP-01"
  competition_name_english: string;
  competition_name_telugu: string;
  participation_format: ParticipationFormat;
  venue_id: string;
  venue_code: string; // e.g. "VEN-2026-00001"
  venue_name: string;
  venue_type: string;
  venue_location?: string | null;
  event_day: 1 | 2 | 3;
  event_date: string; // "2026-12-17"
  session: ScheduleSession;
  start_time: string; // "09:00"
  end_time: string; // "11:00"
  expected_duration_minutes: number;
  buffer_minutes: number;
  reporting_time: string; // "08:30"
  registration_cutoff_time: string; // "08:50" (T-10 mins)
  status: ScheduleStatus;
  schedule_notes?: string | null;
  stage_manager_notes?: string | null;
  reschedule_reason?: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  // Computed aggregations
  allocated_participants_count?: number;
  registered_students_count?: number;
  registered_teams_count?: number;
  assigned_teachers_count?: number;
  coordinators_count?: number;
}

export interface ParticipantAllocation {
  id: string;
  schedule_id: string;
  slot_code?: string;
  schedule_code?: string;
  competition_code?: string;
  competition_name?: string;
  registration_id: string;
  registration_code: string;
  participant_type: "INDIVIDUAL" | "TEAM";
  student_id?: string | null;
  student_name?: string;
  student_code?: string;
  team_id?: string | null;
  team_name?: string;
  team_code?: string;
  institution_name: string;
  slot_number: number; // Order of stage performance (1, 2, 3...)
  allocated_start_time?: string;
  allocation_status:
    | "ALLOCATED"
    | "CALLED"
    | "PERFORMING"
    | "COMPLETED"
    | "ABSENT"
    | "DISQUALIFIED";
  allocated_by?: string | null;
  allocated_at?: string;
  notes?: string | null;
}

export type ScheduleRegistration = ParticipantAllocation;

export type TeacherAssignmentType =
  | "STAGE_COORDINATOR"
  | "TIMEKEEPER"
  | "JUDGE_ASSISTANT"
  | "BACKSTAGE_MANAGER";

export interface ScheduleTeacherAssignment {
  id: string;
  schedule_id: string;
  schedule_code?: string;
  teacher_id: string;
  teacher_code: string;
  teacher_name: string;
  institution_name: string;
  phone_number?: string | null;
  assignment_type: TeacherAssignmentType;
  assigned_by?: string | null;
  assigned_at: string;
  created_at: string;
}

export type ConflictType =
  | "VENUE_COLLISION"
  | "STUDENT_OVERLAP"
  | "COORDINATOR_OVERLAP";

export interface ScheduleConflict {
  type: ConflictType;
  severity: "ERROR" | "WARNING";
  title: string;
  description: string;
  conflicting_slot_code?: string;
  conflicting_schedule_code?: string;
  conflicting_competition_code?: string;
  conflicting_entity_name?: string;
  time_overlap: string;
}

export interface ConflictDetectionResult {
  hasConflicts: boolean;
  hasBlockingErrors: boolean; // True if venue collision exists
  conflicts: ScheduleConflict[];
}

export interface CreateScheduleInput {
  competition_id: string;
  venue_id: string;
  event_day: 1 | 2 | 3;
  session?: ScheduleSession;
  start_time: string; // "HH:MM"
  end_time: string; // "HH:MM"
  expected_duration_minutes?: number;
  buffer_minutes?: number;
  schedule_notes?: string | null;
  stage_manager_notes?: string | null;
}

export interface UpdateScheduleInput {
  venue_id?: string;
  event_day?: 1 | 2 | 3;
  session?: ScheduleSession;
  start_time?: string;
  end_time?: string;
  expected_duration_minutes?: number;
  buffer_minutes?: number;
  status?: ScheduleStatus;
  schedule_notes?: string | null;
  stage_manager_notes?: string | null;
}

export interface RescheduleInput {
  event_day: 1 | 2 | 3;
  venue_id: string;
  start_time: string;
  end_time: string;
  reschedule_reason: string;
}

export interface ScheduleFilterParams {
  query?: string;
  event_day?: 1 | 2 | 3 | "ALL";
  venue_id?: string | "ALL";
  competition_id?: string | "ALL";
  session?: ScheduleSession | "ALL";
  status?: ScheduleStatus | "ALL";
  page?: number;
  limit?: number;
}

export interface TimelineVenueColumn {
  venue: {
    id: string;
    venue_code: string;
    venue_name: string;
    venue_type: string;
    venue_location?: string | null;
  };
  slots: CompetitionSchedule[];
}

export interface TimelineMatrixData {
  event_day: 1 | 2 | 3;
  formatted_date: string;
  venues: TimelineVenueColumn[];
  total_slots: number;
  total_venues: number;
}

export interface DayWiseTimetableData {
  event_day: 1 | 2 | 3;
  date_label: string;
  total_scheduled: number;
  schedules: CompetitionSchedule[];
}

export interface VenueWiseTimetableData {
  venue: {
    id: string;
    venue_code: string;
    venue_name: string;
    venue_type: string;
    venue_location?: string | null;
  };
  event_day: 1 | 2 | 3;
  schedules: CompetitionSchedule[];
}

export interface ScheduleReportsSummary {
  total_scheduled_sessions: number;
  day1_sessions_count: number;
  day2_sessions_count: number;
  day3_sessions_count: number;
  active_venues_count: number;
  venue_utilization: Array<{
    venue_code: string;
    venue_name: string;
    sessions_count: number;
    total_hours: number;
  }>;
  unscheduled_competitions_count: number;
  cancelled_schedules_count: number;
  rescheduled_schedules_count: number;
  individual_schedules_count: number;
  group_schedules_count: number;
  total_participants_allocated: number;
}
