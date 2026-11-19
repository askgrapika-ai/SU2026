/**
 * Bharatiya Samskruti Utsav 2026
 * Phase 12: Live Competition Management Store & State Machine Engine
 *
 * Implements:
 * - 10 Competition Execution Statuses
 * - Session-level execution state machine
 * - Strict transition validation
 * - Dynamic duration, pause interval tracking, and overrun calculations
 * - Multi-session aggregation
 * - Venue-wise live activity status
 * - Immutable status history ledger
 * - Integration with Phase 8 (Schedules), Phase 9 (Cutoffs), Phase 10 (Attendance)
 */

import {
  CompetitionExecutionStatus,
  CompetitionActionType,
  SessionExecution,
  PauseInterval,
  CompetitionStatusHistory,
  VenueLiveStatus,
  LiveDashboardSummary,
  StartCompetitionInput,
  PauseCompetitionInput,
  ResumeCompetitionInput,
  CompleteCompetitionInput,
  CancelCompetitionInput,
  RescheduleCompetitionInput,
  AdminCorrectionInput,
  LiveCompetitionFilterParams,
  MultiSessionAggregation,
} from "@/types/live";
import { getSchedules, getScheduleById, updateSchedule, rescheduleSchedule } from "@/lib/schedules/store";
import { getVenues, INITIAL_COMPETITIONS_CATALOG } from "@/lib/competitions/store";
import { getRegistrationCutoffs } from "@/lib/cutoffs/store";
import { getStudentAttendance } from "@/lib/attendance/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

// ==============================================================================
// 1. STATE MACHINE & VALID TRANSITION RULES
// ==============================================================================

export const VALID_TRANSITIONS: Record<CompetitionExecutionStatus, CompetitionExecutionStatus[]> = {
  NOT_SCHEDULED: ["SCHEDULED"],
  SCHEDULED: ["REGISTRATION_OPEN", "STARTING_SOON", "LIVE", "CANCELLED"],
  REGISTRATION_OPEN: ["CLOSING_SOON", "REGISTRATION_CLOSED", "STARTING_SOON", "LIVE", "CANCELLED"],
  CLOSING_SOON: ["REGISTRATION_CLOSED", "REGISTRATION_OPEN", "STARTING_SOON", "LIVE", "CANCELLED"],
  REGISTRATION_CLOSED: ["STARTING_SOON", "LIVE", "REGISTRATION_OPEN", "CANCELLED"],
  STARTING_SOON: ["LIVE", "CANCELLED", "REGISTRATION_CLOSED"],
  LIVE: ["PAUSED", "COMPLETED", "CANCELLED"],
  PAUSED: ["LIVE", "CANCELLED", "COMPLETED"],
  COMPLETED: [], // Cannot be changed via standard workflow
  CANCELLED: [], // Cannot be changed via standard workflow
};

export function isValidTransition(
  currentStatus: CompetitionExecutionStatus,
  targetStatus: CompetitionExecutionStatus
): boolean {
  if (currentStatus === targetStatus) return true;
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  return allowed.includes(targetStatus);
}

// Helper: Format seconds to "HH:MM:SS" or "MM:SS"
export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "00:00";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

// ==============================================================================
// 2. IN-MEMORY STORES
// ==============================================================================

let sessionExecutions: SessionExecution[] = [];
let pauseIntervals: PauseInterval[] = [];
let statusHistory: CompetitionStatusHistory[] = [];
let isInitialized = false;

/**
 * Initialize default realistic session executions from Phase 8 schedule records
 */
