/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 9: Registration Automation & Automatic Cutoff Management
 * TypeScript Types & Interfaces
 */

export type RegistrationCutoffStatus =
  | "OPEN"
  | "CLOSING_SOON"
  | "FIVE_MINUTES_LEFT"
  | "CLOSED"
  | "EXTENDED"
  | "REOPENED"
  | "MANUALLY_CLOSED";

export type OverrideType =
  | "NONE"
  | "EXTENDED"
  | "REOPENED"
  | "MANUALLY_CLOSED";

export type CutoffActionType =
  | "SCHEDULE_INITIALIZED"
  | "SCHEDULE_CHANGED"
  | "EXTENDED"
  | "REOPENED"
  | "MANUALLY_CLOSED"
  | "RESET_TO_AUTOMATIC"
  | "UNSCHEDULED_PERMISSION_TOGGLED";

export interface RegistrationCutoff {
  id: string;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  competition_name_telugu: string;
  participation_format: "INDIVIDUAL" | "GROUP" | "BOTH";
  
  // Schedule Linkage (Optional if unscheduled)
  schedule_id?: string | null;
  schedule_code?: string | null;
  event_day?: 1 | 2 | 3 | null;
  event_date?: string | null; // e.g. "2026-12-17"
  venue_id?: string | null;
  venue_name?: string | null;
  venue_code?: string | null;
  
  // Timing attributes (IST)
  scheduled_start_time?: string | null; // "10:00"
  automatic_cutoff_time?: string | null; // "09:50"
  automatic_cutoff_at?: string | null; // ISO "2026-12-17T09:50:00+05:30"
  effective_cutoff_at?: string | null; // ISO
  effective_cutoff_time?: string | null; // "09:50" or "10:15"
  
  // Override state
  override_type: OverrideType;
  override_reason?: string | null;
  override_updated_at?: string | null;
  override_updated_by?: string | null;
  
  // Availability & Settings
  is_accepting_registrations: boolean;
  allow_unscheduled_registration: boolean;
  
  // Dynamic Evaluated Status & Countdown
  status: RegistrationCutoffStatus;
  remaining_ms: number;
  remaining_formatted: string; // "00:07:35" or "EXPIRED" or "NO SCHEDULE"
  
  created_at: string;
  updated_at: string;
}

export interface RegistrationCutoffHistory {
  id: string;
  cutoff_id: string;
  competition_id: string;
  competition_code: string;
  competition_name_english: string;
  schedule_id?: string | null;
  schedule_code?: string | null;
  action_type: CutoffActionType;
  previous_cutoff_at?: string | null;
  new_cutoff_at?: string | null;
  reason: string;
  performed_by: string;
  performed_by_id?: string | null;
  created_at: string;
}

export interface CutoffSummaryStats {
  total_competitions: number;
  open_count: number;
  closing_soon_count: number;
  five_minutes_count: number;
  closed_count: number;
  extended_count: number;
  reopened_count: number;
  manually_closed_count: number;
  unscheduled_count: number;
}

export interface ExtendCutoffInput {
  competition_id: string;
  schedule_id?: string | null;
  new_cutoff_time: string; // "HH:MM" or ISO string
  reason: string;
}

export interface ReopenCutoffInput {
  competition_id: string;
  schedule_id?: string | null;
  new_cutoff_time: string; // "HH:MM" or ISO string
  reason: string;
}

export interface ManualCloseInput {
  competition_id: string;
  schedule_id?: string | null;
  reason: string;
}

export interface ResetCutoffInput {
  competition_id: string;
  schedule_id?: string | null;
}

export interface ToggleUnscheduledInput {
  competition_id: string;
  allow_unscheduled: boolean;
  reason?: string;
}

export interface CutoffFilterParams {
  search?: string;
  event_day?: number | string;
  venue_id?: string;
  status?: string;
  participation_format?: string;
  is_scheduled?: boolean | string;
}

export interface CutoffCheckResult {
  is_allowed: boolean;
  reason?: string;
  status: RegistrationCutoffStatus;
  effective_cutoff_formatted?: string;
  is_accepting_registrations: boolean;
  requires_session_allocation?: boolean;
}
