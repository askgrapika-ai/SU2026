/**
 * Competition & Custom Venue Management Types for Bharatiya Samskruti Utsav 2026
 * Module: Phase 7
 */

import { StudentCategoryName } from "@/types/student";

export type CompetitionStatus =
  | "SCHEDULED"
  | "REGISTRATION_OPEN"
  | "CLOSING_SOON"
  | "REGISTRATION_CLOSED"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export type ParticipationFormat = "INDIVIDUAL" | "GROUP" | "BOTH";

export type VenueStatus = "ACTIVE" | "INACTIVE";

export interface Venue {
  id: string; // UUID primary key
  venue_code: string; // VEN-2026-XXXXX
  venue_name: string; // Manually entered by user
  venue_type: string; // Configurable (e.g. Auditorium, Hall, Stage, Classroom, Open Area)
  venue_description?: string | null;
  venue_location?: string | null;
  venue_status: VenueStatus;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  assigned_competitions_count?: number;
}

export interface Competition {
  id: string; // UUID primary key
  competition_code: string; // e.g. "COMP-01", "COMP-02"
  name_telugu: string;
  name_english: string;
  description: string;
  event_day: 1 | 2 | 3;
  event_date: string; // "17 December 2026", etc.
  participation_format: ParticipationFormat;
  eligible_categories: StudentCategoryName[];
  eligible_classes?: string[];
  venue_id?: string | null;
  venue_name?: string | null;
  venue_code?: string | null;
  status: CompetitionStatus;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
  // Computed counters
  registrations_count?: number;
  students_count?: number;
  teams_count?: number;
  coordinators_count?: number;
}

export interface CompetitionFilterParams {
  query?: string;
  event_day?: 1 | 2 | 3 | "ALL";
  category?: StudentCategoryName | "ALL";
  participation_format?: ParticipationFormat | "ALL";
  venue_id?: string;
  status?: CompetitionStatus | "ALL";
  is_active?: boolean | "ALL";
  page?: number;
  limit?: number;
  sort_by?: "competition_code" | "name_english" | "event_day" | "created_at";
  sort_direction?: "asc" | "desc";
}

export interface VenueFilterParams {
  query?: string;
  venue_type?: string | "ALL";
  venue_status?: VenueStatus | "ALL";
  page?: number;
  limit?: number;
  sort_by?: "venue_code" | "venue_name" | "created_at";
  sort_direction?: "asc" | "desc";
}

export interface CreateCompetitionInput {
  name_telugu: string;
  name_english: string;
  description: string;
  event_day: 1 | 2 | 3;
  participation_format: ParticipationFormat;
  eligible_categories: StudentCategoryName[];
  venue_id?: string | null;
  is_active?: boolean;
}

export interface UpdateCompetitionInput {
  name_telugu?: string;
  name_english?: string;
  description?: string;
  event_day?: 1 | 2 | 3;
  participation_format?: ParticipationFormat;
  eligible_categories?: StudentCategoryName[];
  venue_id?: string | null;
  status?: CompetitionStatus;
  is_active?: boolean;
}

export interface CreateVenueInput {
  venue_name: string;
  venue_type?: string;
  venue_description?: string | null;
  venue_location?: string | null;
}

export interface UpdateVenueInput {
  venue_name?: string;
  venue_type?: string;
  venue_description?: string | null;
  venue_location?: string | null;
  venue_status?: VenueStatus;
}

export interface CompetitionReportsData {
  total_competitions: number;
  active_competitions: number;
  inactive_competitions: number;
  day1_competitions: number;
  day2_competitions: number;
  day3_competitions: number;
  individual_competitions: number;
  group_competitions: number;
  both_format_competitions: number;
  total_assigned_venues: number;
  total_registrations_across_competitions: number;
  competitions_by_day: Array<{
    event_day: number;
    event_date: string;
    count: number;
    competitions: Array<{ code: string; name: string }>;
  }>;
  competitions_by_category: Array<{
    category_name: string;
    count: number;
  }>;
  competitions_by_venue: Array<{
    venue_id: string;
    venue_name: string;
    count: number;
  }>;
  competitions_registration_summary: Array<{
    competition_code: string;
    name_english: string;
    event_day: number;
    participation_format: string;
    registrations_count: number;
    students_count: number;
    teams_count: number;
    coordinators_count: number;
  }>;
}
