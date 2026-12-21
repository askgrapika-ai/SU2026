"use server";

import { revalidatePath } from "next/cache";
import {
  Winner,
  WinnerFilterParams,
  DeclareWinnerInput,
  PrizeRank,
  UpdateWinnerInput,
} from "@/types/winner";
import {
  getWinners,
  getWinnerStats,
  getEligibleParticipantsForWinner,
  declareWinner,
  dispatchWinnerWhatsApp,
  markWinnerWhatsAppManualSent,
  removeWinner,
  getWinnerById,
  updateWinner,
} from "./store";
import { getDirectWhatsAppUrl } from "@/lib/whatsapp/fast2sms";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";

export async function getWinnersAction(params: WinnerFilterParams = {}) {
  try {
    await ensureAppStateHydrated();
    const res = getWinners(params);
    const stats = getWinnerStats();
    return { success: true, data: res.data, total: res.total, stats };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to fetch winners" };
  }
}

export async function getWinnerStatsAction() {
  try {
    await ensureAppStateHydrated();
    const stats = getWinnerStats();
    return { success: true, stats };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to fetch stats" };
  }
}

export async function getEligibleParticipantsAction(
  competitionId: string,
  categoryName: string
) {
  try {
    await ensureAppStateHydrated();
    const list = getEligibleParticipantsForWinner(competitionId, categoryName);
    return { success: true, data: list };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to fetch eligible participants" };
  }
}

export async function declareWinnerAction(
  input: DeclareWinnerInput
): Promise<{ success: boolean; data?: Winner; error?: string }> {
  try {
    await ensureAppStateHydrated();
    const res = await declareWinner(input);
    if (res.success) {
      await persistAppState(["winners"]);
    }
    return res;
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to declare winner" };
  }
}

export async function updateWinnerAction(
  winnerId: string,
  input: UpdateWinnerInput
): Promise<{ success: boolean; data?: Winner; error?: string }> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return { success: false, error: "Unauthenticated. Please sign in to edit winners." };
    if (!hasPermission(currentUser, "Competitions", "edit")) {
      return { success: false, error: "Unauthorized. You lack permission to edit winners." };
    }

    await ensureAppStateHydrated();
    const result = updateWinner(winnerId, input);
    if (result.success) {
      await persistAppState(["winners"]);
      revalidatePath("/winners");
      revalidatePath("/su2026-winners");
    }
    return result;
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to update winner" };
  }
}

export async function dispatchWinnerWhatsAppAction(
  winnerId: string
): Promise<{ success: boolean; message?: string; directUrl?: string; error?: string }> {
  try {
    await ensureAppStateHydrated();
    const res = await dispatchWinnerWhatsApp(winnerId);
    await persistAppState(["winners"]);
    return res;
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to dispatch WhatsApp" };
  }
}

export async function markWinnerWhatsAppManualSentAction(winnerId: string) {
  try {
    await ensureAppStateHydrated();
    const success = markWinnerWhatsAppManualSent(winnerId);
    if (success) {
      await persistAppState(["winners"]);
    }
    return { success };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to mark as sent" };
  }
}

export async function removeWinnerAction(winnerId: string) {
  try {
    await ensureAppStateHydrated();
    const success = removeWinner(winnerId);
    if (success) {
      await persistAppState(["winners"]);
    }
    return { success };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to remove winner" };
  }
}

export async function getDirectWhatsAppLinkAction(winnerId: string) {
  try {
    await ensureAppStateHydrated();
    const winner = getWinnerById(winnerId);
    if (!winner) return { success: false, error: "Winner not found" };
    const directUrl = getDirectWhatsAppUrl(winner);
    return { success: true, directUrl };
  } catch (error: any) {
    return { success: false, error: error?.message || "Failed to get direct URL" };
  }
}

/**
 * Dispatches WhatsApp messages to all winners currently marked PENDING
 */
export async function dispatchAllPendingWhatsAppAction() {
  try {
    await ensureAppStateHydrated();
    const all = getWinners({ whatsappStatus: "PENDING" }).data;
    const results = [];

    for (const w of all) {
      const res = await dispatchWinnerWhatsApp(w.id);
      results.push({
        id: w.id,
        name: w.student_name,
        success: res.success,
        message: res.message,
      });
    }

    await persistAppState(["winners"]);

    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    return {
      success: true,
      total: all.length,
      successful,
      failed,
      results,
    };
  } catch (error: any) {
    return { success: false, error: error?.message || "Bulk dispatch failed" };
  }
}
