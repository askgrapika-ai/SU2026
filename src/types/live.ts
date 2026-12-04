/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 12: Live Competition Management System
 * TypeScript Types & State Machine Interfaces
 */

export type CompetitionExecutionStatus =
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

export type CompetitionActionType =
  | "SCHEDULED"
  | "REGISTRATION_OPENED"
  | "REGISTRATION_CLOSING_SOON"
  | "REGISTRATION_CLOSED"
  | "STARTING_SOON_TRIGGERED"
  | "START"
  | "PAUSE"
  | "RESUME"
  | "COMPLETE"
  | "CANCEL"
  | "RESCHEDULED"
  | "ADMIN_CORRECTION";

export interface PauseInterval {
  id: string;
  session_execution_id: string;
  schedule_id: string;
  competition_id: string;
  paused_at: string; // ISO string
  paused_by?: string | null;
  paused_by_name?: string | null;
  resumed_at?: string | null; // ISO string
  resumed_by?: string | null;
  resumed_by_name?: string | null;
  reason: string;
  duration_seconds: number;
  created_at: string;
}

export interface SessionExecution {
  id: string; // UUID primary key
  schedule_id: string; // foreign key to competition_schedules.id
  schedule_code: string; // "SCH-2026-00001"
  competition_id: string;
  competition_code: string; // e.g. "COMP-01"
  competition_name_english: string;
  competition_name_telugu: string;
  participation_format: "INDIVIDUAL" | "GROUP" | "BOTH";
  venue_id: string;
  venue_code: string;
  venue_name: string;
  event_day: 1 | 2 | 3;
  event_date: string;
  session_name: string; // e.g. "Morning Session"
  scheduled_start_time: string; // "09:00"
  scheduled_end_time: string; // "11:30"
  expected_duration_minutes: number;

  // Execution state
  status: CompetitionExecutionStatus;

  // Actual Execution Timestamps
  actual_start_at?: string | null; // ISO string
  actual_completed_at?: string | null; // ISO string
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  cancelled_by?: string | null;
  cancelled_by_name?: string | null;

  // Pause tracking
  current_pause_started_at?: string | null; // ISO string if currently paused
  current_pause_reason?: string | null;
  current_pause_by?: string | null;
  current_pause_by_name?: string | null;
  total_paused_seconds: number;
  pause_intervals: PauseInterval[];

  // Dynamic calculated duration (real-time elapsed)
  elapsed_seconds: number; // total wall clock seconds since actual_start_at
  net_active_seconds: number; // elapsed_seconds - total_paused_seconds (excluding ongoing pause)
  is_overrun: boolean; // net_active_seconds > (expected_duration_minutes * 60)
  overrun_seconds: number; // how many seconds past scheduled expected duration

  // Registration synchronization (Phase 9 linkage)
  registration_status?: string | null;
  cutoff_time?: string | null;

  // Participant & Attendance integration (Phase 10 linkage)
  total_registered: number;
  present_count: number;
  absent_count: number;
  unmarked_count: number;

  // Audit attribution
  started_by?: string | null;
  started_by_name?: string | null;
  completed_by?: string | null;
  completed_by_name?: string | null;
  last_action_by?: string | null;
  last_action_by_name?: string | null;
  last_action_at?: string | null;

  created_at: string;
  updated_at: string;
}

export interface CompetitionStatusHistory {
  id: string;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  schedule_id?: string | null;
  schedule_code?: string | null;
  venue_id?: string | null;
  venue_name?: string | null;
  previous_status: CompetitionExecutionStatus;
  new_status: CompetitionExecutionStatus;
  action: CompetitionActionType;
  reason?: string | null;
  performed_by_id?: string | null;
  performed_by_name: string;
  is_system_action: boolean;
  performed_at: string; // ISO string
}

export interface VenueLiveStatus {
  venue_id: string;
  venue_code: string;
  venue_name: string;
  venue_type: string;
  capacity?: number;
  event_day: 1 | 2 | 3;
  current_competition_name: string; // "Bhagavad Gita Parayanam" or "NO ACTIVE COMPETITION"
  current_competition_code?: string;
  current_schedule_id?: string;
  current_schedule_code?: string;
  current_status: CompetitionExecutionStatus | "IDLE";
  actual_start_time?: string;
  duration_formatted?: string;
  next_competition_name: string; // "Annamayya Keerthanalu" or "NO UPCOMING COMPETITION"
  next_competition_code?: string;
  next_start_time?: string;
  venue_activity: string; // e.g., "Active performance in progress", "No sessions scheduled today", etc.
  total_sessions_today: number;
  completed_sessions_today: number;
}

export interface LiveDashboardSummary {
  total_competitions: number;
  scheduled_competitions: number;
  registration_open: number;
  closing_soon: number;
  registration_closed: number;
  starting_soon: number;
  live_competitions: number;
  paused_competitions: number;
  completed_competitions: number;
  cancelled_competitions: number;
  total_venues: number;
  active_venues_count: number;
}

export interface StartCompetitionInput {
  schedule_id: string;
  user_id?: string;
  user_name: string;
}

export interface PauseCompetitionInput {
  schedule_id: string;
  reason: string;
  user_id?: string;
  user_name: string;
}

export interface ResumeCompetitionInput {
  schedule_id: string;
  user_id?: string;
  user_name: string;
}

export interface CompleteCompetitionInput {
  schedule_id: string;
  user_id?: string;
  user_name: string;
}

export interface CancelCompetitionInput {
  schedule_id: string;
  cancellation_reason: string;
  user_id?: string;
  user_name: string;
}

export interface RescheduleCompetitionInput {
  schedule_id: string;
  event_day: 1 | 2 | 3;
  event_date: string;
  start_time: string;
  end_time: string;
  venue_id: string;
  reason: string;
  user_id?: string;
  user_name: string;
}

export interface AdminCorrectionInput {
  schedule_id: string;
  target_status: CompetitionExecutionStatus;
  reason?: string;
  user_id?: string;
  user_name: string;
}

export interface LiveCompetitionFilterParams {
  event_day?: string;
  venue_id?: string;
  status?: string;
  search?: string;
}

export interface MultiSessionAggregation {
  competition_id: string;
  competition_code: string;
  competition_name: string;
  total_sessions: number;
  sessions: SessionExecution[];
  aggregated_status: CompetitionExecutionStatus;
  active_session_count: number;
  completed_session_count: number;
}
