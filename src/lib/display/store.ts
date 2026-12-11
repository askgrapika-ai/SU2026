/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 13: Live Information Display Store & Aggregator
 *
 * Provides:
 * - Public display configuration management
 * - Announcements CRUD and expiry filtering
 * - Secure DTO assembly for public screen broadcasting
 * - Integration with Phase 8 (Schedules), Phase 9 (Cutoffs), Phase 12 (Live Execution)
 * - Strict zero-exposure of private participant and institutional data
 */

import {
  DisplaySettings,
  LiveAnnouncement,
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
  PublicDisplayPayload,
  PublicLiveCompetition,
  PublicUpcomingCompetition,
  PublicCompletedCompetition,
  PublicVenueStatus,
  PublicScheduleEntry,
  VenueLivePublicStatus,
} from "@/types/display";
import { getSessionExecutions } from "@/lib/live/store";
import { getVenues, getCompetitionById } from "@/lib/competitions/store";
import { getRegistrationCutoffs } from "@/lib/cutoffs/store";
import { getSchedules } from "@/lib/schedules/store";
import { EVENT_INFO } from "@/lib/constants";
import { getWinners } from "@/lib/winners/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

// ==============================================================================
// 1. IN-MEMORY STORES
// ==============================================================================

export const DEFAULT_CAMPUS_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Amalapuram,+Andhra+Pradesh+533201";

export const DEFAULT_VENUE_DIRECTIONS: Record<string, string> = {
  "ven-agk": "Akondi Trust Main Premises (AGK Premises) — Tap Open in Google Maps for turn-by-turn directions to this venue.",
  "ven-sa": "Sponsored Area Pavilion — Dedicated venue area; check Google Maps pin or contact Reception Helpdesk for exact street landmark.",
  "ven-od": "Open Dias Performance Ground — Dedicated outdoor stage venue (also Award Ceremony venue on 21 Dec).",
  "ven-all": "Multiple Competition Areas / Written & Exhibition Halls — Check your competition venue note or Google Maps pin.",
};

let displaySettings: DisplaySettings = {
  id: "default",
  is_enabled: true,
  active_event_day: 1,
  schedule_rotation_seconds: 20,
  show_upcoming: true,
  show_live: true,
  show_completed: false,
  show_announcements: true,
  announcement_speed: "normal",
  maintenance_message: "The live display is temporarily paused for stage updates. Competitions continue as scheduled.",
  campus_maps_url: DEFAULT_CAMPUS_MAPS_URL,
  venue_maps_urls: {},
  venue_directions: { ...DEFAULT_VENUE_DIRECTIONS },
  updated_at: new Date().toISOString(),
  updated_by: "system",
};

let nextAnnouncementSeq = 4;

let announcements: LiveAnnouncement[] = [
  {
    id: "ann-01",
    announcement_code: "ANN-2026-00001",
    title: "Stage Reporting Reminder",
    message: "Participants for upcoming morning sessions, please report to the venue coordination desk 15 minutes prior to scheduled start.",
    priority: "IMPORTANT",
    display_start: new Date(Date.now() - 3600 * 1000).toISOString(),
    display_end: new Date(Date.now() + 86400 * 1000 * 3).toISOString(),
    status: "PUBLISHED",
    created_by: "Admin (V. R. Sharma)",
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3600 * 1000).toISOString(),
  },
  {
    id: "ann-02",
    announcement_code: "ANN-2026-00002",
    title: "Registration Cutoff Alert",
    message: "Automatic spot & pre-registration closes strictly 10 minutes (T-10m) before each competition starts. Check the countdown timer.",
    priority: "URGENT",
    display_start: new Date(Date.now() - 1800 * 1000).toISOString(),
    display_end: new Date(Date.now() + 86400 * 1000 * 3).toISOString(),
    status: "PUBLISHED",
    created_by: "Registration Lead (K. S. Murthy)",
    created_at: new Date(Date.now() - 1800 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1800 * 1000).toISOString(),
  },
  {
    id: "ann-03",
    announcement_code: "ANN-2026-00003",
    title: "Lunch & Cultural Intermission",
    message: "Afternoon lunch intermission will be observed from 01:00 PM to 02:00 PM across all venues. Competitions resume at 02:00 PM.",
    priority: "NORMAL",
    display_start: new Date(Date.now() - 7200 * 1000).toISOString(),
    display_end: new Date(Date.now() + 86400 * 1000 * 3).toISOString(),
    status: "PUBLISHED",
    created_by: "Trust Office",
    created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7200 * 1000).toISOString(),
  },
];

