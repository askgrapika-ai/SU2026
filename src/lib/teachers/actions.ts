"use server";

/**
 * Server Actions for Teacher Management
 * Module: Phase 6 — Bharatiya Samskruti Utsav 2026
 */

import { revalidatePath } from "next/cache";
import {
  TeacherFilterParams,
  CreateTeacherInput,
  UpdateTeacherInput,
  TeacherStatus,
  StudentAssignmentType,
  CompetitionAssignmentType,
} from "@/types/teacher";
import {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  toggleTeacherStatus,
  assignStudentsToTeacher,
  removeStudentAssignment,
  assignCompetitionToTeacher,
  removeCompetitionAssignment,
  getTeacherReportsData,
} from "./store";
import { ensureAppStateHydrated } from "@/lib/persistence/state-sync";

// Mock/Default fallback actor for administrative actions when unauthenticated in test environment
const DEFAULT_ACTOR = {
  id: "user-super-admin-01",
  name: "Super Administrator",
};

export async function getTeachersAction(params: TeacherFilterParams = {}) {
  try {
    await ensureAppStateHydrated();
    const result = getTeachers(params);
    return { success: true, ...result };
  } catch (error) {
    console.error("getTeachersAction error:", error);
    return {
      success: false,
      teachers: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 1,
      error: "Failed to load teachers directory.",
    };
  }
}

export async function getTeacherByIdAction(id: string) {
  try {
    const data = getTeacherById(id);
    if (!data.teacher) {
      return { success: false, error: "Teacher profile not found." };
    }
    return { success: true, ...data };
  } catch (error) {
    console.error("getTeacherByIdAction error:", error);
    return { success: false, error: "Failed to retrieve teacher profile." };
  }
}

export async function createTeacherAction(input: CreateTeacherInput) {
  try {
    const result = createTeacher(input, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath("/teachers");
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("createTeacherAction error:", error);
    return { success: false, error: "Failed to create teacher profile." };
  }
}

export async function updateTeacherAction(id: string, input: UpdateTeacherInput) {
  try {
    const result = updateTeacher(id, input, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath("/teachers");
      revalidatePath(`/teachers/${id}`);
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("updateTeacherAction error:", error);
    return { success: false, error: "Failed to update teacher profile." };
  }
}

export async function toggleTeacherStatusAction(id: string, newStatus: TeacherStatus) {
  try {
    const result = toggleTeacherStatus(id, newStatus, DEFAULT_ACTOR);
    if (result.success) {
      revalidatePath("/teachers");
      revalidatePath(`/teachers/${id}`);
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("toggleTeacherStatusAction error:", error);
    return { success: false, error: "Failed to change teacher status." };
  }
}

export async function assignStudentsToTeacherAction(
  teacherId: string,
  studentIds: string[],
  assignmentType: StudentAssignmentType,
  notes: string = ""
) {
  try {
    const result = assignStudentsToTeacher(
      teacherId,
      studentIds,
      assignmentType,
      notes,
      DEFAULT_ACTOR
    );
    if (result.success) {
      revalidatePath(`/teachers/${teacherId}`);
      revalidatePath(`/teachers/${teacherId}/students`);
      revalidatePath("/teachers");
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("assignStudentsToTeacherAction error:", error);
    return { success: false, assignedCount: 0, skippedCount: 0, error: "Failed to assign students." };
  }
}

export async function removeStudentAssignmentAction(
  assignmentId: string,
  teacherId: string,
  removalNotes?: string
) {
  try {
    const result = removeStudentAssignment(assignmentId, DEFAULT_ACTOR, removalNotes);
    if (result.success) {
      revalidatePath(`/teachers/${teacherId}`);
      revalidatePath(`/teachers/${teacherId}/students`);
      revalidatePath("/teachers");
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("removeStudentAssignmentAction error:", error);
    return { success: false, error: "Failed to remove student assignment." };
  }
}

export async function assignCompetitionToTeacherAction(
  teacherId: string,
  competitionId: string,
  assignmentType: CompetitionAssignmentType,
  notes: string = ""
) {
  try {
    const result = assignCompetitionToTeacher(
      teacherId,
      competitionId,
      assignmentType,
      notes,
      DEFAULT_ACTOR
    );
    if (result.success) {
      revalidatePath(`/teachers/${teacherId}`);
      revalidatePath(`/teachers/${teacherId}/competitions`);
      revalidatePath("/teachers");
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("assignCompetitionToTeacherAction error:", error);
    return { success: false, error: "Failed to assign competition coordinator." };
  }
}

export async function removeCompetitionAssignmentAction(
  assignmentId: string,
  teacherId: string,
  removalNotes?: string
) {
  try {
    const result = removeCompetitionAssignment(assignmentId, DEFAULT_ACTOR, removalNotes);
    if (result.success) {
      revalidatePath(`/teachers/${teacherId}`);
      revalidatePath(`/teachers/${teacherId}/competitions`);
      revalidatePath("/teachers");
      revalidatePath("/teachers/assignments");
      revalidatePath("/teachers/reports");
    }
    return result;
  } catch (error) {
    console.error("removeCompetitionAssignmentAction error:", error);
    return { success: false, error: "Failed to remove competition assignment." };
  }
}

export async function getTeacherReportsAction() {
  try {
    await ensureAppStateHydrated();
    const data = getTeacherReportsData();
    return { success: true, data };
  } catch (error) {
    console.error("getTeacherReportsAction error:", error);
    return { success: false, error: "Failed to compile teacher reports." };
  }
}
