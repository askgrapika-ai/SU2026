"use server";

/**
 * Server Actions for Event Days, Scheduling, Multi-Venue Conflict Prevention
 * Module: Phase 8 — Bharatiya Samskruti Utsav 2026
 */

import { revalidatePath } from "next/cache";
import {
  ScheduleFilterParams,
  CreateScheduleInput,
  UpdateScheduleInput,
  RescheduleInput,
  ConflictDetectionResult,
} from "@/types/schedule";
import {
  EVENT_DAYS_LIST,
  getSchedules,
  getScheduleById,
  createSchedule,
  updateSchedule,
  rescheduleSchedule,
  deleteSchedule,
  detectScheduleConflicts,
  getTimelineMatrixData,
  getParticipantAllocations,
  reorderAllocation,
  getScheduleTeachers,
  assignTeacherToSchedule,
  removeTeacherFromSchedule,
  getScheduleReportsData,
} from "./store";
import { recalculateCutoffOnScheduleChange } from "@/lib/cutoffs/store";
import { syncSessionExecutionFromSchedule } from "@/lib/live/store";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

const DEFAULT_ACTOR = {
  id: "user-super-admin-01",
  name: "Super Administrator",
};

export async function getEventDaysAction() {
  try {
    await ensureAppStateHydrated();
    return { success: true, days: EVENT_DAYS_LIST };
  } catch (error) {
    console.error("getEventDaysAction error:", error);
    return { success: false, days: [], error: "Failed to retrieve event days." };
  }
}

export async function getSchedulesAction(params: ScheduleFilterParams = {}) {
  try {
    await ensureAppStateHydrated();
    const result = getSchedules(params);
    return { success: true, ...result };
  } catch (error) {
    console.error("getSchedulesAction error:", error);
    return {
      success: false,
      schedules: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 1,
      error: "Failed to load competition schedules.",
    };
  }
}

export async function getScheduleByIdAction(idOrCode: string) {
  try {
    await ensureAppStateHydrated();
    const data = getScheduleById(idOrCode);
    if (!data.schedule) {
      return { success: false, error: "Schedule slot not found." };
    }
    return { success: true, ...data };
  } catch (error) {
    console.error("getScheduleByIdAction error:", error);
    return { success: false, error: "Failed to retrieve schedule slot." };
  }
}

export async function detectScheduleConflictsAction(params: {
  venue_id: string;
  event_day: 1 | 2 | 3;
  start_time: string;
  end_time: string;
  competition_id: string;
  exclude_slot_id?: string;
}): Promise<{ success: boolean; result?: ConflictDetectionResult; error?: string }> {
  try {
    const result = detectScheduleConflicts(params);
    return { success: true, result };
  } catch (error) {
    console.error("detectScheduleConflictsAction error:", error);
    return { success: false, error: "Collision detection failed." };
  }
}

export async function createScheduleAction(input: CreateScheduleInput) {
  try {
    await ensureAppStateHydrated();
    const result = createSchedule(input, DEFAULT_ACTOR);
    if (result.success && result.schedule) {
      syncSessionExecutionFromSchedule(result.schedule);
      await persistAppState(["schedules", "live"]);
      revalidatePath("/event");
      revalidatePath("/event/schedules");
      revalidatePath("/event/timetable");
      revalidatePath("/event/venue-schedule");
      revalidatePath("/event/timeline");
      revalidatePath("/event/participants");
      revalidatePath("/event/days");
      revalidatePath("/competitions");
      revalidatePath("/live");
      revalidatePath("/m");
      revalidatePath("/display/main");
    }
    return result;
  } catch (error) {
    console.error("createScheduleAction error:", error);
    return { success: false, error: "Failed to create schedule slot." };
  }
}

export async function updateScheduleAction(id: string, input: UpdateScheduleInput) {
  try {
    await ensureAppStateHydrated();
    const result = updateSchedule(id, input, DEFAULT_ACTOR);
    if (result.success && result.schedule) {
      // Recalculate cutoff for Phase 9
      recalculateCutoffOnScheduleChange(
        result.schedule.id,
        result.schedule.start_time,
        result.schedule.event_day,
        DEFAULT_ACTOR
      );
      syncSessionExecutionFromSchedule(result.schedule);
      await persistAppState(["schedules", "live"]);
      revalidatePath("/registrations/control");
      revalidatePath("/event");
      revalidatePath("/event/schedules");
      revalidatePath(`/event/schedules/${id}`);
      revalidatePath("/event/timetable");
      revalidatePath("/event/venue-schedule");
      revalidatePath("/event/timeline");
      revalidatePath("/event/participants");
      revalidatePath("/event/days");
      revalidatePath("/competitions");
      revalidatePath("/live");
      revalidatePath("/m");
      revalidatePath("/display/main");
    }
    return result;
  } catch (error) {
    console.error("updateScheduleAction error:", error);
    return { success: false, error: "Failed to update schedule slot." };
  }
}