// Helper: Sanitize text to prevent HTML injection
function sanitizeText(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ==============================================================================
// 2. DISPLAY SETTINGS ACCESSORS
// ==============================================================================

export function getDisplaySettings(): DisplaySettings {
  return {
    ...displaySettings,
    campus_maps_url: displaySettings.campus_maps_url || DEFAULT_CAMPUS_MAPS_URL,
    venue_maps_urls: { ...(displaySettings.venue_maps_urls || {}) },
    venue_directions: {
      ...DEFAULT_VENUE_DIRECTIONS,
      ...(displaySettings.venue_directions || {}),
    },
  };
}

export function updateDisplaySettings(
  input: Partial<DisplaySettings>,
  actorName: string = "Trust Admin"
): DisplaySettings {
  displaySettings = {
    ...displaySettings,
    ...input,
    campus_maps_url:
      input.campus_maps_url !== undefined
        ? input.campus_maps_url.trim() || DEFAULT_CAMPUS_MAPS_URL
        : displaySettings.campus_maps_url || DEFAULT_CAMPUS_MAPS_URL,
    venue_maps_urls: {
      ...(displaySettings.venue_maps_urls || {}),
      ...(input.venue_maps_urls || {}),
    },
    venue_directions: {
      ...DEFAULT_VENUE_DIRECTIONS,
      ...(displaySettings.venue_directions || {}),
      ...(input.venue_directions || {}),
    },
    updated_at: new Date().toISOString(),
    updated_by: actorName,
  };

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_name: actorName,
    action: "UPDATE",
    module: "Live Management",
    description: `Updated public display settings: active day Day ${displaySettings.active_event_day}, rotation ${displaySettings.schedule_rotation_seconds}s, enabled=${displaySettings.is_enabled}`,
    created_at: new Date().toISOString(),
  });

  return { ...displaySettings };
}

// ==============================================================================
// 3. ANNOUNCEMENTS ACCESSORS
// ==============================================================================

export function getAnnouncements(filter?: {
  status?: string;
  activeOnly?: boolean;
}): LiveAnnouncement[] {
  const nowMs = Date.now();
  let list = [...announcements];

  if (filter?.status) {
    list = list.filter((a) => a.status === filter.status);
  }

  if (filter?.activeOnly) {
    list = list.filter((a) => {
      if (a.status !== "PUBLISHED") return false;
      const startMs = new Date(a.display_start).getTime();
      const endMs = new Date(a.display_end).getTime();
      return nowMs >= startMs && nowMs <= endMs;
    });
  }

  // Sort by priority URGENT > IMPORTANT > NORMAL, then newest first
  const priorityWeight: Record<string, number> = { URGENT: 3, IMPORTANT: 2, NORMAL: 1 };
  list.sort((a, b) => {
    const pwDiff = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
    if (pwDiff !== 0) return pwDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return list;
}

export function getAnnouncementById(id: string): LiveAnnouncement | null {
  const ann = announcements.find((a) => a.id === id);
  return ann ? { ...ann } : null;
}

export function createAnnouncement(
  input: CreateAnnouncementInput,
  actorName: string = "Trust Admin"
): { success: boolean; message: string; announcement?: LiveAnnouncement } {
  if (!input.title || input.title.trim().length === 0) {
    return { success: false, message: "Announcement title is required." };
  }
  if (!input.message || input.message.trim().length === 0) {
    return { success: false, message: "Announcement message content is required." };
  }
  if (!input.display_end) {
    return { success: false, message: "Display end date/time is required." };
  }

  const code = `ANN-2026-${String(nextAnnouncementSeq++).padStart(5, "0")}`;
  const nowIso = new Date().toISOString();

  const newAnn: LiveAnnouncement = {
    id: `ann-${Date.now()}`,
    announcement_code: code,
    title: sanitizeText(input.title.trim()),
    message: sanitizeText(input.message.trim()),
    priority: input.priority || "NORMAL",
    display_start: input.display_start || nowIso,
    display_end: input.display_end,
    status: input.status || "PUBLISHED",
    created_by: actorName,
    created_at: nowIso,
    updated_at: nowIso,
  };

  announcements.unshift(newAnn);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_name: actorName,
    action: "CREATE",
    module: "Live Management",
    description: `Created public live announcement ${newAnn.announcement_code} (${newAnn.priority}): "${newAnn.title}"`,
    created_at: nowIso,
  });

  return { success: true, message: "Announcement created successfully.", announcement: newAnn };
}

