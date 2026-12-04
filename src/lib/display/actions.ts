"use server";

import { revalidatePath } from "next/cache";
import {
  DisplaySettings,
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
  LiveAnnouncement,
  PublicDisplayPayload,
} from "@/types/display";
import {
  getDisplaySettings,
  updateDisplaySettings,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getPublicDisplayData,
} from "@/lib/display/store";
import { getCurrentUser } from "@/lib/auth/server";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

function revalidateDisplayRoutes() {
  revalidatePath("/display/main");
  revalidatePath("/display");
  revalidatePath("/m");
  revalidatePath("/settings/display");
  revalidatePath("/live/display-settings");
}

export async function getDisplaySettingsAction(): Promise<DisplaySettings> {
  await ensureAppStateHydrated();
  return getDisplaySettings();
}

export async function updateDisplaySettingsAction(
  input: Partial<DisplaySettings>
): Promise<{ success: boolean; message: string; settings?: DisplaySettings }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Authentication required to update display settings." };
  }

  // Permission check
  const allowedRoles = ["super_admin", "admin", "live_manager", "registration_team"];
  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      message: "Insufficient permissions. Only Administrators can modify public display configurations.",
    };
  }

  const updated = updateDisplaySettings(input, user.full_name);
  await persistAppState(["display"]);
  revalidateDisplayRoutes();
  return { success: true, message: "Display settings updated successfully.", settings: updated };
}

export async function toggleDisplayEnabledAction(
  enabled: boolean
): Promise<{ success: boolean; message: string }> {
  return updateDisplaySettingsAction({ is_enabled: enabled });
}

export async function setActiveDayAction(
  day: 1 | 2 | 3
): Promise<{ success: boolean; message: string }> {
  return updateDisplaySettingsAction({ active_event_day: day });
}

export async function setRotationIntervalAction(
  seconds: number
): Promise<{ success: boolean; message: string }> {
  if (seconds < 5 || seconds > 120) {
    return { success: false, message: "Schedule rotation interval must be between 5 and 120 seconds." };
  }
  return updateDisplaySettingsAction({ schedule_rotation_seconds: seconds });
}

export async function getAnnouncementsAction(): Promise<LiveAnnouncement[]> {
  await ensureAppStateHydrated();
  return getAnnouncements();
}

export async function createAnnouncementAction(
  input: CreateAnnouncementInput
): Promise<{ success: boolean; message: string; announcement?: LiveAnnouncement }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Authentication required to create announcements." };
  }

  const allowedRoles = ["super_admin", "admin", "live_manager", "registration_team"];
  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      message: "Insufficient permissions. Only Administrators can publish live announcements.",
    };
  }

  const result = createAnnouncement(input, user.full_name);
  if (result.success) {
    await persistAppState(["display"]);
    revalidateDisplayRoutes();
  }
  return result;
}

export async function updateAnnouncementAction(
  id: string,
  input: UpdateAnnouncementInput
): Promise<{ success: boolean; message: string; announcement?: LiveAnnouncement }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Authentication required to modify announcements." };
  }

  const allowedRoles = ["super_admin", "admin", "live_manager", "registration_team"];
  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      message: "Insufficient permissions to update announcements.",
    };
  }

  const result = updateAnnouncement(id, input, user.full_name);
  if (result.success) {
    await persistAppState(["display"]);
    revalidateDisplayRoutes();
  }
  return result;
}

export async function deleteAnnouncementAction(
  id: string
): Promise<{ success: boolean; message: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Authentication required to remove announcements." };
  }

  const allowedRoles = ["super_admin", "admin", "live_manager", "registration_team"];
  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      message: "Insufficient permissions to delete announcements.",
    };
  }

  const result = deleteAnnouncement(id, user.full_name);
  if (result.success) {
    await persistAppState(["display"]);
    revalidateDisplayRoutes();
  }
  return result;
}

export async function getPublicDisplayDataAction(
  day?: 1 | 2 | 3
): Promise<PublicDisplayPayload> {
  await ensureAppStateHydrated();
  return getPublicDisplayData(day);
}
