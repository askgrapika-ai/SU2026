"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import {
  clearAllUploadedFestivalData,
  ensureAppStateHydrated,
  exportFullBackupJson,
} from "./state-sync";

/**
 * Server Action: Clear uploaded festival data cleanly (with SU2026 password guard)
 */
export async function clearFestivalDataAction(params: {
  password: string;
  scope: "ALL_PARTICIPANT_DATA" | "REGISTRATIONS_AND_WINNERS_ONLY";
}): Promise<{ success: boolean; message: string }> {
  await ensureAppStateHydrated();

  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, message: "Authentication required. Please sign in first." };
  }

  const allowed =
    currentUser.role === "super_admin" ||
    currentUser.role === "admin" ||
    hasPermission(currentUser, "Registrations", "import");

  if (!allowed) {
    return {
      success: false,
      message: "Unauthorized. Only administrators or registration leads can clear festival data.",
    };
  }

  if (!params.password || params.password.trim() !== "SU2026") {
    return {
      success: false,
      message: "Incorrect authorization password. Please enter SU2026 to confirm.",
    };
  }

  await clearAllUploadedFestivalData(params.scope);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "RESET_DATA",
    module: "System Settings",
    record_id: params.scope,
    description:
      params.scope === "ALL_PARTICIPANT_DATA"
        ? "Cleared all registrations, students, institutions, winners, and attendance; reset token counters to 01."
        : "Cleared all registrations and winners; kept institutions and student profiles.",
    created_at: new Date().toISOString(),
  });

  revalidatePath("/dashboard");
  revalidatePath("/registrations");
  revalidatePath("/registrations/pre");
  revalidatePath("/registrations/spot");
  revalidatePath("/registrations/import");
  revalidatePath("/students");
  revalidatePath("/institutions");
  revalidatePath("/attendance");
  revalidatePath("/winners");
  revalidatePath("/m");
  revalidatePath("/display/main");
  revalidatePath("/settings/database");

  return {
    success: true,
    message:
      params.scope === "ALL_PARTICIPANT_DATA"
        ? "All uploaded registrations, students, schools, attendance, and winners have been cleared. Token counters are reset to 01."
        : "All registrations and winners have been cleared and token counters reset to 01.",
  };
}

/**
 * Server Action: Export full current database state as JSON backup
 */
export async function exportFestivalBackupAction() {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Authentication required." };
  }
  return {
    success: true,
    backup: exportFullBackupJson(),
  };
}