export function updateAnnouncement(
  id: string,
  input: UpdateAnnouncementInput,
  actorName: string = "Trust Admin"
): { success: boolean; message: string; announcement?: LiveAnnouncement } {
  const idx = announcements.findIndex((a) => a.id === id);
  if (idx === -1) {
    return { success: false, message: `Announcement ${id} not found.` };
  }

  const existing = announcements[idx];
  const nowIso = new Date().toISOString();

  const updated: LiveAnnouncement = {
    ...existing,
    title: input.title !== undefined ? sanitizeText(input.title.trim()) : existing.title,
    message: input.message !== undefined ? sanitizeText(input.message.trim()) : existing.message,
    priority: input.priority || existing.priority,
    display_start: input.display_start || existing.display_start,
    display_end: input.display_end || existing.display_end,
    status: input.status || existing.status,
    updated_at: nowIso,
  };

  announcements[idx] = updated;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_name: actorName,
    action: "UPDATE",
    module: "Live Management",
    description: `Updated public live announcement ${updated.announcement_code}`,
    created_at: nowIso,
  });

  return { success: true, message: "Announcement updated successfully.", announcement: updated };
}

export function deleteAnnouncement(
  id: string,
  actorName: string = "Trust Admin"
): { success: boolean; message: string } {
  const idx = announcements.findIndex((a) => a.id === id);
  if (idx === -1) {
    return { success: false, message: `Announcement ${id} not found.` };
  }

  const ann = announcements[idx];
  announcements.splice(idx, 1);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_name: actorName,
    action: "DELETE",
    module: "Live Management",
    description: `Removed public live announcement ${ann.announcement_code} ("${ann.title}")`,
    created_at: new Date().toISOString(),
  });

  return { success: true, message: "Announcement removed successfully." };
}

// ==============================================================================
// 4. SECURE PUBLIC DISPLAY DATA AGGREGATOR
// ==============================================================================

/**
 * Compiles approved, sanitized data for the unified public display.
 * Strictly omits participant names, IDs, phone numbers, and internal logs.
 */
