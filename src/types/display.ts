/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 13: Live Information Display Types & Interfaces
 */

import { CompetitionExecutionStatus } from "./live";

export type AnnouncementPriority = "NORMAL" | "IMPORTANT" | "URGENT";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface DisplaySettings {
  id: string;
  is_enabled: boolean;
  active_event_day: 1 | 2 | 3;
  schedule_rotation_seconds: number;
  show_upcoming: boolean;
  show_live: boolean;
  show_completed: boolean;
  show_announcements: boolean;
  announcement_speed: "slow" | "normal" | "fast";
  maintenance_message: string;
  campus_maps_url?: string;
  venue_maps_urls?: Record<string, string>;
  venue_directions?: Record<string, string>;
  updated_at: string;
  updated_by: string;
}

export interface LiveAnnouncement {
  id: string;
  announcement_code: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  display_start: string;
  display_end: string;
  status: AnnouncementStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAnnouncementInput {
  title: string;
  message: string;
  priority: AnnouncementPriority;
  display_start: string;
  display_end: string;
  status?: AnnouncementStatus;
}

export interface UpdateAnnouncementInput {
  title?: string;
  message?: string;
  priority?: AnnouncementPriority;
  display_start?: string;
  display_end?: string;
  status?: AnnouncementStatus;
}

export interface PublicLiveCompetition {
  schedule_id: string;
  schedule_code: string;
  competition_id: string;
  competition_code: string;
  competition_name_telugu: string;
  competition_name_english: string;
  participation_format: string;
  event_day: 1 | 2 | 3;
  event_date: string;
  venue_name: string;
  scheduled_start_time: string;
  actual_start_at: string | null;
  status: CompetitionExecutionStatus;
  elapsed_seconds: number;
  net_active_seconds: number;
  is_overrun: boolean;
  pause_reason?: string | null;
}

export interface PublicUpcomingCompetition {
  schedule_id: string;
  competition_name_telugu: string;
  competition_name_english: string;
  venue_name: string;
  scheduled_start_time: string;
  time_remaining_seconds: number;
  status: CompetitionExecutionStatus;
  registration_status: string;
}

export interface PublicCompletedCompetition {
  schedule_id: string;
  competition_name_telugu: string;
  competition_name_english: string;
  venue_name: string;
  scheduled_start_time: string;
  actual_start_at: string | null;
  actual_completed_at: string | null;
  status: CompetitionExecutionStatus;
  cancellation_reason?: string | null;
}

export type VenueLivePublicStatus =
  | "LIVE"
  | "UPCOMING"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO SCHEDULE";

export interface PublicVenueStatus {
  venue_id: string;
  venue_code: string;
  venue_name: string;
  current_competition: string;
  next_competition: string;
  scheduled_time: string;
  status: VenueLivePublicStatus;
  activity_note?: string;
}

export interface PublicScheduleEntry {
  schedule_id: string;
  schedule_code: string;
  competition_name_telugu: string;
  competition_name_english: string;
  category: string;
  participation_format: string;
  scheduled_start_time: string;
  scheduled_end_time: string;
  venue_name: string;
  registration_status: string;
  execution_status: CompetitionExecutionStatus;
}

export interface PublicDisplayPayload {
  settings: DisplaySettings;
  liveCompetitions: PublicLiveCompetition[];
  upcomingCompetitions: PublicUpcomingCompetition[];
  completedCompetitions: PublicCompletedCompetition[];
  venueStatuses: PublicVenueStatus[];
  schedule: PublicScheduleEntry[];
  announcements: LiveAnnouncement[];
  eventInfo: {
    nameEnglish: string;
    nameTelugu: string;
    dates: string;
    organization: string;
    contactPhone: string;
    website: string;
    activeDay: 1 | 2 | 3;
    currentDate: string;
  };
  serverTimeIST: string;
  winners?: {
    id: string;
    competition_name_english: string;
    competition_name_telugu: string;
    category_name: string;
    prize_title_english: string;
    prize_title_telugu: string;
    prize_rank: string;
    token_number: string;
    student_name: string;
    institution_name: string;
    event_day: number;
  }[];
}
