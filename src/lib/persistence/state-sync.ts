/**
 * Central State Hydration & Persistence Coordinator
 * Keeps institutions, students, registrations, winners, live stage sessions,
 * and display announcements synchronized across Vercel serverless invocations.
 */

import {
  getPersistenceMode,
  getRuntimeHydrationMeta,
  loadAllStateSlices,
  saveStateSlice,
} from "./cloud-store";
import {
  getInstitutionsSnapshot,
  hydrateInstitutionsSnapshot,
  resetInstitutionsStore,
} from "@/lib/institutions/store";
import {
  getStudentsSnapshot,
  hydrateStudentsSnapshot,
  resetStudentsStore,
} from "@/lib/students/store";
import {
  getRegistrationsSnapshot,
  hydrateRegistrationsSnapshot,
  resetRegistrationsStore,
} from "@/lib/registrations/store";
import {
  getWinnersSnapshot,
  hydrateWinnersSnapshot,
  resetWinnersStore,
} from "@/lib/winners/store";
import {
  getLiveSnapshot,
  hydrateLiveSnapshot,
  syncUntouchedLiveTimingsFromSchedules,
} from "@/lib/live/store";
import { getDisplaySnapshot, hydrateDisplaySnapshot } from "@/lib/display/store";
import {
  getCompetitionsSnapshot,
  hydrateCompetitionsSnapshot,
} from "@/lib/competitions/store";
import {
  getSchedules,
  getSchedulesSnapshot,
  hydrateSchedulesSnapshot,
} from "@/lib/schedules/store";
import { resetAttendanceStore } from "@/lib/attendance/store";
import {
  getTokenStateSnapshot,
  hydrateTokenStateSnapshot,
} from "@/lib/tokens/store";

export type StateSliceKey =
  | "institutions"
  | "students"
  | "registrations"
  | "winners"
  | "live"
  | "display"
  | "competitions"
  | "schedules"
  | "tokens";

// Re-hydrate from Supabase every 3 seconds if idle in serverless so multi-user desks stay in sync
const HYDRATION_TTL_MS = 3000;

export async function ensureAppStateHydrated(force = false): Promise<void> {
  const mode = getPersistenceMode();
  if (mode === "EPHEMERAL_MEMORY") return;

  const runtime = getRuntimeHydrationMeta();
  const now = Date.now();

  if (mode === "LOCAL_DISK" && runtime.localLoaded && !force) {
    return;
  }

  if (mode === "SUPABASE_CLOUD" && !force && now - runtime.hydratedAtMs < HYDRATION_TTL_MS) {
    return;
  }

  if (runtime.hydratePromise) {
    return runtime.hydratePromise;
  }

  runtime.hydratePromise = (async () => {
    try {
      const allSlices = await loadAllStateSlices();
      if (allSlices) {
        if (allSlices.institutions) hydrateInstitutionsSnapshot(allSlices.institutions);
        if (allSlices.students) hydrateStudentsSnapshot(allSlices.students);
        if (allSlices.registrations) hydrateRegistrationsSnapshot(allSlices.registrations);
        if (allSlices.winners) hydrateWinnersSnapshot(allSlices.winners);
        if (allSlices.live) hydrateLiveSnapshot(allSlices.live);
        if (allSlices.display) hydrateDisplaySnapshot(allSlices.display);
        if (allSlices.competitions) hydrateCompetitionsSnapshot(allSlices.competitions);
        if (mode === "LOCAL_DISK" && allSlices.tokens) {
          hydrateTokenStateSnapshot(allSlices.tokens);
        }
        if (allSlices.schedules) {
          hydrateSchedulesSnapshot(allSlices.schedules);
        } else {
          syncUntouchedLiveTimingsFromSchedules(getSchedules({ limit: 100 }).schedules);
        }
      }
      runtime.hydratedAtMs = Date.now();
      runtime.lastHydratedAt = new Date().toISOString();
      if (mode === "LOCAL_DISK") runtime.localLoaded = true;
    } catch (err) {
      console.error("Failed to hydrate app state:", err);
    } finally {
      runtime.hydratePromise = null;
    }
  })();

  return runtime.hydratePromise;
}

export async function persistAppState(slices: StateSliceKey[]): Promise<void> {
  const mode = getPersistenceMode();
  if (mode === "EPHEMERAL_MEMORY") return;

  const runtime = getRuntimeHydrationMeta();
  const tasks: Array<() => Promise<boolean>> = [];

  for (const key of slices) {
    if (key === "institutions") {
      tasks.push(() => saveStateSlice("institutions", getInstitutionsSnapshot()));
    } else if (key === "students") {
      tasks.push(() => saveStateSlice("students", getStudentsSnapshot()));
    } else if (key === "registrations") {
      tasks.push(() => saveStateSlice("registrations", getRegistrationsSnapshot()));
    } else if (key === "winners") {
      tasks.push(() => saveStateSlice("winners", getWinnersSnapshot()));
    } else if (key === "live") {
      tasks.push(() => saveStateSlice("live", getLiveSnapshot()));
    } else if (key === "display") {
      tasks.push(() => saveStateSlice("display", getDisplaySnapshot()));
    } else if (key === "competitions") {
      tasks.push(() => saveStateSlice("competitions", getCompetitionsSnapshot()));
    } else if (key === "schedules") {
      tasks.push(() => saveStateSlice("schedules", getSchedulesSnapshot()));
    } else if (key === "tokens") {
      if (mode === "LOCAL_DISK") {
        tasks.push(() => saveStateSlice("tokens", getTokenStateSnapshot()));
      }
    }
  }

  const results: boolean[] = [];
  if (mode === "LOCAL_DISK") {
    for (const task of tasks) {
      results.push(await task());
    }
  } else {
    results.push(...(await Promise.all(tasks.map((task) => task()))));
  }
  if (results.some((saved) => !saved)) {
    throw new Error("One or more application state slices could not be persisted.");
  }
  runtime.hydratedAtMs = Date.now();
  if (mode === "LOCAL_DISK") runtime.localLoaded = true;
}

export async function clearAllUploadedFestivalData(
  scope: "ALL_PARTICIPANT_DATA" | "REGISTRATIONS_AND_WINNERS_ONLY" = "ALL_PARTICIPANT_DATA"
): Promise<void> {
  resetRegistrationsStore();
  resetWinnersStore();
  resetAttendanceStore();

  if (scope === "ALL_PARTICIPANT_DATA") {
    resetStudentsStore();
    resetInstitutionsStore();
    await persistAppState(["institutions", "students", "registrations", "winners"]);
  } else {
    await persistAppState(["registrations", "winners"]);
  }
}

export function exportFullBackupJson() {
  return {
    exportedAt: new Date().toISOString(),
    version: "BSU-2026-v1",
    institutions: getInstitutionsSnapshot(),
    students: getStudentsSnapshot(),
    registrations: getRegistrationsSnapshot(),
    winners: getWinnersSnapshot(),
    live: getLiveSnapshot(),
    display: getDisplaySnapshot(),
    tokens: getTokenStateSnapshot(),
  };
}