export function getPublicDisplayData(overrideDay?: 1 | 2 | 3): PublicDisplayPayload {
  const settings = getDisplaySettings();
  const activeDay: 1 | 2 | 3 = overrideDay || settings.active_event_day || 1;

  // Day dates lookup
  const dateMap: Record<1 | 2 | 3, string> = {
    1: "17 December 2026",
    2: "18 December 2026",
    3: "19 December 2026",
  };
  const currentDateStr = dateMap[activeDay] || "17 December 2026";

  // 1. Fetch Session Executions for the active day
  const sessions = getSessionExecutions({ event_day: String(activeDay) }).sessions;

  // 2. Fetch Registration Cutoffs for status alignment
  const cutoffs = getRegistrationCutoffs({ event_day: String(activeDay) as any });
  const cutoffMap = new Map<string, string>();
  cutoffs.forEach((c) => {
    if (c.schedule_id) cutoffMap.set(c.schedule_id, c.status);
    if (c.competition_id) cutoffMap.set(c.competition_id, c.status);
  });

  // 3. Fetch Venues strictly from the Venue Management database (ZERO invented venues)
  const rawVenues = getVenues({ limit: 100 }).venues;

  // A. Currently Running Competitions (LIVE or PAUSED)
  // Check active day first, then fallback to any active live sessions across the festival
  const allLive = getSessionExecutions().sessions.filter(
    (s) => s.status === "LIVE" || s.status === "PAUSED"
  );
  const dayLive = sessions.filter((s) => s.status === "LIVE" || s.status === "PAUSED");
  const displayLive = dayLive.length > 0 ? dayLive : allLive;

  const liveCompetitions: PublicLiveCompetition[] = displayLive
    .map((s) => ({
      schedule_id: s.schedule_id,
      schedule_code: s.schedule_code,
      competition_id: s.competition_id,
      competition_code: s.competition_code,
      competition_name_telugu: s.competition_name_telugu,
      competition_name_english: s.competition_name_english,
      participation_format: s.participation_format,
      event_day: s.event_day,
      event_date: s.event_date,
      venue_name: s.venue_name || "Unassigned Venue",
      scheduled_start_time: s.scheduled_start_time,
      actual_start_at: s.actual_start_at || null,
      status: s.status,
      elapsed_seconds: s.elapsed_seconds || 0,
      net_active_seconds: s.net_active_seconds || 0,
      is_overrun: !!s.is_overrun,
      pause_reason: s.current_pause_reason || null,
    }));

  // B. Completed Competitions (COMPLETED or CANCELLED)
  const allCompleted = getSessionExecutions().sessions.filter(
    (s) => s.status === "COMPLETED" || s.status === "CANCELLED"
  );
  const dayCompleted = sessions.filter(
    (s) => s.status === "COMPLETED" || s.status === "CANCELLED"
  );
  const displayCompleted = dayCompleted.length > 0 ? dayCompleted : allCompleted;

  const completedCompetitions: PublicCompletedCompetition[] = displayCompleted.map((s) => ({
    schedule_id: s.schedule_id,
    competition_name_telugu: s.competition_name_telugu,
    competition_name_english: s.competition_name_english,
    venue_name: s.venue_name || "Unassigned Venue",
    scheduled_start_time: s.scheduled_start_time,
    actual_start_at: s.actual_start_at || null,
    actual_completed_at: s.actual_completed_at || null,
    status: s.status,
    cancellation_reason: s.cancellation_reason || null,
  }));

  // C. Upcoming Competitions (STARTING_SOON, SCHEDULED, REGISTRATION_OPEN, REGISTRATION_CLOSED)
  // Sorted chronologically by scheduled_start_time
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const upcomingCompetitions: PublicUpcomingCompetition[] = sessions
    .filter(
      (s) =>
        s.status === "STARTING_SOON" ||
        s.status === "SCHEDULED" ||
        s.status === "REGISTRATION_OPEN" ||
        s.status === "CLOSING_SOON" ||
        s.status === "REGISTRATION_CLOSED"
    )
    .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time))
    .map((s) => {
      // Approximate time remaining
      const [h, m] = s.scheduled_start_time.split(":").map(Number);
      const schedMins = (h || 0) * 60 + (m || 0);
      let diffMins = schedMins - currentMinutes;
      if (diffMins < 0) diffMins = 0;

      const regStatus = cutoffMap.get(s.schedule_id) || cutoffMap.get(s.competition_id) || "CLOSED";

      return {
        schedule_id: s.schedule_id,
        competition_name_telugu: s.competition_name_telugu,
        competition_name_english: s.competition_name_english,
        venue_name: s.venue_name || "Unassigned Venue",
        scheduled_start_time: s.scheduled_start_time,
        time_remaining_seconds: diffMins * 60,
        status: s.status,
        registration_status: regStatus,
      };
    });

  // C. Venue-Wise Live Status
  // If NO venues exist, return empty array so that the UI can show the required empty state
  const venueStatuses: PublicVenueStatus[] = rawVenues.map((v) => {
    const venueSessions = sessions.filter((s) => s.venue_id === v.id);

    const currentLive = venueSessions.find((s) => s.status === "LIVE" || s.status === "PAUSED");
    const nextQueued = venueSessions
      .filter(
        (s) =>
          s.status === "STARTING_SOON" ||
          s.status === "SCHEDULED" ||
          s.status === "REGISTRATION_OPEN" ||
          s.status === "CLOSING_SOON" ||
          s.status === "REGISTRATION_CLOSED"
      )
      .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time))[0];

    const completedAll =
      venueSessions.length > 0 && venueSessions.every((s) => s.status === "COMPLETED");

    let status: VenueLivePublicStatus = "NO SCHEDULE";
    let activityNote = "No sessions scheduled today";

    if (currentLive) {
      status = currentLive.status === "PAUSED" ? "PAUSED" : "LIVE";
      activityNote =
        currentLive.status === "PAUSED"
          ? `Temporarily paused (${currentLive.current_pause_reason || "Check in progress"})`
          : "Performance underway on stage";
    } else if (nextQueued) {
      status = "UPCOMING";
      activityNote = `Next at ${nextQueued.scheduled_start_time}`;
    } else if (completedAll) {
      status = "COMPLETED";
      activityNote = "All scheduled sessions completed";
    }

    return {
      venue_id: v.id,
      venue_code: v.venue_code,
      venue_name: v.venue_name,
      current_competition: currentLive
        ? `${currentLive.competition_name_telugu} (${currentLive.competition_name_english})`
        : "None (Stage Available)",
      next_competition: nextQueued
        ? `${nextQueued.competition_name_telugu} (${nextQueued.competition_name_english})`
        : "None Scheduled",
      scheduled_time: currentLive
        ? `${currentLive.scheduled_start_time} - ${currentLive.scheduled_end_time}`
        : nextQueued
        ? `${nextQueued.scheduled_start_time} - ${nextQueued.scheduled_end_time}`
        : "—",
      status,
      activity_note: activityNote,
    };
  });

  // D. Full Competition Schedule for Active Day
  // Chronologically ordered
  const schedule: PublicScheduleEntry[] = sessions
    .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time))
    .map((s) => {
      const comp = getCompetitionById(s.competition_id)?.competition;
      const catStr = comp?.eligible_categories?.join(", ") || "All Categories";
      const regStatus = cutoffMap.get(s.schedule_id) || cutoffMap.get(s.competition_id) || "CLOSED";

      return {
        schedule_id: s.schedule_id,
        schedule_code: s.schedule_code,
        competition_name_telugu: s.competition_name_telugu,
        competition_name_english: s.competition_name_english,
        category: catStr,
        participation_format: s.participation_format,
        scheduled_start_time: s.scheduled_start_time,
        scheduled_end_time: s.scheduled_end_time,
        venue_name: s.venue_name || "Unassigned Venue",
        registration_status: regStatus,
        execution_status: s.status,
      };
    });

  // E. Live Active Announcements (only non-expired published ones)
  const activeAnnouncements = getAnnouncements({ activeOnly: true });

  const nowIST = new Date().toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const declaredWinners = getWinners().data.map((w) => ({
    id: w.id,
    competition_name_english: w.competition_name_english,
    competition_name_telugu: w.competition_name_telugu,
    category_name: w.category_name,
    prize_title_english: w.prize_title_english,
    prize_title_telugu: w.prize_title_telugu,
    prize_rank: w.prize_rank,
    token_number: w.token_number,
    student_name: w.student_name,
    institution_name: w.institution_name,
    event_day: w.event_day,
  }));

  return {
    settings,
    liveCompetitions,
    upcomingCompetitions,
    completedCompetitions,
    venueStatuses,
    schedule,
    announcements: activeAnnouncements,
    eventInfo: {
      nameEnglish: EVENT_INFO.nameEnglish,
      nameTelugu: EVENT_INFO.name,
      dates: EVENT_INFO.dates,
      organization: EVENT_INFO.organization,
      contactPhone: "98854 50524",
      website: "akonditrust.com",
      activeDay,
      currentDate: currentDateStr,
    },
    serverTimeIST: nowIST,
    winners: declaredWinners,
  };
}

