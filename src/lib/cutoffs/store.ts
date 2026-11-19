/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 9: Registration Automation & Automatic Cutoff Store & Engine
 */

import {
  RegistrationCutoff,
  RegistrationCutoffHistory,
  CutoffSummaryStats,
  ExtendCutoffInput,
  ReopenCutoffInput,
  ManualCloseInput,
  CutoffFilterParams,
  CutoffCheckResult,
  RegistrationCutoffStatus,
  OverrideType,
} from "@/types/cutoff";
import { INITIAL_COMPETITIONS_CATALOG, getCompetitionById } from "@/lib/competitions/store";
import { getSchedules } from "@/lib/schedules/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import { registerCutoffValidator } from "@/lib/registrations/store";

export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(mins: number): string {
  const normalized = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

export function computeCutoffTime(startTimeStr: string): string {
  const mins = timeToMinutes(startTimeStr);
  const cutoffMins = mins - 10;
  return minutesToTime(cutoffMins < 0 ? cutoffMins + 1440 : cutoffMins);
}

// ==============================================================================
// 1. IN-MEMORY STORES
// ==============================================================================

let cutoffs: RegistrationCutoff[] = [];
let cutoffHistory: RegistrationCutoffHistory[] = [];

// Simulated Reference Time for Testing / Demonstrations (optional ISO string)
// If set, evaluateCutoffStatus will use this simulated time instead of real wall clock.
let simulatedReferenceTime: string | null = null;

export function setSimulatedReferenceTime(isoString: string | null) {
  simulatedReferenceTime = isoString;
}

export function getSimulatedReferenceTime(): string | null {
  return simulatedReferenceTime;
}

/**
 * Returns authoritative server time in Asia/Kolkata (IST).
 */
export function getAuthoritativeTime(): { iso: string; epoch: number; ist_formatted: string } {
  const now = simulatedReferenceTime ? new Date(simulatedReferenceTime) : new Date();
  
  const istFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return {
    iso: now.toISOString(),
    epoch: now.getTime(),
    ist_formatted: istFormatter.format(now),
  };
}

/**
 * Helper to construct an ISO string for an event day and time in IST (+05:30)
 */
export function constructISTDatetime(eventDay: 1 | 2 | 3 | number, timeStr: string): string {
  const dateMap: Record<number, string> = {
    1: "2026-12-17",
    2: "2026-12-18",
    3: "2026-12-19",
  };
  const dateStr = dateMap[eventDay] || "2026-12-17";
  const [h, m] = timeStr.split(":");
  const paddedH = (h || "00").padStart(2, "0");
  const paddedM = (m || "00").padStart(2, "0");
  return `${dateStr}T${paddedH}:${paddedM}:00+05:30`;
}

/**
 * Helper to format milliseconds to HH:MM:SS
 */
export function formatMillisecondsToCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [
    hours.toString().padStart(2, "0"),
    minutes.toString().padStart(2, "0"),
    seconds.toString().padStart(2, "0"),
  ].join(":");
}

// ==============================================================================
// 2. INITIALIZATION / SYNCHRONIZATION WITH PHASE 7 & 8
// ==============================================================================

