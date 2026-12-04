"use server";

import { revalidatePath } from "next/cache";
import {
  StartCompetitionInput,
  PauseCompetitionInput,
  ResumeCompetitionInput,
  CompleteCompetitionInput,
  CancelCompetitionInput,
  RescheduleCompetitionInput,
  AdminCorrectionInput,
  LiveCompetitionFilterParams,
  SessionExecution,
  LiveDashboardSummary,
  VenueLiveStatus,
  CompetitionStatusHistory,
} from "@/types/live";
import {
  getSessionExecutions,
  getSessionExecutionById,
  getLiveDashboardSummary,
  getVenueLiveStatuses,
  getCompetitionStatusHistory,
  getMultiSessionAggregations,
  startCompetition,
  pauseCompetition,
  resumeCompetition,
  completeCompetition,
  cancelCompetition,
  rescheduleCompetition,
  adminCorrection,
} from "@/lib/live/store";
import { getCurrentUser } from "@/lib/auth/server";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

function revalidateLiveRoutes() {
  revalidatePath("/live");
  revalidatePath("/live/control");
  revalidatePath("/live/venues");
  revalidatePath("/live/upcoming");
  revalidatePath("/live/completed");
  revalidatePath("/live/cancelled");
  revalidatePath("/live/history");
  revalidatePath("/dashboard");
  revalidatePath("/display/main");
  revalidatePath("/m");
  revalidatePath("/api/display/live-data");
}

/**
 * Helper: Check user permission and venue constraints
 */
async function verifyLiveActionPermission(session: SessionExecution): Promise<{
  allowed: boolean;
  user: { id: string; name: string; role: string };
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      allowed: false,
      user: { id: "", name: "Guest", role: "viewer" },
      error: "Authentication required. Please sign in to control live sessions.",
    };
  }
  const actor = { id: user.id, name: user.full_name || "Authorized Staff", role: user.role };

  // Super Admin, Admin, and Live Manager have full stage control
  if (actor.role === "super_admin" || actor.role === "admin" || actor.role === "live_manager") {
    return { allowed: true, user: actor };
  }

  // Venue Coordinator can only control at assigned venues
  if (actor.role === "venue_coordinator") {
    const assignedVenues = user?.assigned_venues || [];
    if (assignedVenues.length > 0 && !assignedVenues.includes(session.venue_id)) {
      return {
        allowed: false,
        user: actor,
        error: `Permission Denied: You are only authorized to control sessions at your assigned venue(s). Current session is at ${session.venue_name}.`,
      };
    }
    return { allowed: true, user: actor };
  }

  // Other roles are read-only for stage execution
  return {
    allowed: false,
    user: actor,
    error: "Permission Denied: Your assigned role does not permit live competition execution control.",
  };
}

/**
 * Server Action: Start Competition
 */
export async function startCompetitionAction(scheduleId: string): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(scheduleId);
  if (!session) {
    return { success: false, message: `Session ${scheduleId} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = startCompetition({
    schedule_id: scheduleId,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Pause Competition
 */
export async function pauseCompetitionAction(
  scheduleId: string,
  reason: string
): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(scheduleId);
  if (!session) {
    return { success: false, message: `Session ${scheduleId} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = pauseCompetition({
    schedule_id: scheduleId,
    reason,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Resume Competition
 */
export async function resumeCompetitionAction(scheduleId: string): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(scheduleId);
  if (!session) {
    return { success: false, message: `Session ${scheduleId} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = resumeCompetition({
    schedule_id: scheduleId,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Complete Competition
 */
export async function completeCompetitionAction(scheduleId: string): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(scheduleId);
  if (!session) {
    return { success: false, message: `Session ${scheduleId} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = completeCompetition({
    schedule_id: scheduleId,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Cancel Competition
 */
export async function cancelCompetitionAction(
  scheduleId: string,
  cancellationReason: string
): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(scheduleId);
  if (!session) {
    return { success: false, message: `Session ${scheduleId} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = cancelCompetition({
    schedule_id: scheduleId,
    cancellation_reason: cancellationReason,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Reschedule Competition
 */
export async function rescheduleCompetitionAction(
  input: RescheduleCompetitionInput
): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const session = getSessionExecutionById(input.schedule_id);
  if (!session) {
    return { success: false, message: `Session ${input.schedule_id} not found.` };
  }

  const perm = await verifyLiveActionPermission(session);
  if (!perm.allowed) {
    return { success: false, message: perm.error || "Unauthorized action." };
  }

  const result = rescheduleCompetition({
    ...input,
    user_id: perm.user.id,
    user_name: perm.user.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Server Action: Administrative Status Correction
 */
export async function adminCorrectionAction(
  input: AdminCorrectionInput
): Promise<{
  success: boolean;
  message: string;
  session?: SessionExecution;
}> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Admin", role: user.role }
    : { id: "usr-admin", name: "Super Admin (R. K. Sharma)", role: "super_admin" };

  if (actor.role !== "super_admin" && actor.role !== "admin" && actor.role !== "live_manager") {
    return {
      success: false,
      message: "Only Super Admin, Administrators, and Live Manager can update event status.",
    };
  }

  const result = adminCorrection({
    ...input,
    user_id: actor.id,
    user_name: actor.name,
  });

  if (result.success) {
    await persistAppState(["live"]);
    revalidateLiveRoutes();
  }
  return result;
}

/**
 * Read Server Actions
 */
export async function getLiveDashboardDataAction(params: LiveCompetitionFilterParams = {}) {
  await ensureAppStateHydrated();
  const sessions = getSessionExecutions(params);
  const summary = getLiveDashboardSummary();
  return { ...sessions, summary };
}

export async function getVenueLiveStatusesAction(eventDay?: 1 | 2 | 3): Promise<VenueLiveStatus[]> {
  await ensureAppStateHydrated();
  return getVenueLiveStatuses(eventDay);
}

export async function getStatusHistoryAction(params: {
  competition_id?: string;
  schedule_id?: string;
  limit?: number;
} = {}): Promise<CompetitionStatusHistory[]> {
  await ensureAppStateHydrated();
  return getCompetitionStatusHistory(params);
}

export async function getMultiSessionAggregationsAction(eventDay?: 1 | 2 | 3) {
  await ensureAppStateHydrated();
  return getMultiSessionAggregations(eventDay);
}