export function getDisplaySnapshot() {
  return {
    displaySettings: { ...displaySettings },
    announcements: [...announcements],
    nextAnnouncementSeq,
  };
}

export function hydrateDisplaySnapshot(snap: {
  displaySettings?: DisplaySettings;
  announcements?: LiveAnnouncement[];
  nextAnnouncementSeq?: number;
}) {
  if (snap.displaySettings) {
    displaySettings = {
      ...displaySettings,
      ...snap.displaySettings,
      campus_maps_url:
        snap.displaySettings.campus_maps_url || displaySettings.campus_maps_url || DEFAULT_CAMPUS_MAPS_URL,
      venue_maps_urls: {
        ...(displaySettings.venue_maps_urls || {}),
        ...(snap.displaySettings.venue_maps_urls || {}),
      },
      venue_directions: {
        ...DEFAULT_VENUE_DIRECTIONS,
        ...(displaySettings.venue_directions || {}),
        ...(snap.displaySettings.venue_directions || {}),
      },
    };
  }
  if (Array.isArray(snap.announcements)) {
    announcements = [...snap.announcements];
  }
  if (typeof snap.nextAnnouncementSeq === "number" && snap.nextAnnouncementSeq > nextAnnouncementSeq) {
    nextAnnouncementSeq = snap.nextAnnouncementSeq;
  }
}