export function initializeSessionExecutions() {
  if (isInitialized && sessionExecutions.length > 0) return;

  const rawSchedules = getSchedules({ limit: 100 }).schedules;
  // Fallback to initial competitions catalog if schedules are not pre-seeded in build environment
  const allSchedules = rawSchedules.length > 0
    ? rawSchedules
    : INITIAL_COMPETITIONS_CATALOG.map((c, i) => ({
        id: `sch-seed-${c.id}`,
        schedule_code: `SCH-2026-${String(i + 1).padStart(5, "0")}`,
        slot_code: `SCH-2026-${String(i + 1).padStart(5, "0")}`,
        competition_id: c.id,
        competition_code: c.competition_code,
        competition_name_english: c.name_english,
        competition_name_telugu: c.name_telugu,
        participation_format: c.participation_format,
        venue_id: i % 2 === 0 ? "ven-seed-01" : "ven-seed-02",
        venue_code: i % 2 === 0 ? "VEN-2026-00001" : "VEN-2026-00002",
        venue_name: i % 2 === 0 ? "Sri Krishna Auditorium" : "Swami Vivekananda Seminar Hall",
        venue_type: i % 2 === 0 ? "Auditorium" : "Seminar Hall",
        event_day: c.event_day,
        event_date: `2026-12-${16 + c.event_day}`,
        session: (i < 5 ? "MORNING" : i < 10 ? "AFTERNOON" : "EVENING") as any,
        start_time: i < 5 ? "09:00" : i < 10 ? "13:30" : "16:00",
        end_time: i < 5 ? "11:30" : i < 10 ? "15:30" : "18:00",
        expected_duration_minutes: 120,
        buffer_minutes: 15,
        reporting_time: i < 5 ? "08:30" : i < 10 ? "13:00" : "15:30",
        registration_cutoff_time: i < 5 ? "08:50" : i < 10 ? "13:20" : "15:50",
        status: "SCHEDULED" as any,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        allocated_participants_count: 14,
        registered_students_count: 14,
      }));

  const cutoffs = getRegistrationCutoffs();
  const allAtt = getStudentAttendance({ limit: 500 }).records;

  const now = new Date();
  const baseTime = now.getTime();

  sessionExecutions = allSchedules.map((sch, index) => {
    const cutoff = cutoffs.find((c) => c.competition_code === sch.competition_code);
    const attRecords = allAtt.filter((a) => a.competition_code === sch.competition_code);
    const pres = attRecords.filter((a) => a.status === "PRESENT").length;
    const abs = attRecords.filter((a) => a.status === "ABSENT").length;
    const unmarked = attRecords.filter((a) => a.status === "NOT_MARKED").length;
    const totalReg = sch.allocated_participants_count || sch.registered_students_count || 12;

    // Seed realistic status distribution across sessions for complete operational coverage:
    // Session 0 (COMP-01): LIVE (started 45 mins ago)
    // Session 1 (COMP-02): PAUSED (started 50 mins ago, paused 10 mins ago)
    // Session 2 (COMP-03): STARTING_SOON (registration closed, start in 10 mins)
    // Session 3 (COMP-04): REGISTRATION_CLOSED
    // Session 4 (COMP-05): COMPLETED (completed earlier)
    // Session 5 (COMP-06): CANCELLED (unforeseen facility repair)
    // Remaining: SCHEDULED or REGISTRATION_OPEN
    let initStatus: CompetitionExecutionStatus = "SCHEDULED";
    let actualStart: string | null = null;
    let actualComplete: string | null = null;
    let cancelledAt: string | null = null;
    let cancelReason: string | null = null;
    let cancelledBy: string | null = null;
    let pauseStartedAt: string | null = null;
    let pauseReason: string | null = null;
    let pausedBy: string | null = null;
    let totalPaused = 0;
    const sessionPauses: PauseInterval[] = [];

    if (index === 0) {
      // LIVE
      initStatus = "LIVE";
      actualStart = new Date(baseTime - 45 * 60 * 1000).toISOString();
    } else if (index === 1) {
      // PAUSED
      initStatus = "PAUSED";
      actualStart = new Date(baseTime - 50 * 60 * 1000).toISOString();
      pauseStartedAt = new Date(baseTime - 12 * 60 * 1000).toISOString();
      pauseReason = "Audio monitor feedback adjustment & mic replacement on Main Stage";
      pausedBy = "Stage Coordinator (K. V. Subrahmanyam)";
      totalPaused = 12 * 60; // 12 mins

      const pInt: PauseInterval = {
        id: `PAUSE-${sch.schedule_code}-1`,
        session_execution_id: `EXEC-${sch.id}`,
        schedule_id: sch.id,
        competition_id: sch.competition_id,
        paused_at: pauseStartedAt,
        paused_by: "user-subrahmanyam",
        paused_by_name: pausedBy,
        reason: pauseReason,
        duration_seconds: 12 * 60,
        created_at: pauseStartedAt,
      };
      sessionPauses.push(pInt);
      pauseIntervals.push(pInt);
    } else if (index === 2) {
      // STARTING SOON
      initStatus = "STARTING_SOON";
    } else if (index === 3) {
      // REGISTRATION CLOSED
      initStatus = "REGISTRATION_CLOSED";
    } else if (index === 4) {
      // COMPLETED
      initStatus = "COMPLETED";
      actualStart = new Date(baseTime - 180 * 60 * 1000).toISOString();
      actualComplete = new Date(baseTime - 60 * 60 * 1000).toISOString();
    } else if (index === 5) {
      // CANCELLED
      initStatus = "CANCELLED";
      cancelledAt = new Date(baseTime - 120 * 60 * 1000).toISOString();
      cancelReason = "Merged into afternoon grand slot due to judge travel delay";
      cancelledBy = "Admin (V. R. Sharma)";
    } else if (index === 6) {
      // REGISTRATION OPEN
      initStatus = "REGISTRATION_OPEN";
    } else if (index === 7) {
      // CLOSING SOON
      initStatus = "CLOSING_SOON";
    } else {
      initStatus = "SCHEDULED";
    }

    return {
      id: `EXEC-${sch.id}`,
      schedule_id: sch.id,
      schedule_code: sch.schedule_code,
      competition_id: sch.competition_id,
      competition_code: sch.competition_code,
      competition_name_english: sch.competition_name_english,
      competition_name_telugu: sch.competition_name_telugu,
      participation_format: sch.participation_format,
      venue_id: sch.venue_id,
      venue_code: sch.venue_code,
      venue_name: sch.venue_name,
      event_day: sch.event_day,
      event_date: sch.event_date,
      session_name: `${sch.session} Session (${sch.start_time} - ${sch.end_time})`,
      scheduled_start_time: sch.start_time,
      scheduled_end_time: sch.end_time,
      expected_duration_minutes: sch.expected_duration_minutes || 120,

      status: initStatus,

      actual_start_at: actualStart,
      actual_completed_at: actualComplete,
      cancelled_at: cancelledAt,
      cancellation_reason: cancelReason,
      cancelled_by: cancelledBy ? "user-admin" : null,
      cancelled_by_name: cancelledBy,

      current_pause_started_at: pauseStartedAt,
      current_pause_reason: pauseReason,
      current_pause_by: pausedBy ? "user-subrahmanyam" : null,
      current_pause_by_name: pausedBy,
      total_paused_seconds: totalPaused,
      pause_intervals: sessionPauses,

      elapsed_seconds: actualStart ? Math.max(0, Math.floor((baseTime - new Date(actualStart).getTime()) / 1000)) : 0,
      net_active_seconds: actualStart
        ? Math.max(0, Math.floor((baseTime - new Date(actualStart).getTime()) / 1000) - totalPaused)
        : 0,
      is_overrun: false,
      overrun_seconds: 0,

      registration_status: cutoff ? cutoff.status : "OPEN",
      cutoff_time: sch.registration_cutoff_time,

      total_registered: totalReg,
      present_count: pres,
      absent_count: abs,
      unmarked_count: unmarked,

      started_by: actualStart ? "Super Admin (R. K. Sharma)" : null,
      started_by_name: actualStart ? "Super Admin (R. K. Sharma)" : null,
      completed_by: actualComplete ? "Super Admin (R. K. Sharma)" : null,
      completed_by_name: actualComplete ? "Super Admin (R. K. Sharma)" : null,
      last_action_by: "SYSTEM",
      last_action_by_name: "System Initializer",
      last_action_at: new Date().toISOString(),

      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  });

  // Seed default status history ledger entries
  const s0 = sessionExecutions[0];
  const s1 = sessionExecutions[1] || s0;
  const s4 = sessionExecutions[4] || s0;
  const s5 = sessionExecutions[5] || s0;

  if (s0) {
    statusHistory = [
      {
        id: "HIST-001",
        competition_id: s0.competition_id,
        competition_code: s0.competition_code,
        competition_name_english: s0.competition_name_english,
        schedule_id: s0.schedule_id,
        schedule_code: s0.schedule_code,
        venue_id: s0.venue_id,
        venue_name: s0.venue_name,
        previous_status: "STARTING_SOON",
        new_status: "LIVE",
        action: "START",
        reason: "Stage 1 participants assembled and audio check completed",
        performed_by_id: "usr-admin-1",
        performed_by_name: "Super Admin (R. K. Sharma)",
        is_system_action: false,
        performed_at: new Date(baseTime - 45 * 60 * 1000).toISOString(),
      },
      {
        id: "HIST-002",
        competition_id: s1.competition_id,
        competition_code: s1.competition_code,
        competition_name_english: s1.competition_name_english,
        schedule_id: s1.schedule_id,
        schedule_code: s1.schedule_code,
        venue_id: s1.venue_id,
        venue_name: s1.venue_name,
        previous_status: "LIVE",
        new_status: "PAUSED",
        action: "PAUSE",
        reason: "Audio monitor feedback adjustment & mic replacement on Main Stage",
        performed_by_id: "usr-coord-1",
        performed_by_name: "Stage Coordinator (K. V. Subrahmanyam)",
        is_system_action: false,
        performed_at: new Date(baseTime - 12 * 60 * 1000).toISOString(),
      },
      {
        id: "HIST-003",
        competition_id: s4.competition_id,
        competition_code: s4.competition_code,
        competition_name_english: s4.competition_name_english,
        schedule_id: s4.schedule_id,
        schedule_code: s4.schedule_code,
        venue_id: s4.venue_id,
        venue_name: s4.venue_name,
        previous_status: "LIVE",
        new_status: "COMPLETED",
        action: "COMPLETE",
        reason: "All 14 registered solo participants completed performances and judge scoring finalized",
        performed_by_id: "usr-admin-1",
        performed_by_name: "Super Admin (R. K. Sharma)",
        is_system_action: false,
        performed_at: new Date(baseTime - 60 * 60 * 1000).toISOString(),
      },
      {
        id: "HIST-004",
        competition_id: s5.competition_id,
        competition_code: s5.competition_code,
        competition_name_english: s5.competition_name_english,
        schedule_id: s5.schedule_id,
        schedule_code: s5.schedule_code,
        venue_id: s5.venue_id,
        venue_name: s5.venue_name,
        previous_status: "SCHEDULED",
        new_status: "CANCELLED",
        action: "CANCEL",
        reason: "Merged into afternoon grand slot due to judge travel delay",
        performed_by_id: "usr-admin-2",
        performed_by_name: "Admin (V. R. Sharma)",
        is_system_action: false,
        performed_at: new Date(baseTime - 120 * 60 * 1000).toISOString(),
      },
    ];
  }

  isInitialized = true;
}

// Auto-initialize on first import
initializeSessionExecutions();

// ==============================================================================
// 3. DYNAMIC DURATION & STATUS REFRESH ENGINE
// ==============================================================================

/**
 * Re-evaluates elapsed time, net duration, and overrun for a session
 */
function refreshSessionMetrics(session: SessionExecution, nowMs = Date.now()): SessionExecution {
  if (session.status === "LIVE" && session.actual_start_at) {
    const startMs = new Date(session.actual_start_at).getTime();
    const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
    const net = Math.max(0, elapsed - session.total_paused_seconds);
    const expectedSecs = (session.expected_duration_minutes || 120) * 60;
    const isOver = net > expectedSecs;

    session.elapsed_seconds = elapsed;
    session.net_active_seconds = net;
    session.is_overrun = isOver;
    session.overrun_seconds = isOver ? net - expectedSecs : 0;
  } else if (session.status === "PAUSED" && session.actual_start_at) {
    const startMs = new Date(session.actual_start_at).getTime();
    const pauseStartMs = session.current_pause_started_at
      ? new Date(session.current_pause_started_at).getTime()
      : nowMs;
    // Freeze elapsed time at current moment, but paused time continues accumulating
    const currentPauseSecs = Math.max(0, Math.floor((nowMs - pauseStartMs) / 1000));
    const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
    const net = Math.max(0, elapsed - session.total_paused_seconds - currentPauseSecs);
    const expectedSecs = (session.expected_duration_minutes || 120) * 60;

    session.elapsed_seconds = elapsed;
    session.net_active_seconds = net;
    session.is_overrun = net > expectedSecs;
    session.overrun_seconds = session.is_overrun ? net - expectedSecs : 0;
  } else if (session.status === "COMPLETED" && session.actual_start_at && session.actual_completed_at) {
    const startMs = new Date(session.actual_start_at).getTime();
    const endMs = new Date(session.actual_completed_at).getTime();
    const elapsed = Math.max(0, Math.floor((endMs - startMs) / 1000));
    const net = Math.max(0, elapsed - session.total_paused_seconds);
    const expectedSecs = (session.expected_duration_minutes || 120) * 60;

    session.elapsed_seconds = elapsed;
    session.net_active_seconds = net;
    session.is_overrun = net > expectedSecs;
    session.overrun_seconds = session.is_overrun ? net - expectedSecs : 0;
  }

  return session;
}

// ==============================================================================
// 4. CONTROLLED ADMINISTRATIVE ACTIONS
// ==============================================================================

/**
 * A. START COMPETITION
 * Transitions status to LIVE, records timestamp & actor, updates dashboard & venue
 */
export function startCompetition(input: StartCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  // Check valid transition
  if (!isValidTransition(session.status, "LIVE")) {
    return {
      success: false,
      message: `Cannot start competition. Invalid transition from ${session.status} to LIVE.`,
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();

  session.status = "LIVE";
  session.actual_start_at = session.actual_start_at || nowIso;
  session.started_by_name = input.user_name;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Append immutable status history
  const historyItem: CompetitionStatusHistory = {
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "LIVE",
    action: "START",
    reason: `Competition started by ${input.user_name}`,
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  };
  statusHistory.unshift(historyItem);

  // Log to central activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `LOG-LIVE-${Date.now()}`,
    user_name: input.user_name,
    action: "LIVE_COMPETITION_STARTED",
    module: "Live Management",
    description: `Started ${session.competition_code} - ${session.competition_name_english} at ${session.venue_name}`,
    created_at: nowIso,
  });

  refreshSessionMetrics(session);
  return {
    success: true,
    message: `${session.competition_name_english} (${session.schedule_code}) is now LIVE at ${session.venue_name}.`,
    session,
  };
}

/**
 * B. PAUSE COMPETITION
 * Transitions status from LIVE to PAUSED, requires reason, records pause interval
 */
export function pauseCompetition(input: PauseCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (session.status !== "LIVE") {
    return {
      success: false,
      message: `Cannot pause. Competition is currently in '${session.status}' state (must be LIVE).`,
    };
  }

  if (!input.reason || input.reason.trim().length < 5) {
    return {
      success: false,
      message: "A detailed pause reason (at least 5 characters) is mandatory.",
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();

  session.status = "PAUSED";
  session.current_pause_started_at = nowIso;
  session.current_pause_reason = input.reason.trim();
  session.current_pause_by_name = input.user_name;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Create pause interval
  const pInt: PauseInterval = {
    id: `PAUSE-${session.schedule_code}-${Date.now()}`,
    session_execution_id: session.id,
    schedule_id: session.schedule_id,
    competition_id: session.competition_id,
    paused_at: nowIso,
    paused_by: input.user_id,
    paused_by_name: input.user_name,
    reason: input.reason.trim(),
    duration_seconds: 0,
    created_at: nowIso,
  };
  session.pause_intervals.push(pInt);
  pauseIntervals.unshift(pInt);

  // Status History
  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "PAUSED",
    action: "PAUSE",
    reason: input.reason.trim(),
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `LOG-LIVE-${Date.now()}`,
    user_name: input.user_name,
    action: "LIVE_COMPETITION_PAUSED",
    module: "Live Management",
    description: `Paused ${session.competition_code} - ${session.competition_name_english}: ${input.reason}`,
    created_at: nowIso,
  });

  refreshSessionMetrics(session);
  return {
    success: true,
    message: `${session.competition_name_english} paused successfully: ${input.reason}`,
    session,
  };
}

/**
 * C. RESUME COMPETITION
 * Transitions status from PAUSED to LIVE, closes pause interval, accumulates paused duration
 */
export function resumeCompetition(input: ResumeCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (session.status !== "PAUSED") {
    return {
      success: false,
      message: `Cannot resume. Competition is currently in '${session.status}' state (must be PAUSED).`,
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();

  // Close active pause interval
  let intervalSecs = 0;
  if (session.current_pause_started_at) {
    const pauseStartMs = new Date(session.current_pause_started_at).getTime();
    intervalSecs = Math.max(0, Math.floor((nowMs - pauseStartMs) / 1000));
    session.total_paused_seconds += intervalSecs;
  }

  // Update last pause interval in array
  const lastPause = session.pause_intervals[session.pause_intervals.length - 1];
  if (lastPause && !lastPause.resumed_at) {
    lastPause.resumed_at = nowIso;
    lastPause.resumed_by = input.user_id;
    lastPause.resumed_by_name = input.user_name;
    lastPause.duration_seconds = intervalSecs;
  }

  session.status = "LIVE";
  session.current_pause_started_at = null;
  session.current_pause_reason = null;
  session.current_pause_by_name = null;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Status History
  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "LIVE",
    action: "RESUME",
    reason: `Resumed after ${formatDuration(intervalSecs)} pause`,
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `LOG-LIVE-${Date.now()}`,
    user_name: input.user_name,
    action: "LIVE_COMPETITION_RESUMED",
    module: "Live Management",
    description: `Resumed ${session.competition_code} - ${session.competition_name_english} at ${session.venue_name}`,
    created_at: nowIso,
  });

  refreshSessionMetrics(session);
  return {
    success: true,
    message: `${session.competition_name_english} resumed and is now LIVE.`,
    session,
  };
}

/**
 * D. COMPLETE COMPETITION
 * Transitions status to COMPLETED, records completion timestamp & user, preserves records
 */
export function completeCompetition(input: CompleteCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (session.status !== "LIVE" && session.status !== "PAUSED") {
    return {
      success: false,
      message: `Cannot complete. Competition must be LIVE or PAUSED (currently '${session.status}').`,
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();

  // If paused, close pause interval before completing
  if (session.status === "PAUSED" && session.current_pause_started_at) {
    const pauseStartMs = new Date(session.current_pause_started_at).getTime();
    const intervalSecs = Math.max(0, Math.floor((nowMs - pauseStartMs) / 1000));
    session.total_paused_seconds += intervalSecs;
    const lastPause = session.pause_intervals[session.pause_intervals.length - 1];
    if (lastPause && !lastPause.resumed_at) {
      lastPause.resumed_at = nowIso;
      lastPause.duration_seconds = intervalSecs;
    }
  }

  session.status = "COMPLETED";
  session.actual_completed_at = nowIso;
  session.completed_by_name = input.user_name;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Refresh duration metrics
  refreshSessionMetrics(session, nowMs);

  // Status History
  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "COMPLETED",
    action: "COMPLETE",
    reason: `Completed successfully. Total net active duration: ${formatDuration(session.net_active_seconds)}`,
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `LOG-LIVE-${Date.now()}`,
    user_name: input.user_name,
    action: "LIVE_COMPETITION_COMPLETED",
    module: "Live Management",
    description: `Marked completed: ${session.competition_code} - ${session.competition_name_english}`,
    created_at: nowIso,
  });

  return {
    success: true,
    message: `${session.competition_name_english} (${session.schedule_code}) marked as COMPLETED.`,
    session,
  };
}

/**
 * E. CANCEL COMPETITION
 * Transitions status to CANCELLED, requires mandatory cancellation reason
 */
export function cancelCompetition(input: CancelCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (session.status === "COMPLETED") {
    return {
      success: false,
      message: "Completed competitions cannot be cancelled through ordinary controls.",
    };
  }

  if (!input.cancellation_reason || input.cancellation_reason.trim().length < 5) {
    return {
      success: false,
      message: "A cancellation reason (at least 5 characters) is required.",
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();

  session.status = "CANCELLED";
  session.cancelled_at = nowIso;
  session.cancellation_reason = input.cancellation_reason.trim();
  session.cancelled_by_name = input.user_name;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Status History
  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "CANCELLED",
    action: "CANCEL",
    reason: input.cancellation_reason.trim(),
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `LOG-LIVE-${Date.now()}`,
    user_name: input.user_name,
    action: "LIVE_COMPETITION_CANCELLED",
    module: "Live Management",
    description: `Cancelled ${session.competition_code} - ${session.competition_name_english}: ${input.cancellation_reason}`,
    created_at: nowIso,
  });

  return {
    success: true,
    message: `${session.competition_name_english} cancelled. Reason: ${input.cancellation_reason}`,
    session,
  };
}

/**
 * F. RESCHEDULE COMPETITION
 * Integrates with Phase 8 scheduling engine to validate conflicts and update timings
 */
export function rescheduleCompetition(input: RescheduleCompetitionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (session.status === "LIVE" || session.status === "COMPLETED") {
    return {
      success: false,
      message: `Cannot reschedule a competition that is currently ${session.status}. Please pause or manage first.`,
    };
  }

  // Delegate to Phase 8 schedule updater
  const updateRes = rescheduleSchedule(
    input.schedule_id,
    {
      event_day: input.event_day,
      start_time: input.start_time,
      end_time: input.end_time,
      venue_id: input.venue_id,
      reschedule_reason: input.reason,
    },
    { id: input.user_id || "usr-admin", name: input.user_name }
  );

  if (!updateRes.success || !updateRes.schedule) {
    return {
      success: false,
      message: updateRes.error || "Failed to update schedule in Phase 8 scheduler.",
    };
  }

  const updatedSch = updateRes.schedule;
  const previousStatus = session.status;
  const nowIso = new Date().toISOString();

  // Update session execution record
  session.event_day = updatedSch.event_day;
  session.event_date = updatedSch.event_date;
  session.scheduled_start_time = updatedSch.start_time;
  session.scheduled_end_time = updatedSch.end_time;
  session.venue_id = updatedSch.venue_id;
  session.venue_name = updatedSch.venue_name;
  session.venue_code = updatedSch.venue_code;
  session.session_name = `${updatedSch.session} Session (${updatedSch.start_time} - ${updatedSch.end_time})`;
  session.cutoff_time = updatedSch.registration_cutoff_time;
  session.status = "SCHEDULED";
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  // Status History
  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: "SCHEDULED",
    action: "RESCHEDULED",
    reason: `Rescheduled to Day ${updatedSch.event_day} (${updatedSch.start_time} - ${updatedSch.end_time}) at ${updatedSch.venue_name}: ${input.reason}`,
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  return {
    success: true,
    message: `${session.competition_name_english} rescheduled to Day ${updatedSch.event_day} (${updatedSch.start_time} - ${updatedSch.end_time}) at ${updatedSch.venue_name}.`,
    session,
  };
}

/**
 * G. EXCEPTIONAL ADMINISTRATIVE CORRECTION
 * Dedicated correction workflow requiring administrative override permission and reason
 */
export function adminCorrection(input: AdminCorrectionInput): {
  success: boolean;
  message: string;
  session?: SessionExecution;
} {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === input.schedule_id);

  if (!session) {
    return { success: false, message: `Schedule ID ${input.schedule_id} not found.` };
  }

  if (!input.reason || input.reason.trim().length < 5) {
    return {
      success: false,
      message: "Mandatory justification reason (at least 5 characters) required for administrative correction.",
    };
  }

  const previousStatus = session.status;
  const nowIso = new Date().toISOString();

  session.status = input.target_status;
  session.last_action_by_name = input.user_name;
  session.last_action_at = nowIso;
  session.updated_at = nowIso;

  statusHistory.unshift({
    id: `HIST-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    competition_id: session.competition_id,
    competition_code: session.competition_code,
    competition_name_english: session.competition_name_english,
    schedule_id: session.schedule_id,
    schedule_code: session.schedule_code,
    venue_id: session.venue_id,
    venue_name: session.venue_name,
    previous_status: previousStatus,
    new_status: input.target_status,
    action: "ADMIN_CORRECTION",
    reason: `[ADMIN OVERRIDE] ${input.reason.trim()}`,
    performed_by_id: input.user_id,
    performed_by_name: input.user_name,
    is_system_action: false,
    performed_at: nowIso,
  });

  return {
    success: true,
    message: `Administrative status correction applied. ${session.competition_name_english} is now ${input.target_status}.`,
    session,
  };
}

// ==============================================================================
// 5. READ QUERIES & ANALYTICAL AGGREGATIONS
// ==============================================================================

/**
 * Get all session executions with optional filtering
 */
export function getSessionExecutions(params: LiveCompetitionFilterParams = {}): {
  sessions: SessionExecution[];
  total: number;
} {
  initializeSessionExecutions();
  const nowMs = Date.now();
  let list = sessionExecutions.map((s) => refreshSessionMetrics(s, nowMs));

  if (params.event_day && params.event_day !== "ALL") {
    list = list.filter((s) => s.event_day === Number(params.event_day));
  }

  if (params.venue_id && params.venue_id !== "ALL") {
    list = list.filter((s) => s.venue_id === params.venue_id);
  }

  if (params.status && params.status !== "ALL") {
    list = list.filter((s) => s.status === params.status);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    list = list.filter(
      (s) =>
        s.competition_name_english.toLowerCase().includes(q) ||
        s.competition_code.toLowerCase().includes(q) ||
        s.venue_name.toLowerCase().includes(q) ||
        s.schedule_code.toLowerCase().includes(q)
    );
  }

  return {
    sessions: list,
    total: list.length,
  };
}

export function getSessionExecutionById(scheduleId: string): SessionExecution | null {
  initializeSessionExecutions();
  const session = sessionExecutions.find((s) => s.schedule_id === scheduleId);
  return session ? refreshSessionMetrics(session) : null;
}

/**
 * 10 KPI Dashboard Summary counts
 */
export function getLiveDashboardSummary(): LiveDashboardSummary {
  initializeSessionExecutions();
  const nowMs = Date.now();
  const list = sessionExecutions.map((s) => refreshSessionMetrics(s, nowMs));

  const live = list.filter((s) => s.status === "LIVE");
  const paused = list.filter((s) => s.status === "PAUSED");
  const activeVenues = new Set([...live, ...paused].map((s) => s.venue_id));
  const totalVenues = getVenues({ limit: 100 }).total;

  return {
    total_competitions: list.length,
    scheduled_competitions: list.filter((s) => s.status === "SCHEDULED").length,
    registration_open: list.filter((s) => s.status === "REGISTRATION_OPEN").length,
    closing_soon: list.filter((s) => s.status === "CLOSING_SOON").length,
    registration_closed: list.filter((s) => s.status === "REGISTRATION_CLOSED").length,
    starting_soon: list.filter((s) => s.status === "STARTING_SOON").length,
    live_competitions: live.length,
    paused_competitions: paused.length,
    completed_competitions: list.filter((s) => s.status === "COMPLETED").length,
    cancelled_competitions: list.filter((s) => s.status === "CANCELLED").length,
    total_venues: totalVenues,
    active_venues_count: activeVenues.size,
  };
}

/**
 * Venue-wise Live Status across all active custom venues
 */
export function getVenueLiveStatuses(eventDay?: 1 | 2 | 3): VenueLiveStatus[] {
  initializeSessionExecutions();
  const rawVenues = getVenues({ limit: 100 }).venues;
  const venues = rawVenues.length > 0
    ? rawVenues
    : [
        {
          id: "ven-seed-01",
          venue_code: "VEN-2026-00001",
          venue_name: "Sri Krishna Auditorium",
          venue_type: "Auditorium",
          venue_status: "AVAILABLE" as any,
          seating_capacity: 500,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "ven-seed-02",
          venue_code: "VEN-2026-00002",
          venue_name: "Swami Vivekananda Seminar Hall",
          venue_type: "Seminar Hall",
          venue_status: "AVAILABLE" as any,
          seating_capacity: 150,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];
  const nowMs = Date.now();
  const activeDay = eventDay || 1;

  return venues.map((venue) => {
    // Sessions at this venue for specified event day
    const venueSessions = sessionExecutions
      .filter((s) => s.venue_id === venue.id && s.event_day === activeDay)
      .map((s) => refreshSessionMetrics(s, nowMs));

    // Currently running competition (LIVE or PAUSED)
    const currentLive = venueSessions.find((s) => s.status === "LIVE" || s.status === "PAUSED");

    // Upcoming competition: earliest scheduled / starting_soon / reg_open
    const upcomingList = venueSessions.filter(
      (s) =>
        s.status === "STARTING_SOON" ||
        s.status === "SCHEDULED" ||
        s.status === "REGISTRATION_CLOSED" ||
        s.status === "REGISTRATION_OPEN"
    );
    // Sort by start_time
    upcomingList.sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time));
    const nextComp = upcomingList[0];

    const completedCount = venueSessions.filter((s) => s.status === "COMPLETED").length;

    let activity = "No sessions scheduled today";
    if (currentLive) {
      if (currentLive.status === "LIVE") {
        activity = `Live performance underway (${formatDuration(currentLive.net_active_seconds)})`;
      } else {
        activity = `Temporarily paused: ${currentLive.current_pause_reason || "Stage check"}`;
      }
    } else if (nextComp) {
      activity = `Next: ${nextComp.competition_name_english} at ${nextComp.scheduled_start_time}`;
    } else if (completedCount > 0 && completedCount === venueSessions.length) {
      activity = "All sessions completed for the day";
    }

    return {
      venue_id: venue.id,
      venue_code: venue.venue_code,
      venue_name: venue.venue_name,
      venue_type: venue.venue_type,
      capacity: (venue as any).seating_capacity || 250,
      event_day: activeDay,
      current_competition_name: currentLive ? currentLive.competition_name_english : "NO ACTIVE COMPETITION",
      current_competition_code: currentLive ? currentLive.competition_code : undefined,
      current_schedule_id: currentLive ? currentLive.schedule_id : undefined,
      current_schedule_code: currentLive ? currentLive.schedule_code : undefined,
      current_status: currentLive ? currentLive.status : "IDLE",
      actual_start_time: currentLive ? currentLive.scheduled_start_time : undefined,
      duration_formatted: currentLive ? formatDuration(currentLive.net_active_seconds) : undefined,
      next_competition_name: nextComp ? nextComp.competition_name_english : "NO UPCOMING COMPETITION",
      next_competition_code: nextComp ? nextComp.competition_code : undefined,
      next_start_time: nextComp ? nextComp.scheduled_start_time : undefined,
      venue_activity: activity,
      total_sessions_today: venueSessions.length,
      completed_sessions_today: completedCount,
    };
  });
}

/**
 * Multi-session competition aggregations
 */
export function getMultiSessionAggregations(eventDay?: 1 | 2 | 3): MultiSessionAggregation[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  let list = sessionExecutions.map((s) => refreshSessionMetrics(s, nowMs));

  if (eventDay) {
    list = list.filter((s) => s.event_day === eventDay);
  }

  const map = new Map<string, SessionExecution[]>();
  for (const s of list) {
    const arr = map.get(s.competition_id) || [];
    arr.push(s);
    map.set(s.competition_id, arr);
  }

  const result: MultiSessionAggregation[] = [];
  for (const [compId, sessions] of map.entries()) {
    const first = sessions[0];
    const liveCount = sessions.filter((s) => s.status === "LIVE").length;
    const pausedCount = sessions.filter((s) => s.status === "PAUSED").length;
    const completedCount = sessions.filter((s) => s.status === "COMPLETED").length;
    const cancelledCount = sessions.filter((s) => s.status === "CANCELLED").length;

    let aggStatus: CompetitionExecutionStatus = "SCHEDULED";
    if (liveCount > 0) {
      aggStatus = "LIVE";
    } else if (pausedCount > 0) {
      aggStatus = "PAUSED";
    } else if (completedCount === sessions.length) {
      aggStatus = "COMPLETED";
    } else if (cancelledCount === sessions.length) {
      aggStatus = "CANCELLED";
    } else if (sessions.some((s) => s.status === "STARTING_SOON")) {
      aggStatus = "STARTING_SOON";
    } else if (sessions.some((s) => s.status === "REGISTRATION_OPEN")) {
      aggStatus = "REGISTRATION_OPEN";
    } else if (sessions.some((s) => s.status === "CLOSING_SOON")) {
      aggStatus = "CLOSING_SOON";
    } else if (sessions.some((s) => s.status === "REGISTRATION_CLOSED")) {
      aggStatus = "REGISTRATION_CLOSED";
    }

    result.push({
      competition_id: compId,
      competition_code: first.competition_code,
      competition_name: first.competition_name_english,
      total_sessions: sessions.length,
      sessions,
      aggregated_status: aggStatus,
      active_session_count: liveCount + pausedCount,
      completed_session_count: completedCount,
    });
  }

  return result;
}

/**
 * Section specific helpers
 */
export function getCurrentlyLiveSessions(): SessionExecution[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  return sessionExecutions
    .filter((s) => s.status === "LIVE")
    .map((s) => refreshSessionMetrics(s, nowMs));
}

export function getPausedSessions(): SessionExecution[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  return sessionExecutions
    .filter((s) => s.status === "PAUSED")
    .map((s) => refreshSessionMetrics(s, nowMs));
}

export function getUpcomingSessions(): SessionExecution[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  return sessionExecutions
    .filter(
      (s) =>
        s.status === "STARTING_SOON" ||
        s.status === "SCHEDULED" ||
        s.status === "REGISTRATION_CLOSED" ||
        s.status === "REGISTRATION_OPEN" ||
        s.status === "CLOSING_SOON"
    )
    .map((s) => refreshSessionMetrics(s, nowMs));
}

export function getCompletedSessions(): SessionExecution[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  return sessionExecutions
    .filter((s) => s.status === "COMPLETED")
    .map((s) => refreshSessionMetrics(s, nowMs));
}

export function getCancelledSessions(): SessionExecution[] {
  initializeSessionExecutions();
  const nowMs = Date.now();
  return sessionExecutions
    .filter((s) => s.status === "CANCELLED")
    .map((s) => refreshSessionMetrics(s, nowMs));
}

/**
 * Status History query
 */
export function getCompetitionStatusHistory(params: {
  competition_id?: string;
  schedule_id?: string;
  limit?: number;
} = {}): CompetitionStatusHistory[] {
  initializeSessionExecutions();
  let list = [...statusHistory];

  if (params.competition_id) {
    list = list.filter((h) => h.competition_id === params.competition_id);
  }
  if (params.schedule_id) {
    list = list.filter((h) => h.schedule_id === params.schedule_id);
  }

  list.sort((a, b) => new Date(b.performed_at).getTime() - new Date(a.performed_at).getTime());

  if (params.limit) {
    list = list.slice(0, params.limit);
  }

  return list;
}