export function ensureCutoffsInitialized() {
  registerCutoffValidator(checkRegistrationAllowed);
  if (cutoffs.length > 0) return;

  const schedules = getSchedules({ limit: 100 }).schedules;
  const comps = INITIAL_COMPETITIONS_CATALOG;

  for (const comp of comps) {
    // Find all active schedules for this competition
    const compSchedules = schedules.filter(
      (s) => (s.competition_id === comp.id || s.competition_code === comp.competition_code) && s.status !== "CANCELLED"
    );

    if (compSchedules.length === 0) {
      // Unscheduled competition
      const cutoffId = `cutoff-unsched-${comp.id}`;
      cutoffs.push({
        id: cutoffId,
        competition_id: comp.id,
        competition_code: comp.competition_code,
        competition_name_english: comp.name_english,
        competition_name_telugu: comp.name_telugu,
        participation_format: comp.participation_format,
        schedule_id: null,
        schedule_code: null,
        event_day: comp.event_day,
        event_date: comp.event_day === 1 ? "2026-12-17" : comp.event_day === 2 ? "2026-12-18" : "2026-12-19",
        venue_id: null,
        venue_name: null,
        venue_code: null,
        scheduled_start_time: null,
        automatic_cutoff_time: null,
        automatic_cutoff_at: null,
        effective_cutoff_at: null,
        effective_cutoff_time: null,
        override_type: "NONE",
        override_reason: null,
        override_updated_at: null,
        override_updated_by: null,
        is_accepting_registrations: false, // Default: unscheduled blocked
        allow_unscheduled_registration: false,
        status: "CLOSED",
        remaining_ms: 0,
        remaining_formatted: "SCHEDULE NOT AVAILABLE",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } else {
      // Create a cutoff record for each scheduled session
      for (const sched of compSchedules) {
        const cutoffId = `cutoff-${sched.id}`;
        const autoCutoffTime = sched.registration_cutoff_time || computeCutoffTime(sched.start_time);
        const autoCutoffAt = constructISTDatetime(sched.event_day, autoCutoffTime);

        cutoffs.push({
          id: cutoffId,
          competition_id: comp.id,
          competition_code: comp.competition_code,
          competition_name_english: comp.name_english,
          competition_name_telugu: comp.name_telugu,
          participation_format: comp.participation_format,
          schedule_id: sched.id,
          schedule_code: sched.schedule_code,
          event_day: sched.event_day,
          event_date: sched.event_date,
          venue_id: sched.venue_id,
          venue_name: sched.venue_name,
          venue_code: sched.venue_code,
          scheduled_start_time: sched.start_time,
          automatic_cutoff_time: autoCutoffTime,
          automatic_cutoff_at: autoCutoffAt,
          effective_cutoff_at: autoCutoffAt,
          effective_cutoff_time: autoCutoffTime,
          override_type: "NONE",
          override_reason: null,
          override_updated_at: null,
          override_updated_by: null,
          is_accepting_registrations: true,
          allow_unscheduled_registration: false,
          status: "OPEN",
          remaining_ms: 0,
          remaining_formatted: "CALCULATING...",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
    }
  }

  // Pre-seed an initial history entry
  cutoffHistory.push({
    id: `hist-init-${Date.now()}`,
    cutoff_id: cutoffs[0]?.id || "system",
    competition_id: comps[0]?.id || "comp-01",
    competition_code: comps[0]?.competition_code || "COMP-01",
    competition_name_english: comps[0]?.name_english || "Bhagavad Gita",
    action_type: "SCHEDULE_INITIALIZED",
    previous_cutoff_at: null,
    new_cutoff_at: cutoffs[0]?.automatic_cutoff_at || null,
    reason: "Initial festival schedule and automatic T-10m cutoffs loaded.",
    performed_by: "SYSTEM",
    created_at: new Date().toISOString(),
  });
}

// ==============================================================================
// 3. DYNAMIC STATUS & COUNTDOWN EVALUATION ENGINE
// ==============================================================================

/**
 * Re-evaluates a cutoff record against the authoritative time.
 * Calculates status, availability, remaining milliseconds, and formatted string.
 */
export function evaluateCutoffRecord(cutoff: RegistrationCutoff): RegistrationCutoff {
  const authTime = getAuthoritativeTime();
  const nowMs = authTime.epoch;

  // Case A: Unscheduled Competition
  if (!cutoff.schedule_id || !cutoff.effective_cutoff_at) {
    if (cutoff.allow_unscheduled_registration) {
      return {
        ...cutoff,
        status: "OPEN",
        is_accepting_registrations: true,
        remaining_ms: Infinity,
        remaining_formatted: "NO AUTOMATIC CUTOFF",
      };
    } else {
      return {
        ...cutoff,
        status: "CLOSED",
        is_accepting_registrations: false,
        remaining_ms: 0,
        remaining_formatted: "SCHEDULE NOT AVAILABLE",
      };
    }
  }

  // Case B: Scheduled Competition with Cutoff Timestamp
  const cutoffMs = new Date(cutoff.effective_cutoff_at).getTime();
  const deltaMs = cutoffMs - nowMs;

  // Check Manual Closure Override first
  if (cutoff.override_type === "MANUALLY_CLOSED") {
    return {
      ...cutoff,
      status: "MANUALLY_CLOSED",
      is_accepting_registrations: false,
      remaining_ms: 0,
      remaining_formatted: "MANUALLY CLOSED",
    };
  }

  // Cutoff timestamp has passed (T >= Cutoff)
  if (deltaMs <= 0) {
    return {
      ...cutoff,
      status: "CLOSED",
      is_accepting_registrations: false,
      remaining_ms: 0,
      remaining_formatted: "REGISTRATION CLOSED",
    };
  }

  // Active Overrides (T < Cutoff)
  if (cutoff.override_type === "EXTENDED") {
    return {
      ...cutoff,
      status: "EXTENDED",
      is_accepting_registrations: true,
      remaining_ms: deltaMs,
      remaining_formatted: formatMillisecondsToCountdown(deltaMs),
    };
  }

  if (cutoff.override_type === "REOPENED") {
    return {
      ...cutoff,
      status: "REOPENED",
      is_accepting_registrations: true,
      remaining_ms: deltaMs,
      remaining_formatted: formatMillisecondsToCountdown(deltaMs),
    };
  }

  // Standard Automatic Progression (override_type === "NONE")
  const tenMinutesMs = 10 * 60 * 1000;
  const fiveMinutesMs = 5 * 60 * 1000;

  let computedStatus: RegistrationCutoffStatus = "OPEN";

  if (deltaMs <= fiveMinutesMs) {
    computedStatus = "FIVE_MINUTES_LEFT";
  } else if (deltaMs <= tenMinutesMs) {
    computedStatus = "CLOSING_SOON";
  } else {
    computedStatus = "OPEN";
  }

  return {
    ...cutoff,
    status: computedStatus,
    is_accepting_registrations: true,
    remaining_ms: deltaMs,
    remaining_formatted: formatMillisecondsToCountdown(deltaMs),
  };
}

// ==============================================================================
// 4. QUERY API
// ==============================================================================

export function getRegistrationCutoffs(params: CutoffFilterParams = {}): RegistrationCutoff[] {
  ensureCutoffsInitialized();

  let result = cutoffs.map(evaluateCutoffRecord);

  // Filter by search query
  if (params.search) {
    const q = params.search.toLowerCase().trim();
    result = result.filter(
      (c) =>
        c.competition_name_english.toLowerCase().includes(q) ||
        c.competition_code.toLowerCase().includes(q) ||
        (c.venue_name && c.venue_name.toLowerCase().includes(q)) ||
        (c.schedule_code && c.schedule_code.toLowerCase().includes(q))
    );
  }

  // Filter by event day
  if (params.event_day && params.event_day !== "ALL") {
    result = result.filter((c) => String(c.event_day) === String(params.event_day));
  }

  // Filter by venue
  if (params.venue_id && params.venue_id !== "ALL") {
    result = result.filter((c) => c.venue_id === params.venue_id);
  }

  // Filter by status
  if (params.status && params.status !== "ALL") {
    result = result.filter((c) => c.status === params.status);
  }

  // Filter by participation format
  if (params.participation_format && params.participation_format !== "ALL") {
    result = result.filter(
      (c) => c.participation_format === params.participation_format || c.participation_format === "BOTH"
    );
  }

  // Filter by scheduled state
  if (params.is_scheduled !== undefined && params.is_scheduled !== "ALL") {
    const wantScheduled = String(params.is_scheduled) === "true";
    result = result.filter((c) => (c.schedule_id !== null) === wantScheduled);
  }

  return result;
}

export function getRegistrationCutoffById(id: string): RegistrationCutoff | null {
  ensureCutoffsInitialized();
  const record = cutoffs.find((c) => c.id === id);
  return record ? evaluateCutoffRecord(record) : null;
}

export function getRegistrationCutoffByCompetitionId(
  competitionId: string,
  scheduleId?: string | null
): RegistrationCutoff | null {
  ensureCutoffsInitialized();
  
  if (scheduleId) {
    const match = cutoffs.find(
      (c) => (c.competition_id === competitionId || c.competition_code === competitionId) && c.schedule_id === scheduleId
    );
    if (match) return evaluateCutoffRecord(match);
  }

  // If no scheduleId passed, find all records for this competition
  const matches = cutoffs.filter(
    (c) => c.competition_id === competitionId || c.competition_code === competitionId
  );

  if (matches.length === 0) return null;
  // If single match, return it
  if (matches.length === 1) return evaluateCutoffRecord(matches[0]);

  // Multiple sessions exist: return first active one, or first match
  return evaluateCutoffRecord(matches[0]);
}

export function getCutoffSummaryStats(): CutoffSummaryStats {
  ensureCutoffsInitialized();
  const list = cutoffs.map(evaluateCutoffRecord);

  return {
    total_competitions: list.length,
    open_count: list.filter((c) => c.status === "OPEN").length,
    closing_soon_count: list.filter((c) => c.status === "CLOSING_SOON").length,
    five_minutes_count: list.filter((c) => c.status === "FIVE_MINUTES_LEFT").length,
    closed_count: list.filter((c) => c.status === "CLOSED").length,
    extended_count: list.filter((c) => c.status === "EXTENDED").length,
    reopened_count: list.filter((c) => c.status === "REOPENED").length,
    manually_closed_count: list.filter((c) => c.status === "MANUALLY_CLOSED").length,
    unscheduled_count: list.filter((c) => !c.schedule_id).length,
  };
}

export function getCutoffHistory(competitionId?: string): RegistrationCutoffHistory[] {
  ensureCutoffsInitialized();
  if (competitionId) {
    return cutoffHistory.filter(
      (h) => h.competition_id === competitionId || h.competition_code === competitionId
    );
  }
  return [...cutoffHistory].reverse();
}

// ==============================================================================
// 5. AUTHORITATIVE BACKEND ENFORCEMENT GATEKEEPER
// ==============================================================================

/**
 * Checks whether registration is permitted for a given competition right now.
 * This function is invoked inside registration creation and bulk import.
 */
export function checkRegistrationAllowed(
  competitionIdOrCode: string,
  scheduleId?: string | null
): CutoffCheckResult {
  ensureCutoffsInitialized();

  // Find all cutoff records for this competition
  const matchingRecords = cutoffs.filter(
    (c) => c.competition_id === competitionIdOrCode || c.competition_code === competitionIdOrCode
  );

  if (matchingRecords.length === 0) {
    return {
      is_allowed: false,
      reason: `Competition record not found: ${competitionIdOrCode}`,
      status: "CLOSED",
      is_accepting_registrations: false,
    };
  }

  // Multiple sessions rule:
  // If multiple sessions exist and registration has not been allocated to a specific session,
  // do not arbitrarily pick one. Flag session allocation requirement.
  if (matchingRecords.length > 1 && !scheduleId) {
    return {
      is_allowed: false,
      requires_session_allocation: true,
      reason: `Multiple scheduled sessions exist for this competition (${matchingRecords.length} sessions). Please allocate registration to a specific session slot to evaluate cutoff.`,
      status: "CLOSING_SOON",
      is_accepting_registrations: false,
    };
  }

  // Select the specific record
  const targetRecord = scheduleId
    ? matchingRecords.find((c) => c.schedule_id === scheduleId) || matchingRecords[0]
    : matchingRecords[0];

  const evaluated = evaluateCutoffRecord(targetRecord);

  // Case 1: Unscheduled Competition
  if (!evaluated.schedule_id || !evaluated.effective_cutoff_at) {
    if (evaluated.allow_unscheduled_registration) {
      return {
        is_allowed: true,
        reason: "Registration accepted. Notice: Competition is unscheduled; no automatic cutoff is currently active.",
        status: "OPEN",
        effective_cutoff_formatted: "NO AUTOMATIC CUTOFF",
        is_accepting_registrations: true,
      };
    } else {
      return {
        is_allowed: false,
        reason: `Registration Closed: ${evaluated.competition_name_english} has not been scheduled yet and unscheduled registration is disabled by administration.`,
        status: "CLOSED",
        effective_cutoff_formatted: "SCHEDULE NOT AVAILABLE",
        is_accepting_registrations: false,
      };
    }
  }

  // Case 2: Manually Closed Override
  if (evaluated.override_type === "MANUALLY_CLOSED" || !evaluated.is_accepting_registrations) {
    return {
      is_allowed: false,
      reason: `Registration Closed: ${evaluated.competition_name_english} was manually closed by administration. Reason: ${evaluated.override_reason || "Administrative directive."}`,
      status: "MANUALLY_CLOSED",
      effective_cutoff_formatted: evaluated.effective_cutoff_time || "CLOSED",
      is_accepting_registrations: false,
    };
  }

  // Case 3: Cutoff Timestamp Passed
  if (evaluated.remaining_ms <= 0) {
    return {
      is_allowed: false,
      reason: `Registration Closed: The registration deadline for ${evaluated.competition_name_english} has expired (Cutoff was ${evaluated.effective_cutoff_time} IST). New submissions are strictly rejected.`,
      status: "CLOSED",
      effective_cutoff_formatted: evaluated.effective_cutoff_time || "CLOSED",
      is_accepting_registrations: false,
    };
  }

  // Case 4: Registration is Open / Extended / Reopened
  return {
    is_allowed: true,
    status: evaluated.status,
    effective_cutoff_formatted: `${evaluated.effective_cutoff_time} IST`,
    is_accepting_registrations: true,
  };
}

// ==============================================================================
// 6. ADMINISTRATIVE OVERRIDE OPERATIONS
// ==============================================================================

/**
 * A. Extend Registration Deadline
 */
export function extendCutoff(
  input: ExtendCutoffInput,
  actor: { name: string; id?: string } = { name: "Admin User" }
): { success: boolean; data?: RegistrationCutoff; error?: string } {
  ensureCutoffsInitialized();

  if (!input.reason || input.reason.trim().length < 3) {
    return { success: false, error: "A valid administrative reason is required for extending the deadline." };
  }

  const recordIndex = cutoffs.findIndex(
    (c) =>
      (c.competition_id === input.competition_id || c.id === input.competition_id) &&
      (!input.schedule_id || c.schedule_id === input.schedule_id)
  );

  if (recordIndex === -1) {
    return { success: false, error: "Registration cutoff record not found." };
  }

  const record = cutoffs[recordIndex];
  const prevCutoffAt = record.effective_cutoff_at;

  // Construct new cutoff ISO timestamp
  let newCutoffAt: string;
  let newCutoffTime: string;

  if (input.new_cutoff_time.includes("T")) {
    newCutoffAt = input.new_cutoff_time;
    const dateObj = new Date(input.new_cutoff_time);
    newCutoffTime = `${dateObj.getHours().toString().padStart(2, "0")}:${dateObj.getMinutes().toString().padStart(2, "0")}`;
  } else {
    newCutoffTime = input.new_cutoff_time;
    newCutoffAt = constructISTDatetime(record.event_day || 1, input.new_cutoff_time);
  }

  // Validate that new cutoff is strictly in the future relative to current time or previous cutoff
  const newCutoffEpoch = new Date(newCutoffAt).getTime();
  const currentEpoch = getAuthoritativeTime().epoch;

  if (newCutoffEpoch <= currentEpoch) {
    return {
      success: false,
      error: `New extended deadline (${newCutoffTime} IST) must be in the future. Current server time is past this window.`,
    };
  }

  const updatedRecord: RegistrationCutoff = {
    ...record,
    effective_cutoff_at: newCutoffAt,
    effective_cutoff_time: newCutoffTime,
    override_type: "EXTENDED",
    override_reason: input.reason,
    override_updated_at: new Date().toISOString(),
    override_updated_by: actor.name,
    is_accepting_registrations: true,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  // Record Cutoff History
  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    schedule_id: record.schedule_id,
    schedule_code: record.schedule_code,
    action_type: "EXTENDED",
    previous_cutoff_at: prevCutoffAt,
    new_cutoff_at: newCutoffAt,
    reason: input.reason,
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  // Log in administrative audit logs
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: actor.id || "usr-admin",
    user_name: actor.name,
    action: "edit",
    module: "Registrations",
    record_id: record.competition_code,
    description: `Extended registration deadline for ${record.competition_name_english} to ${newCutoffTime} IST. Reason: ${input.reason}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, data: evaluateCutoffRecord(updatedRecord) };
}

/**
 * B. Reopen Registration
 */
export function reopenCutoff(
  input: ReopenCutoffInput,
  actor: { name: string; id?: string } = { name: "Admin User" }
): { success: boolean; data?: RegistrationCutoff; error?: string } {
  ensureCutoffsInitialized();

  if (!input.reason || input.reason.trim().length < 3) {
    return { success: false, error: "A valid administrative reason is required for reopening registration." };
  }

  const recordIndex = cutoffs.findIndex(
    (c) =>
      (c.competition_id === input.competition_id || c.id === input.competition_id) &&
      (!input.schedule_id || c.schedule_id === input.schedule_id)
  );

  if (recordIndex === -1) {
    return { success: false, error: "Registration cutoff record not found." };
  }

  const record = cutoffs[recordIndex];
  const prevCutoffAt = record.effective_cutoff_at;

  let newCutoffAt: string;
  let newCutoffTime: string;

  if (input.new_cutoff_time.includes("T")) {
    newCutoffAt = input.new_cutoff_time;
    const dateObj = new Date(input.new_cutoff_time);
    newCutoffTime = `${dateObj.getHours().toString().padStart(2, "0")}:${dateObj.getMinutes().toString().padStart(2, "0")}`;
  } else {
    newCutoffTime = input.new_cutoff_time;
    newCutoffAt = constructISTDatetime(record.event_day || 1, input.new_cutoff_time);
  }

  const newCutoffEpoch = new Date(newCutoffAt).getTime();
  const currentEpoch = getAuthoritativeTime().epoch;

  if (newCutoffEpoch <= currentEpoch) {
    return {
      success: false,
      error: `New reopening deadline (${newCutoffTime} IST) must be in the future.`,
    };
  }

  const updatedRecord: RegistrationCutoff = {
    ...record,
    effective_cutoff_at: newCutoffAt,
    effective_cutoff_time: newCutoffTime,
    override_type: "REOPENED",
    override_reason: input.reason,
    override_updated_at: new Date().toISOString(),
    override_updated_by: actor.name,
    is_accepting_registrations: true,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    schedule_id: record.schedule_id,
    schedule_code: record.schedule_code,
    action_type: "REOPENED",
    previous_cutoff_at: prevCutoffAt,
    new_cutoff_at: newCutoffAt,
    reason: input.reason,
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: actor.id || "usr-admin",
    user_name: actor.name,
    action: "edit",
    module: "Registrations",
    record_id: record.competition_code,
    description: `Reopened registration for ${record.competition_name_english} until ${newCutoffTime} IST. Reason: ${input.reason}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, data: evaluateCutoffRecord(updatedRecord) };
}

/**
 * C. Manually Close Registration
 */
export function manualCloseCutoff(
  input: ManualCloseInput,
  actor: { name: string; id?: string } = { name: "Admin User" }
): { success: boolean; data?: RegistrationCutoff; error?: string } {
  ensureCutoffsInitialized();

  if (!input.reason || input.reason.trim().length < 3) {
    return { success: false, error: "A valid administrative reason is required for manual closure." };
  }

  const recordIndex = cutoffs.findIndex(
    (c) =>
      (c.competition_id === input.competition_id || c.id === input.competition_id) &&
      (!input.schedule_id || c.schedule_id === input.schedule_id)
  );

  if (recordIndex === -1) {
    return { success: false, error: "Registration cutoff record not found." };
  }

  const record = cutoffs[recordIndex];
  const prevCutoffAt = record.effective_cutoff_at;
  const nowIso = getAuthoritativeTime().iso;

  const updatedRecord: RegistrationCutoff = {
    ...record,
    effective_cutoff_at: nowIso,
    override_type: "MANUALLY_CLOSED",
    override_reason: input.reason,
    override_updated_at: new Date().toISOString(),
    override_updated_by: actor.name,
    is_accepting_registrations: false,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    schedule_id: record.schedule_id,
    schedule_code: record.schedule_code,
    action_type: "MANUALLY_CLOSED",
    previous_cutoff_at: prevCutoffAt,
    new_cutoff_at: nowIso,
    reason: input.reason,
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: actor.id || "usr-admin",
    user_name: actor.name,
    action: "edit",
    module: "Registrations",
    record_id: record.competition_code,
    description: `Manually closed registration for ${record.competition_name_english}. Reason: ${input.reason}`,
    created_at: new Date().toISOString(),
  });

  return { success: true, data: evaluateCutoffRecord(updatedRecord) };
}

/**
 * Revert Override to Standard Automatic Cutoff
 */
export function resetCutoffToAutomatic(
  competitionId: string,
  scheduleId?: string | null,
  actor: { name: string; id?: string } = { name: "Admin User" }
): { success: boolean; data?: RegistrationCutoff; error?: string } {
  ensureCutoffsInitialized();

  const recordIndex = cutoffs.findIndex(
    (c) =>
      (c.competition_id === competitionId || c.id === competitionId) &&
      (!scheduleId || c.schedule_id === scheduleId)
  );

  if (recordIndex === -1) {
    return { success: false, error: "Registration cutoff record not found." };
  }

  const record = cutoffs[recordIndex];
  const prevCutoffAt = record.effective_cutoff_at;

  const updatedRecord: RegistrationCutoff = {
    ...record,
    effective_cutoff_at: record.automatic_cutoff_at,
    effective_cutoff_time: record.automatic_cutoff_time,
    override_type: "NONE",
    override_reason: null,
    override_updated_at: new Date().toISOString(),
    override_updated_by: actor.name,
    is_accepting_registrations: true,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    schedule_id: record.schedule_id,
    schedule_code: record.schedule_code,
    action_type: "RESET_TO_AUTOMATIC",
    previous_cutoff_at: prevCutoffAt,
    new_cutoff_at: record.automatic_cutoff_at,
    reason: "Administrative override cleared; restored automatic schedule-calculated cutoff.",
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  return { success: true, data: evaluateCutoffRecord(updatedRecord) };
}

/**
 * Toggle Unscheduled Registration Acceptance
 */
export function toggleUnscheduledRegistration(
  competitionId: string,
  allowed: boolean,
  reason: string = "Admin setting changed",
  actor: { name: string; id?: string } = { name: "Admin User" }
): { success: boolean; data?: RegistrationCutoff; error?: string } {
  ensureCutoffsInitialized();

  const recordIndex = cutoffs.findIndex(
    (c) => (c.competition_id === competitionId || c.id === competitionId) && !c.schedule_id
  );

  if (recordIndex === -1) {
    return { success: false, error: "Unscheduled cutoff record not found." };
  }

  const record = cutoffs[recordIndex];
  const updatedRecord: RegistrationCutoff = {
    ...record,
    allow_unscheduled_registration: allowed,
    is_accepting_registrations: allowed,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    action_type: "UNSCHEDULED_PERMISSION_TOGGLED",
    previous_cutoff_at: null,
    new_cutoff_at: null,
    reason: `${allowed ? "Enabled" : "Disabled"} unscheduled registration. Reason: ${reason}`,
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  return { success: true, data: evaluateCutoffRecord(updatedRecord) };
}

/**
 * Recalculate Cutoff on Schedule Changes (Integrates with Phase 8)
 * Section 6: If an admin has applied an extension or reopening, preserve the override
 * and reconcile it with the new schedule.
 */
export function recalculateCutoffOnScheduleChange(
  scheduleId: string,
  newStartTime: string,
  newEventDay: 1 | 2 | 3 | number,
  actor: { name: string; id?: string } = { name: "SYSTEM" }
): { success: boolean; cutoff?: RegistrationCutoff } {
  ensureCutoffsInitialized();

  const recordIndex = cutoffs.findIndex((c) => c.schedule_id === scheduleId);
  if (recordIndex === -1) return { success: false };

  const record = cutoffs[recordIndex];
  const prevAutoAt = record.automatic_cutoff_at;
  const newAutoTime = computeCutoffTime(newStartTime);
  const newAutoAt = constructISTDatetime(newEventDay, newAutoTime);

  let newEffectiveAt = newAutoAt;
  let newEffectiveTime = newAutoTime;
  let overrideType = record.override_type;
  let overrideReason = record.override_reason;

  // Reconcile Overrides (Section 6 Policy)
  if (record.override_type === "EXTENDED" || record.override_type === "REOPENED") {
    const existingOverrideEpoch = new Date(record.effective_cutoff_at || "").getTime();
    const newStartEpoch = new Date(constructISTDatetime(newEventDay, newStartTime)).getTime();

    // If existing override is later than the new competition start time, it conflicts!
    if (existingOverrideEpoch >= newStartEpoch) {
      overrideType = "NONE";
      overrideReason = `Previous ${record.override_type.toLowerCase()} override conflicted with revised schedule (start: ${newStartTime} IST) and was reconciled to automatic cutoff.`;
      newEffectiveAt = newAutoAt;
      newEffectiveTime = newAutoTime;
    } else {
      // Preserve existing valid extension/reopening
      newEffectiveAt = record.effective_cutoff_at!;
      newEffectiveTime = record.effective_cutoff_time!;
    }
  }

  const updatedRecord: RegistrationCutoff = {
    ...record,
    event_day: newEventDay as 1 | 2 | 3,
    scheduled_start_time: newStartTime,
    automatic_cutoff_time: newAutoTime,
    automatic_cutoff_at: newAutoAt,
    effective_cutoff_at: newEffectiveAt,
    effective_cutoff_time: newEffectiveTime,
    override_type: overrideType,
    override_reason: overrideReason,
    updated_at: new Date().toISOString(),
  };

  cutoffs[recordIndex] = updatedRecord;

  cutoffHistory.push({
    id: `hist-${Date.now()}`,
    cutoff_id: record.id,
    competition_id: record.competition_id,
    competition_code: record.competition_code,
    competition_name_english: record.competition_name_english,
    schedule_id: record.schedule_id,
    schedule_code: record.schedule_code,
    action_type: "SCHEDULE_CHANGED",
    previous_cutoff_at: prevAutoAt,
    new_cutoff_at: newAutoAt,
    reason: `Schedule modified: New start time ${newStartTime} IST on Day ${newEventDay}. Automatic cutoff recalculated to ${newAutoTime} IST.`,
    performed_by: actor.name,
    performed_by_id: actor.id,
    created_at: new Date().toISOString(),
  });

  return { success: true, cutoff: evaluateCutoffRecord(updatedRecord) };
}
