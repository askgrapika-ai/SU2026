"use server";

import { revalidatePath } from "next/cache";
import {
  AttendanceStatus,
  AttendanceFilterParams,
  AttendanceReportDimension,
  StudentAttendanceRecord,
  TeamAttendanceRecord,
  TeacherAttendanceRecord,
  AttendanceDashboardStats,
  AttendanceAuditRecord,
} from "@/types/attendance";
import {
  getAttendanceStats,
  getStudentAttendance,
  markStudentAttendance,
  bulkMarkStudentAttendance,
  getTeamAttendance,
  markTeamMemberAttendance,
  bulkMarkTeamAttendance,
  getTeacherAttendance,
  markTeacherAttendance,
  bulkMarkTeacherAttendance,
  getAttendanceHistory,
  getAttendanceReports,
} from "@/lib/attendance/store";
import { getCurrentUser } from "@/lib/auth/server";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

/**
 * Server Action: Get attendance dashboard statistics
 */
export async function getAttendanceStatsAction(filters?: {
  event_day?: number;
  competition_id?: string;
  venue_id?: string;
}): Promise<AttendanceDashboardStats> {
  await ensureAppStateHydrated();
  return getAttendanceStats(filters);
}

/**
 * Server Action: Get student attendance list
 */
export async function getStudentAttendanceAction(params: AttendanceFilterParams = {}) {
  await ensureAppStateHydrated();
  return getStudentAttendance(params);
}

/**
 * Server Action: Mark individual student attendance
 */
export async function markStudentAttendanceAction(
  recordId: string,
  newStatus: AttendanceStatus,
  reason?: string,
  notes?: string
): Promise<{ success: boolean; record?: StudentAttendanceRecord; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = markStudentAttendance(recordId, newStatus, actor, reason, notes);

  if (result.success) {
    await persistAppState(["registrations"]);
    revalidatePath("/attendance");
    revalidatePath("/attendance/students");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
    revalidatePath("/reports");
    revalidatePath("/reports/attendance");
    revalidatePath("/dashboard");
  }

  return result;
}

/**
 * Server Action: Bulk mark student attendance
 */
export async function bulkMarkStudentAttendanceAction(
  recordIds: string[],
  newStatus: AttendanceStatus,
  notes?: string
): Promise<{ success: boolean; count: number; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = bulkMarkStudentAttendance(recordIds, newStatus, actor, notes);

  if (result.success) {
    await persistAppState(["registrations"]);
    revalidatePath("/attendance");
    revalidatePath("/attendance/students");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
    revalidatePath("/reports");
    revalidatePath("/reports/attendance");
    revalidatePath("/dashboard");
  }

  return result;
}

/**
 * Server Action: Get team attendance list
 */
export async function getTeamAttendanceAction(params: AttendanceFilterParams = {}) {
  await ensureAppStateHydrated();
  return getTeamAttendance(params);
}

/**
 * Server Action: Mark individual team member attendance
 */
export async function markTeamMemberAttendanceAction(
  teamAttendanceId: string,
  studentId: string,
  newStatus: AttendanceStatus,
  reason?: string
): Promise<{ success: boolean; teamRecord?: TeamAttendanceRecord; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = markTeamMemberAttendance(teamAttendanceId, studentId, newStatus, actor, reason);

  if (result.success) {
    revalidatePath("/attendance");
    revalidatePath("/attendance/teams");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
  }

  return result;
}

/**
 * Server Action: Bulk mark entire team attendance
 */
export async function bulkMarkTeamAttendanceAction(
  teamAttendanceId: string,
  newStatus: AttendanceStatus,
  reason?: string
): Promise<{ success: boolean; teamRecord?: TeamAttendanceRecord; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = bulkMarkTeamAttendance(teamAttendanceId, newStatus, actor, reason);

  if (result.success) {
    revalidatePath("/attendance");
    revalidatePath("/attendance/teams");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
  }

  return result;
}

/**
 * Server Action: Get teacher attendance list
 */
export async function getTeacherAttendanceAction(params: AttendanceFilterParams = {}) {
  await ensureAppStateHydrated();
  return getTeacherAttendance(params);
}

/**
 * Server Action: Mark individual teacher attendance
 */
export async function markTeacherAttendanceAction(
  recordId: string,
  newStatus: AttendanceStatus,
  reason?: string,
  notes?: string
): Promise<{ success: boolean; record?: TeacherAttendanceRecord; error?: string }> {
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = markTeacherAttendance(recordId, newStatus, actor, reason, notes);

  if (result.success) {
    revalidatePath("/attendance");
    revalidatePath("/attendance/teachers");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
  }

  return result;
}

/**
 * Server Action: Bulk mark teacher attendance
 */
export async function bulkMarkTeacherAttendanceAction(
  recordIds: string[],
  newStatus: AttendanceStatus
): Promise<{ success: boolean; count: number; error?: string }> {
  const user = await getCurrentUser();
  const actor = user
    ? { id: user.id, name: user.full_name || "Staff Member" }
    : { id: "usr-admin", name: "Simhachalam Akondi (Super Admin)" };

  const result = bulkMarkTeacherAttendance(recordIds, newStatus, actor);

  if (result.success) {
    revalidatePath("/attendance");
    revalidatePath("/attendance/teachers");
    revalidatePath("/attendance/history");
    revalidatePath("/attendance/reports");
  }

  return result;
}

/**
 * Server Action: Get attendance audit history
 */
export async function getAttendanceHistoryAction(params?: {
  type?: "ALL" | "STUDENT" | "TEAM_MEMBER" | "TEACHER";
  search?: string;
  limit?: number;
}): Promise<AttendanceAuditRecord[]> {
  await ensureAppStateHydrated();
  return getAttendanceHistory(params);
}

/**
 * Server Action: Get multi-dimensional attendance reports
 */
export async function getAttendanceReportsAction(
  dimension: AttendanceReportDimension,
  filters: AttendanceFilterParams = {}
) {
  await ensureAppStateHydrated();
  return getAttendanceReports(dimension, filters);
}
