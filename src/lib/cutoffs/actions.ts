"use server";

import { revalidatePath } from "next/cache";
import {
  RegistrationCutoff,
  RegistrationCutoffHistory,
  CutoffSummaryStats,
  ExtendCutoffInput,
  ReopenCutoffInput,
  ManualCloseInput,
  ResetCutoffInput,
  ToggleUnscheduledInput,
  CutoffFilterParams,
  CutoffCheckResult,
} from "@/types/cutoff";
import {
  getRegistrationCutoffs,
  getRegistrationCutoffById,
  getRegistrationCutoffByCompetitionId,
  getCutoffSummaryStats,
  getCutoffHistory,
  checkRegistrationAllowed,
  extendCutoff,
  reopenCutoff,
  manualCloseCutoff,
  resetCutoffToAutomatic,
  toggleUnscheduledRegistration,
  getAuthoritativeTime,
  setSimulatedReferenceTime,
  getSimulatedReferenceTime,
} from "@/lib/cutoffs/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";

/**
 * Server Action: Query registration cutoffs with filters and search
 */
export async function getRegistrationCutoffsAction(
  params: CutoffFilterParams = {}
): Promise<RegistrationCutoff[]> {
  return getRegistrationCutoffs(params);
}

/**
 * Server Action: Get single cutoff by ID
 */
export async function getRegistrationCutoffByIdAction(
  id: string
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const c = getRegistrationCutoffById(id);
  if (!c) {
    return { success: false, error: "Registration cutoff record not found." };
  }
  return { success: true, cutoff: c };
}

/**
 * Server Action: Get summary KPI statistics
 */
export async function getCutoffSummaryStatsAction(): Promise<CutoffSummaryStats> {
  return getCutoffSummaryStats();
}

/**
 * Server Action: Get audit history of cutoff actions
 */
export async function getCutoffHistoryAction(
  competitionId?: string
): Promise<RegistrationCutoffHistory[]> {
  return getCutoffHistory(competitionId);
}

/**
 * Server Action: Authoritative Cutoff Gatekeeper Check
 */
export async function checkRegistrationAllowedAction(
  competitionIdOrCode: string,
  scheduleId?: string | null
): Promise<CutoffCheckResult> {
  return checkRegistrationAllowed(competitionIdOrCode, scheduleId);
}

/**
 * Server Action: Authoritative Server Time
 */
export async function getServerTimeAction(): Promise<{
  iso: string;
  epoch: number;
  ist_formatted: string;
  simulated: boolean;
}> {
  const authTime = getAuthoritativeTime();
  return {
    ...authTime,
    simulated: !!getSimulatedReferenceTime(),
  };
}

/**
 * Server Action: Set Simulated Reference Time (Testing / Simulation Tool)
 */
export async function setSimulatedReferenceTimeAction(
  isoString: string | null
): Promise<{ success: boolean; serverTime: { iso: string; epoch: number; ist_formatted: string } }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, serverTime: getAuthoritativeTime() };
  }
  setSimulatedReferenceTime(isoString);
  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  return { success: true, serverTime: getAuthoritativeTime() };
}

/**
 * Server Action: Extend Registration Deadline
 */
export async function extendCutoffAction(
  input: ExtendCutoffInput
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to extend registration." };
  }

  const canEdit =
    hasPermission(currentUser, "Registrations", "edit") ||
    hasPermission(currentUser, "Registrations", "manage");
  if (!canEdit) {
    return { success: false, error: "Unauthorized. You lack permission to extend registration cutoffs." };
  }

  const result = extendCutoff(input, { name: currentUser.full_name, id: currentUser.id });
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to extend registration deadline." };
  }

  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  revalidatePath("/registrations");

  return { success: true, cutoff: result.data };
}

/**
 * Server Action: Reopen Registration
 */
export async function reopenCutoffAction(
  input: ReopenCutoffInput
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to reopen registration." };
  }

  const canEdit =
    hasPermission(currentUser, "Registrations", "edit") ||
    hasPermission(currentUser, "Registrations", "manage");
  if (!canEdit) {
    return { success: false, error: "Unauthorized. You lack permission to reopen registrations." };
  }

  const result = reopenCutoff(input, { name: currentUser.full_name, id: currentUser.id });
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to reopen registration." };
  }

  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  revalidatePath("/registrations");

  return { success: true, cutoff: result.data };
}

/**
 * Server Action: Manually Close Registration
 */
export async function manualCloseCutoffAction(
  input: ManualCloseInput
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to close registration." };
  }

  const canEdit =
    hasPermission(currentUser, "Registrations", "edit") ||
    hasPermission(currentUser, "Registrations", "manage");
  if (!canEdit) {
    return { success: false, error: "Unauthorized. You lack permission to manually close registrations." };
  }

  const result = manualCloseCutoff(input, { name: currentUser.full_name, id: currentUser.id });
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to manually close registration." };
  }

  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  revalidatePath("/registrations");

  return { success: true, cutoff: result.data };
}

/**
 * Server Action: Reset Cutoff to Automatic
 */
export async function resetCutoffToAutomaticAction(
  input: ResetCutoffInput
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in." };
  }

  const canManage = hasPermission(currentUser, "Registrations", "manage");
  if (!canManage) {
    return { success: false, error: "Unauthorized. Administrator manage privileges required." };
  }

  const result = resetCutoffToAutomatic(input.competition_id, input.schedule_id, {
    name: currentUser.full_name,
    id: currentUser.id,
  });

  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to reset cutoff to automatic." };
  }

  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  revalidatePath("/registrations");

  return { success: true, cutoff: result.data };
}

/**
 * Server Action: Toggle Unscheduled Registration Acceptance
 */
export async function toggleUnscheduledRegistrationAction(
  input: ToggleUnscheduledInput
): Promise<{ success: boolean; cutoff?: RegistrationCutoff; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in." };
  }

  const canManage = hasPermission(currentUser, "Registrations", "manage");
  if (!canManage) {
    return { success: false, error: "Unauthorized. Administrator manage privileges required." };
  }

  const result = toggleUnscheduledRegistration(
    input.competition_id,
    input.allow_unscheduled,
    input.reason || "Admin toggled unscheduled registration policy",
    { name: currentUser.full_name, id: currentUser.id }
  );

  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to update unscheduled registration setting." };
  }

  revalidatePath("/registrations/control");
  revalidatePath("/live/registration-status");
  revalidatePath("/registrations");

  return { success: true, cutoff: result.data };
}