export async function rescheduleScheduleAction(id: string, input: RescheduleInput) {
  try {
    await ensureAppStateHydrated();
    const result = rescheduleSchedule(id, input, DEFAULT_ACTOR);
    if (result.success && result.schedule) {
      // Recalculate cutoff for Phase 9
      recalculateCutoffOnScheduleChange(
        result.schedule.id,
        result.schedule.start_time,
        result.schedule.event_day,
        DEFAULT_ACTOR
      );
      syncSessionExecutionFromSchedule(result.schedule);
      await persistAppState(["schedules", "live"]);
      revalidatePath("/registrations/control");
      revalidatePath("/event");
      revalidatePath("/event/schedules");
      revalidatePath(`/event/schedules/${id}`);
      revalidatePath(`/event/schedules/${id}/reschedule`);
      revalidatePath("/event/timetable");
      revalidatePath("/event/venue-schedule");
      revalidatePath("/event/timeline");
      revalidatePath("/event/participants");
      revalidatePath("/live");
      revalidatePath("/m");
      revalidatePath("/display/main");
    }
    return result;
  } catch (error) {
    console.error("rescheduleScheduleAction error:", error);
    return { success: false, error: "Failed to reschedule competition." };
  }
}

export async function deleteScheduleAction(id: string) {
  try {
    await ensureAppStateHydrated();
    const result = deleteSchedule(id, DEFAULT_ACTOR);
    if (result.success) {
      await persistAppState(["schedules"]);
      revalidatePath("/event");
      revalidatePath("/event/schedules");
      revalidatePath("/event/participants");
      revalidatePath("/event/days");
      revalidatePath("/live");
      revalidatePath("/m");
      revalidatePath("/display/main");
    }
    return result;
  } catch (error) {
    console.error("deleteScheduleAction error:", error);
    return { success: false, error: "Failed to delete schedule slot." };
  }
}

export async function getTimelineMatrixAction(eventDay: 1 | 2 | 3 = 1) {
  try {
    await ensureAppStateHydrated();
    const matrix = getTimelineMatrixData(eventDay);
    return { success: true, matrix };
  } catch (error) {
    console.error("getTimelineMatrixAction error:", error);
    return { success: false, matrix: null, error: "Failed to build timeline matrix." };
  }
}

export async function getParticipantAllocationsAction(params: {
  schedule_id?: string;
  competition_id?: string;
  query?: string;
}) {
  try {
    const allocations = getParticipantAllocations(params);
    return { success: true, allocations };
  } catch (error) {
    console.error("getParticipantAllocationsAction error:", error);
    return { success: false, allocations: [], error: "Failed to retrieve participant allocations." };
  }
}

export async function reorderAllocationAction(
  allocationId: string,
  direction: "UP" | "DOWN"
) {
  try {
    const result = reorderAllocation(allocationId, direction, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath("/event/participants");
      revalidatePath("/event/schedules");
    }
    return result;
  } catch (error) {
    console.error("reorderAllocationAction error:", error);
    return { success: false, allocations: [], error: "Failed to reorder allocation." };
  }
}

export async function getScheduleTeachersAction(scheduleId: string) {
  try {
    const teachers = getScheduleTeachers(scheduleId);
    return { success: true, teachers };
  } catch (error) {
    console.error("getScheduleTeachersAction error:", error);
    return { success: false, teachers: [], error: "Failed to retrieve assigned teachers." };
  }
}

export async function assignTeacherToScheduleAction(input: {
  schedule_id: string;
  teacher_id: string;
  assignment_type: any;
}) {
  try {
    const result = assignTeacherToSchedule(input, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath(`/event/schedules/${input.schedule_id}`);
      revalidatePath(`/event/schedules/${input.schedule_id}/teachers`);
    }
    return result;
  } catch (error) {
    console.error("assignTeacherToScheduleAction error:", error);
    return { success: false, error: "Failed to assign teacher to schedule." };
  }
}

export async function removeTeacherFromScheduleAction(assignmentId: string, scheduleId: string) {
  try {
    const result = removeTeacherFromSchedule(assignmentId, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath(`/event/schedules/${scheduleId}`);
      revalidatePath(`/event/schedules/${scheduleId}/teachers`);
    }
    return result;
  } catch (error) {
    console.error("removeTeacherFromScheduleAction error:", error);
    return { success: false, error: "Failed to remove teacher assignment." };
  }
}

export async function getScheduleReportsAction() {
  try {
    await ensureAppStateHydrated();
    const reports = getScheduleReportsData();
    return { success: true, reports };
  } catch (error) {
    console.error("getScheduleReportsAction error:", error);
    return { success: false, reports: null, error: "Failed to retrieve schedule reports." };
  }
}
