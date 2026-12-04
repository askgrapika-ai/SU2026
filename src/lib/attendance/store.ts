/**
 * In-Memory Attendance Store & Engine for Bharatiya Samskruti Utsav 2026
 * Module: Phase 10 — Attendance Management System
 */

import {
  AttendanceStatus,
  TeamSummaryStatus,
  StudentAttendanceRecord,
  TeamMemberAttendanceRecord,
  TeamAttendanceRecord,
  TeacherAttendanceRecord,
  AttendanceAuditRecord,
  AttendanceDashboardStats,
  AttendanceFilterParams,
  AttendanceReportDimension,
  AttendanceReportRow,
} from "@/types/attendance";
import { INITIAL_REGISTRATIONS } from "@/lib/registrations/store";
import { INITIAL_TEACHERS } from "@/lib/teachers/store";
import { getSchedules } from "@/lib/schedules/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

// Internal in-memory stores
let studentAttendance: StudentAttendanceRecord[] = [];
let teamAttendance: TeamAttendanceRecord[] = [];
let teacherAttendance: TeacherAttendanceRecord[] = [];
let auditHistory: AttendanceAuditRecord[] = [];
let isInitialized = false;

/**
 * Duty roles distribution for teachers
 */
const DUTY_ROLES = [
  "Stage Coordinator",
  "Judge Coordinator",
  "Registration In-charge",
  "Reporting Desk Head",
  "Timekeeper & Bell In-charge",
  "Discipline & Venue Monitor",
  "Certificate & Memento Desk",
  "General Stage Assistant",
];

/**
 * Re-calculate team summary status based on members
 */
export function computeTeamSummaryStatus(
  members: TeamMemberAttendanceRecord[]
): {
  summary_status: TeamSummaryStatus;
  present_members: number;
  absent_members: number;
} {
  if (!members || members.length === 0) {
    return { summary_status: "NOT_MARKED", present_members: 0, absent_members: 0 };
  }

  const presentCount = members.filter((m) => m.status === "PRESENT").length;
  const absentCount = members.filter((m) => m.status === "ABSENT").length;
  const notMarkedCount = members.filter((m) => m.status === "NOT_MARKED").length;

  let summary: TeamSummaryStatus = "NOT_MARKED";
  if (presentCount === members.length) {
    summary = "PRESENT";
  } else if (absentCount === members.length) {
    summary = "ABSENT";
  } else if (presentCount > 0 || absentCount > 0) {
    summary = "PARTIALLY_PRESENT";
  } else {
    summary = "NOT_MARKED";
  }

  return {
    summary_status: summary,
    present_members: presentCount,
    absent_members: absentCount,
  };
}

/**
 * Initialize Attendance Records from Registrations, Schedules, and Teachers
 */
export function initializeAttendanceStore() {
  if (isInitialized) return;

  const schedulesResult = getSchedules({ limit: 100 });
  const allSchedules = schedulesResult.schedules || [];

  studentAttendance = [];
  teamAttendance = [];
  teacherAttendance = [];
  auditHistory = [];

  // 1. Seed Individual Student Attendance
  const individualRegs = INITIAL_REGISTRATIONS.filter((r) => r.participation_type === "INDIVIDUAL");
  let studentCounter = 1;

  for (const reg of individualRegs) {
    const student = reg.students && reg.students[0];
    if (!student) continue;

    // Find schedule matching competition
    const matchedSchedule =
      allSchedules.find((s) => s.competition_code === reg.competition_code) ||
      allSchedules[0];

    // Seed realistic status based on index
    let initialStatus: AttendanceStatus = "NOT_MARKED";
    let checkIn: string | null = null;
    let markedBy: string | null = null;

    if (studentCounter % 4 === 1 || studentCounter % 4 === 2) {
      initialStatus = "PRESENT";
      checkIn = `2026-12-17T08:${String(15 + (studentCounter % 30)).padStart(2, "0")}:00.000Z`;
      markedBy = "Simhachalam Akondi (Super Admin)";
    } else if (studentCounter % 4 === 3) {
      initialStatus = "ABSENT";
      checkIn = null;
      markedBy = "Venkat Rao (Coordinator)";
    }

    const rec: StudentAttendanceRecord = {
      id: `att-stu-${student.student_id}-${studentCounter}`,
      registration_id: reg.id,
      registration_code: reg.registration_code,
      student_id: student.student_id,
      student_code: student.student_code,
      student_name: student.student_name,
      institution_id: reg.institution_id,
      institution_name: reg.institution_name,
      branch_name: student.branch_name || null,
      class_name: student.class_name,
      category_name: student.category_name,
      parent_phone: student.parent_phone,
      competition_id: reg.competition_id,
      competition_code: reg.competition_code,
      competition_name_english: reg.competition_name_english,
      competition_name_telugu: reg.competition_name_telugu,
      schedule_id: matchedSchedule ? matchedSchedule.id : "sch-seed-01",
      schedule_code: matchedSchedule ? matchedSchedule.schedule_code : "SCH-2026-00001",
      venue_id: matchedSchedule ? matchedSchedule.venue_id : "ven-001",
      venue_name: matchedSchedule ? matchedSchedule.venue_name : "Sri Krishna Auditorium",
      event_day: matchedSchedule ? matchedSchedule.event_day : 1,
      session: matchedSchedule ? matchedSchedule.session : "MORNING",
      start_time: matchedSchedule ? matchedSchedule.start_time : "09:00",
      status: initialStatus,
      check_in_time: checkIn,
      notes: initialStatus === "PRESENT" ? "Biometric badge verified at entry desk" : initialStatus === "ABSENT" ? "Participant did not report by cutoff" : null,
      marked_by_name: markedBy,
      updated_at: new Date().toISOString(),
    };

    studentAttendance.push(rec);
    studentCounter++;
  }

  // 2. Seed Team Attendance
  const groupRegs = INITIAL_REGISTRATIONS.filter((r) => r.participation_type === "GROUP" && r.team);
  let teamCounter = 1;

  for (const reg of groupRegs) {
    const team = reg.team!;
    const matchedSchedule =
      allSchedules.find((s) => s.competition_code === reg.competition_code) ||
      allSchedules[1] ||
      allSchedules[0];

    const teamAttId = `att-team-${team.id}-${teamCounter}`;
    const membersList: TeamMemberAttendanceRecord[] = (team.members || []).map((m, mIdx) => {
      let memberStatus: AttendanceStatus = "NOT_MARKED";
      let memberCheckIn: string | null = null;

      // Realistic mix for team testing
      if (teamCounter % 3 === 1) {
        // All present
        memberStatus = "PRESENT";
        memberCheckIn = `2026-12-17T08:45:00.000Z`;
      } else if (teamCounter % 3 === 2) {
        // Partial: leader and first member present, rest absent
        memberStatus = mIdx < 2 ? "PRESENT" : "ABSENT";
        memberCheckIn = mIdx < 2 ? `2026-12-17T08:50:00.000Z` : null;
      } else {
        // Not marked
        memberStatus = "NOT_MARKED";
      }

      return {
        id: `att-tm-${team.id}-${m.student_id}`,
        team_attendance_id: teamAttId,
        student_id: m.student_id,
        student_code: m.student_code,
        student_name: m.student_name,
        class_name: m.class_name,
        category_name: m.category_name,
        parent_phone: m.parent_phone,
        member_role: m.member_role,
        status: memberStatus,
        check_in_time: memberCheckIn,
        updated_at: new Date().toISOString(),
      };
    });

    const summary = computeTeamSummaryStatus(membersList);

    const teamRec: TeamAttendanceRecord = {
      id: teamAttId,
      registration_id: reg.id,
      registration_code: reg.registration_code,
      team_id: team.id,
      team_code: team.team_code,
      team_name: team.team_name,
      institution_id: reg.institution_id,
      institution_name: reg.institution_name,
      branch_name: reg.branch_name || null,
      competition_id: reg.competition_id,
      competition_code: reg.competition_code,
      competition_name_english: reg.competition_name_english,
      competition_name_telugu: reg.competition_name_telugu,
      schedule_id: matchedSchedule ? matchedSchedule.id : "sch-seed-02",
      schedule_code: matchedSchedule ? matchedSchedule.schedule_code : "SCH-2026-00002",
      venue_id: matchedSchedule ? matchedSchedule.venue_id : "ven-002",
      venue_name: matchedSchedule ? matchedSchedule.venue_name : "Sharada Devi Seminar Hall",
      event_day: matchedSchedule ? matchedSchedule.event_day : 1,
      session: matchedSchedule ? matchedSchedule.session : "MORNING",
      start_time: matchedSchedule ? matchedSchedule.start_time : "09:30",
      summary_status: summary.summary_status,
      total_members: membersList.length,
      present_members: summary.present_members,
      absent_members: summary.absent_members,
      members: membersList,
      notes: summary.summary_status === "PRESENT" ? "Full troupe reported on time" : summary.summary_status === "PARTIALLY_PRESENT" ? "2 members pending costume change" : null,
      marked_by_name: summary.summary_status !== "NOT_MARKED" ? "K. Lakshmi (Stage Incharge)" : null,
      updated_at: new Date().toISOString(),
    };

    teamAttendance.push(teamRec);
    teamCounter++;
  }

  // 3. Seed Teacher Attendance
  let tchCounter = 1;
  for (const teacher of INITIAL_TEACHERS) {
    const assignedSchedule = allSchedules[(tchCounter - 1) % allSchedules.length] || allSchedules[0];
    const dutyRole = DUTY_ROLES[(tchCounter - 1) % DUTY_ROLES.length];

    let tStatus: AttendanceStatus = "NOT_MARKED";
    let tCheckIn: string | null = null;
    let markedBy: string | null = null;

    if (tchCounter % 3 === 1 || tchCounter % 3 === 2) {
      tStatus = "PRESENT";
      tCheckIn = `2026-12-17T07:${String(45 + (tchCounter % 15)).padStart(2, "0")}:00.000Z`;
      markedBy = "Simhachalam Akondi (Super Admin)";
    } else if (tchCounter === 6 || tchCounter === 12) {
      tStatus = "ABSENT";
      tCheckIn = null;
      markedBy = "Venkat Rao (Coordinator)";
    }

    const tRec: TeacherAttendanceRecord = {
      id: `att-tch-${teacher.id}`,
      teacher_id: teacher.id,
      teacher_code: teacher.teacher_code,
      teacher_name: teacher.teacher_name,
      contact_number: teacher.contact_number,
      institution_id: teacher.institution_id,
      institution_name: teacher.institution_name,
      designation: teacher.designation,
      competition_id: assignedSchedule ? assignedSchedule.competition_id : "comp-01",
      competition_code: assignedSchedule ? assignedSchedule.competition_code : "COMP-01",
      competition_name_english: assignedSchedule ? assignedSchedule.competition_name_english : "Bhagavad Gita Sloka Recitation",
      schedule_id: assignedSchedule ? assignedSchedule.id : "sch-seed-01",
      schedule_code: assignedSchedule ? assignedSchedule.schedule_code : "SCH-2026-00001",
      venue_id: assignedSchedule ? assignedSchedule.venue_id : "ven-001",
      venue_name: assignedSchedule ? assignedSchedule.venue_name : "Sri Krishna Auditorium",
      event_day: assignedSchedule ? assignedSchedule.event_day : 1,
      session: assignedSchedule ? assignedSchedule.session : "MORNING",
      start_time: assignedSchedule ? assignedSchedule.start_time : "09:00",
      duty_role: dutyRole,
      status: tStatus,
      check_in_time: tCheckIn,
      notes: tStatus === "PRESENT" ? "Signed faculty duty register at main office" : tStatus === "ABSENT" ? "Official leave sanctioned" : null,
      marked_by_name: markedBy,
      updated_at: new Date().toISOString(),
    };

    teacherAttendance.push(tRec);
    tchCounter++;
  }

  // 4. Seed Audit History
  auditHistory = [
    {
      id: "aud-001",
      attendance_type: "STUDENT",
      record_id: studentAttendance[0]?.id || "att-stu-01",
      participant_id: studentAttendance[0]?.student_id || "stu-01",
      participant_code: studentAttendance[0]?.student_code || "STU-2026-00001",
      participant_name: studentAttendance[0]?.student_name || "M. Sai Charan",
      competition_name: "Bhagavad Gita Sloka Recitation",
      schedule_code: "SCH-2026-00001",
      previous_status: "NOT_MARKED",
      new_status: "PRESENT",
      reason: "Initial roll-call check-in at entrance desk",
      corrected_by_name: "Simhachalam Akondi (Super Admin)",
      created_at: "2026-12-17T08:20:00.000Z",
    },
    {
      id: "aud-002",
      attendance_type: "STUDENT",
      record_id: studentAttendance[2]?.id || "att-stu-03",
      participant_id: studentAttendance[2]?.student_id || "stu-03",
      participant_code: studentAttendance[2]?.student_code || "STU-2026-00003",
      participant_name: studentAttendance[2]?.student_name || "K. Venkata Raman",
      competition_name: "Classical Solo Vocal",
      schedule_code: "SCH-2026-00004",
      previous_status: "PRESENT",
      new_status: "ABSENT",
      reason: "Accidentally tagged present during early batch call; student did not arrive",
      corrected_by_name: "Venkat Rao (Coordinator)",
      created_at: "2026-12-17T09:10:00.000Z",
    },
    {
      id: "aud-003",
      attendance_type: "TEACHER",
      record_id: teacherAttendance[1]?.id || "att-tch-02",
      participant_id: teacherAttendance[1]?.teacher_id || "tch-02",
      participant_code: teacherAttendance[1]?.teacher_code || "TCH-2026-00002",
      participant_name: teacherAttendance[1]?.teacher_name || "K. Rama Devi",
      competition_name: "Kuchipudi Solo Dance",
      schedule_code: "SCH-2026-00006",
      previous_status: "NOT_MARKED",
      new_status: "PRESENT",
      reason: "Assigned as stage coordinator at Sri Krishna Auditorium",
      corrected_by_name: "Simhachalam Akondi (Super Admin)",
      created_at: "2026-12-17T08:00:00.000Z",
    },
  ];

  isInitialized = true;
}

/**
 * Helper to ensure store is ready
 */
function ensureReady() {
  if (!isInitialized) {
    initializeAttendanceStore();
  }
}

/**
 * 1. Get Dashboard Summary Statistics
 */
export function getAttendanceStats(filters?: { event_day?: number; competition_id?: string; venue_id?: string }): AttendanceDashboardStats {
  ensureReady();

  let students = studentAttendance;
  let teams = teamAttendance;
  let teachers = teacherAttendance;

  if (filters?.event_day && filters.event_day !== 0) {
    students = students.filter((s) => s.event_day === filters.event_day);
    teams = teams.filter((t) => t.event_day === filters.event_day);
    teachers = teachers.filter((tch) => tch.event_day === filters.event_day);
  }

  if (filters?.competition_id && filters.competition_id !== "ALL") {
    students = students.filter((s) => s.competition_id === filters.competition_id || s.competition_code === filters.competition_id);
    teams = teams.filter((t) => t.competition_id === filters.competition_id || t.competition_code === filters.competition_id);
    teachers = teachers.filter((tch) => tch.competition_id === filters.competition_id || tch.competition_code === filters.competition_id);
  }

  if (filters?.venue_id && filters.venue_id !== "ALL") {
    students = students.filter((s) => s.venue_id === filters.venue_id);
    teams = teams.filter((t) => t.venue_id === filters.venue_id);
    teachers = teachers.filter((tch) => tch.venue_id === filters.venue_id);
  }

  const stuPres = students.filter((s) => s.status === "PRESENT").length;
  const stuAbs = students.filter((s) => s.status === "ABSENT").length;
  const stuNot = students.filter((s) => s.status === "NOT_MARKED").length;

  const teamPres = teams.filter((t) => t.summary_status === "PRESENT").length;
  const teamPart = teams.filter((t) => t.summary_status === "PARTIALLY_PRESENT").length;
  const teamAbs = teams.filter((t) => t.summary_status === "ABSENT").length;
  const teamNot = teams.filter((t) => t.summary_status === "NOT_MARKED").length;

  const tchPres = teachers.filter((tch) => tch.status === "PRESENT").length;
  const tchAbs = teachers.filter((tch) => tch.status === "ABSENT").length;
  const tchNot = teachers.filter((tch) => tch.status === "NOT_MARKED").length;

  const stuTurnout = students.length > 0 ? Math.round((stuPres / students.length) * 100) : 0;
  const teamTurnout = teams.length > 0 ? Math.round(((teamPres + teamPart * 0.5) / teams.length) * 100) : 0;
  const tchTurnout = teachers.length > 0 ? Math.round((tchPres / teachers.length) * 100) : 0;

  const totalParticipants = students.length + teams.length + teachers.length;
  const totalPresentEquivalent = stuPres + teamPres + (teamPart * 0.5) + tchPres;
  const overallTurnout = totalParticipants > 0 ? Math.round((totalPresentEquivalent / totalParticipants) * 100) : 0;

  // Active schedules today
  const distinctScheduleIds = new Set([
    ...students.map((s) => s.schedule_id),
    ...teams.map((t) => t.schedule_id),
  ]);

  return {
    total_registered_students: students.length,
    total_registered_teams: teams.length,
    total_assigned_teachers: teachers.length,
    students_present: stuPres,
    students_absent: stuAbs,
    students_not_marked: stuNot,
    teams_present: teamPres,
    teams_partially_present: teamPart,
    teams_absent: teamAbs,
    teams_not_marked: teamNot,
    teachers_present: tchPres,
    teachers_absent: tchAbs,
    teachers_not_marked: tchNot,
    student_turnout_percentage: stuTurnout,
    team_turnout_percentage: teamTurnout,
    teacher_turnout_percentage: tchTurnout,
    overall_attendance_percentage: overallTurnout,
    active_schedules_today: distinctScheduleIds.size,
  };
}

/**
 * 2. Get Student Attendance with Filters and Pagination
 */
export function getStudentAttendance(params: AttendanceFilterParams = {}): {
  records: StudentAttendanceRecord[];
  total: number;
  presentCount: number;
  absentCount: number;
  notMarkedCount: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  ensureReady();

  let filtered = [...studentAttendance];

  if (params.event_day && params.event_day !== "ALL") {
    filtered = filtered.filter((r) => r.event_day === Number(params.event_day));
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    filtered = filtered.filter((r) => r.competition_id === params.competition_id || r.competition_code === params.competition_id);
  }

  if (params.schedule_id && params.schedule_id !== "ALL") {
    filtered = filtered.filter((r) => r.schedule_id === params.schedule_id || r.schedule_code === params.schedule_id);
  }

  if (params.venue_id && params.venue_id !== "ALL") {
    filtered = filtered.filter((r) => r.venue_id === params.venue_id);
  }

  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((r) => r.status === params.status);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    filtered = filtered.filter((r) => r.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    filtered = filtered.filter(
      (r) =>
        r.student_name.toLowerCase().includes(q) ||
        r.student_code.toLowerCase().includes(q) ||
        r.registration_code.toLowerCase().includes(q) ||
        r.institution_name.toLowerCase().includes(q) ||
        r.competition_name_english.toLowerCase().includes(q)
    );
  }

  const presentCount = filtered.filter((r) => r.status === "PRESENT").length;
  const absentCount = filtered.filter((r) => r.status === "ABSENT").length;
  const notMarkedCount = filtered.filter((r) => r.status === "NOT_MARKED").length;

  const total = filtered.length;
  const page = params.page || 1;
  const limit = params.limit || 25;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIdx = (page - 1) * limit;
  const paginated = filtered.slice(startIdx, startIdx + limit);

  return {
    records: paginated,
    total,
    presentCount,
    absentCount,
    notMarkedCount,
    page,
    limit,
    totalPages,
  };
}

/**
 * 3. Mark Individual Student Attendance
 */
export function markStudentAttendance(
  recordId: string,
  newStatus: AttendanceStatus,
  actor: { id: string; name: string },
  reason?: string,
  notes?: string
): { success: boolean; record?: StudentAttendanceRecord; error?: string } {
  ensureReady();

  const record = studentAttendance.find((r) => r.id === recordId);
  if (!record) {
    return { success: false, error: "Student attendance record not found." };
  }

  const oldStatus = record.status;
  record.status = newStatus;
  record.updated_at = new Date().toISOString();
  record.marked_by_name = actor.name;
  if (notes) record.notes = notes;

  if (newStatus === "PRESENT") {
    record.check_in_time = new Date().toISOString();
  } else if (newStatus === "ABSENT" || newStatus === "NOT_MARKED") {
    record.check_in_time = null;
  }

  // Audit history
  auditHistory.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    attendance_type: "STUDENT",
    record_id: record.id,
    participant_id: record.student_id,
    participant_code: record.student_code,
    participant_name: record.student_name,
    competition_name: record.competition_name_english,
    schedule_code: record.schedule_code,
    previous_status: oldStatus,
    new_status: newStatus,
    reason: reason || (newStatus === "PRESENT" ? "Roll-call check-in" : "Marked absent during verification"),
    corrected_by_name: actor.name,
    created_at: new Date().toISOString(),
  });

  // Activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "UPDATE",
    module: "Attendance",
    record_id: record.id,
    description: `Updated student attendance for ${record.student_name} (${record.student_code}) to ${newStatus}.`,
    created_at: new Date().toISOString(),
  });

  return { success: true, record };
}

/**
 * 4. Bulk Mark Student Attendance
 */
export function bulkMarkStudentAttendance(
  recordIds: string[],
  newStatus: AttendanceStatus,
  actor: { id: string; name: string },
  notes?: string
): { success: boolean; count: number; error?: string } {
  ensureReady();

  let count = 0;
  for (const id of recordIds) {
    const res = markStudentAttendance(
      id,
      newStatus,
      actor,
      `Bulk attendance marking applied (${newStatus})`,
      notes
    );
    if (res.success) count++;
  }

  return { success: true, count };
}

/**
 * 5. Get Team Attendance with Filters and Pagination
 */
export function getTeamAttendance(params: AttendanceFilterParams = {}): {
  records: TeamAttendanceRecord[];
  total: number;
  presentCount: number;
  partialCount: number;
  absentCount: number;
  notMarkedCount: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  ensureReady();

  let filtered = [...teamAttendance];

  if (params.event_day && params.event_day !== "ALL") {
    filtered = filtered.filter((r) => r.event_day === Number(params.event_day));
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    filtered = filtered.filter((r) => r.competition_id === params.competition_id || r.competition_code === params.competition_id);
  }

  if (params.schedule_id && params.schedule_id !== "ALL") {
    filtered = filtered.filter((r) => r.schedule_id === params.schedule_id || r.schedule_code === params.schedule_id);
  }

  if (params.venue_id && params.venue_id !== "ALL") {
    filtered = filtered.filter((r) => r.venue_id === params.venue_id);
  }

  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((r) => r.summary_status === params.status);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    filtered = filtered.filter((r) => r.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    filtered = filtered.filter(
      (r) =>
        r.team_name.toLowerCase().includes(q) ||
        r.team_code.toLowerCase().includes(q) ||
        r.registration_code.toLowerCase().includes(q) ||
        r.institution_name.toLowerCase().includes(q) ||
        r.competition_name_english.toLowerCase().includes(q)
    );
  }

  const presentCount = filtered.filter((r) => r.summary_status === "PRESENT").length;
  const partialCount = filtered.filter((r) => r.summary_status === "PARTIALLY_PRESENT").length;
  const absentCount = filtered.filter((r) => r.summary_status === "ABSENT").length;
  const notMarkedCount = filtered.filter((r) => r.summary_status === "NOT_MARKED").length;

  const total = filtered.length;
  const page = params.page || 1;
  const limit = params.limit || 25;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIdx = (page - 1) * limit;
  const paginated = filtered.slice(startIdx, startIdx + limit);

  return {
    records: paginated,
    total,
    presentCount,
    partialCount,
    absentCount,
    notMarkedCount,
    page,
    limit,
    totalPages,
  };
}

/**
 * 6. Mark Individual Team Member Attendance
 */
export function markTeamMemberAttendance(
  teamAttendanceId: string,
  studentId: string,
  newStatus: AttendanceStatus,
  actor: { id: string; name: string },
  reason?: string
): { success: boolean; teamRecord?: TeamAttendanceRecord; error?: string } {
  ensureReady();

  const team = teamAttendance.find((t) => t.id === teamAttendanceId);
  if (!team) {
    return { success: false, error: "Team attendance record not found." };
  }

  const member = team.members.find((m) => m.student_id === studentId);
  if (!member) {
    return { success: false, error: "Team member not found in this team." };
  }

  const oldStatus = member.status;
  member.status = newStatus;
  member.updated_at = new Date().toISOString();
  member.check_in_time = newStatus === "PRESENT" ? new Date().toISOString() : null;

  // Recalculate team summary
  const summary = computeTeamSummaryStatus(team.members);
  team.summary_status = summary.summary_status;
  team.present_members = summary.present_members;
  team.absent_members = summary.absent_members;
  team.updated_at = new Date().toISOString();
  team.marked_by_name = actor.name;

  // Audit history
  auditHistory.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    attendance_type: "TEAM_MEMBER",
    record_id: member.id,
    participant_id: member.student_id,
    participant_code: member.student_code,
    participant_name: `${member.student_name} (${team.team_name})`,
    competition_name: team.competition_name_english,
    schedule_code: team.schedule_code,
    previous_status: oldStatus,
    new_status: newStatus,
    reason: reason || `Updated team member attendance to ${newStatus}`,
    corrected_by_name: actor.name,
    created_at: new Date().toISOString(),
  });

  return { success: true, teamRecord: team };
}

/**
 * 7. Bulk Mark Team Attendance (All members in team)
 */
export function bulkMarkTeamAttendance(
  teamAttendanceId: string,
  newStatus: AttendanceStatus,
  actor: { id: string; name: string },
  reason?: string
): { success: boolean; teamRecord?: TeamAttendanceRecord; error?: string } {
  ensureReady();

  const team = teamAttendance.find((t) => t.id === teamAttendanceId);
  if (!team) {
    return { success: false, error: "Team attendance record not found." };
  }

  const now = new Date().toISOString();
  team.members.forEach((m) => {
    m.status = newStatus;
    m.check_in_time = newStatus === "PRESENT" ? now : null;
    m.updated_at = now;
  });

  const summary = computeTeamSummaryStatus(team.members);
  team.summary_status = summary.summary_status;
  team.present_members = summary.present_members;
  team.absent_members = summary.absent_members;
  team.updated_at = now;
  team.marked_by_name = actor.name;

  auditHistory.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    attendance_type: "TEAM_MEMBER",
    record_id: team.id,
    participant_id: team.team_id,
    participant_code: team.team_code,
    participant_name: `All Members of ${team.team_name}`,
    competition_name: team.competition_name_english,
    schedule_code: team.schedule_code,
    previous_status: "MIXED",
    new_status: newStatus,
    reason: reason || `Bulk marked all ${team.members.length} team members as ${newStatus}`,
    corrected_by_name: actor.name,
    created_at: now,
  });

  return { success: true, teamRecord: team };
}

/**
 * 8. Get Teacher Attendance with Filters and Pagination
 */
export function getTeacherAttendance(params: AttendanceFilterParams = {}): {
  records: TeacherAttendanceRecord[];
  total: number;
  presentCount: number;
  absentCount: number;
  notMarkedCount: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  ensureReady();

  let filtered = [...teacherAttendance];

  if (params.event_day && params.event_day !== "ALL") {
    filtered = filtered.filter((r) => r.event_day === Number(params.event_day));
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    filtered = filtered.filter((r) => r.competition_id === params.competition_id || r.competition_code === params.competition_id);
  }

  if (params.schedule_id && params.schedule_id !== "ALL") {
    filtered = filtered.filter((r) => r.schedule_id === params.schedule_id || r.schedule_code === params.schedule_id);
  }

  if (params.venue_id && params.venue_id !== "ALL") {
    filtered = filtered.filter((r) => r.venue_id === params.venue_id);
  }

  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((r) => r.status === params.status);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    filtered = filtered.filter((r) => r.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    filtered = filtered.filter(
      (r) =>
        r.teacher_name.toLowerCase().includes(q) ||
        r.teacher_code.toLowerCase().includes(q) ||
        r.duty_role.toLowerCase().includes(q) ||
        r.institution_name.toLowerCase().includes(q) ||
        r.competition_name_english.toLowerCase().includes(q)
    );
  }

  const presentCount = filtered.filter((r) => r.status === "PRESENT").length;
  const absentCount = filtered.filter((r) => r.status === "ABSENT").length;
  const notMarkedCount = filtered.filter((r) => r.status === "NOT_MARKED").length;

  const total = filtered.length;
  const page = params.page || 1;
  const limit = params.limit || 25;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIdx = (page - 1) * limit;
  const paginated = filtered.slice(startIdx, startIdx + limit);

  return {
    records: paginated,
    total,
    presentCount,
    absentCount,
    notMarkedCount,
    page,
    limit,
    totalPages,
  };
}

/**
 * 9. Mark Individual Teacher Attendance
 */
export function markTeacherAttendance(
  recordId: string,
  newStatus: AttendanceStatus,
  actor: { id: string; name: string },
  reason?: string,
  notes?: string
): { success: boolean; record?: TeacherAttendanceRecord; error?: string } {
  ensureReady();

  const record = teacherAttendance.find((r) => r.id === recordId);
  if (!record) {
    return { success: false, error: "Teacher attendance record not found." };
  }

  const oldStatus = record.status;
  record.status = newStatus;
  record.updated_at = new Date().toISOString();
  record.marked_by_name = actor.name;
  if (notes) record.notes = notes;

  if (newStatus === "PRESENT") {
    record.check_in_time = new Date().toISOString();
  } else if (newStatus === "ABSENT" || newStatus === "NOT_MARKED") {
    record.check_in_time = null;
  }

  // Audit history
  auditHistory.unshift({
    id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    attendance_type: "TEACHER",
    record_id: record.id,
    participant_id: record.teacher_id,
    participant_code: record.teacher_code,
    participant_name: `${record.teacher_name} (${record.duty_role})`,
    competition_name: record.competition_name_english,
    schedule_code: record.schedule_code,
    previous_status: oldStatus,
    new_status: newStatus,
    reason: reason || (newStatus === "PRESENT" ? "Faculty duty check-in verified" : "Faculty absence noted"),
    corrected_by_name: actor.name,
    created_at: new Date().toISOString(),
  });

  // Activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "UPDATE",
    module: "Attendance",
    record_id: record.id,
    description: `Updated faculty duty attendance for ${record.teacher_name} to ${newStatus}.`,
    created_at: new Date().toISOString(),
  });

  return { success: true, record };
}

/**
 * 10. Bulk Mark Teacher Attendance
 */
export function bulkMarkTeacherAttendance(
  recordIds: string[],
  newStatus: AttendanceStatus,
  actor: { id: string; name: string }
): { success: boolean; count: number; error?: string } {
  ensureReady();

  let count = 0;
  for (const id of recordIds) {
    const res = markTeacherAttendance(
      id,
      newStatus,
      actor,
      `Bulk faculty duty marking applied (${newStatus})`
    );
    if (res.success) count++;
  }

  return { success: true, count };
}

/**
 * 11. Get Attendance Audit History
 */
export function getAttendanceHistory(params?: {
  type?: "ALL" | "STUDENT" | "TEAM_MEMBER" | "TEACHER";
  search?: string;
  limit?: number;
}): AttendanceAuditRecord[] {
  ensureReady();

  let filtered = [...auditHistory];

  if (params?.type && params.type !== "ALL") {
    filtered = filtered.filter((a) => a.attendance_type === params.type);
  }

  if (params?.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    filtered = filtered.filter(
      (a) =>
        a.participant_name.toLowerCase().includes(q) ||
        a.participant_code.toLowerCase().includes(q) ||
        a.competition_name.toLowerCase().includes(q) ||
        a.reason.toLowerCase().includes(q) ||
        a.corrected_by_name.toLowerCase().includes(q)
    );
  }

  return filtered.slice(0, params?.limit || 100);
}

/**
 * 12. Multi-Dimensional Attendance Reports (8 Dimensions)
 */
export function getAttendanceReports(
  dimension: AttendanceReportDimension,
  filters: AttendanceFilterParams = {}
): {
  dimension: AttendanceReportDimension;
  rows: AttendanceReportRow[];
  totalRegistered: number;
  totalPresent: number;
  totalAbsent: number;
  totalNotMarked: number;
  overallTurnout: number;
} {
  ensureReady();

  // Apply basic filters to working datasets
  let students = studentAttendance;
  let teams = teamAttendance;
  let teachers = teacherAttendance;

  if (filters.event_day && filters.event_day !== "ALL") {
    students = students.filter((s) => s.event_day === Number(filters.event_day));
    teams = teams.filter((t) => t.event_day === Number(filters.event_day));
    teachers = teachers.filter((tch) => tch.event_day === Number(filters.event_day));
  }

  if (filters.competition_id && filters.competition_id !== "ALL") {
    students = students.filter((s) => s.competition_id === filters.competition_id || s.competition_code === filters.competition_id);
    teams = teams.filter((t) => t.competition_id === filters.competition_id || t.competition_code === filters.competition_id);
    teachers = teachers.filter((tch) => tch.competition_id === filters.competition_id || tch.competition_code === filters.competition_id);
  }

  if (filters.venue_id && filters.venue_id !== "ALL") {
    students = students.filter((s) => s.venue_id === filters.venue_id);
    teams = teams.filter((t) => t.venue_id === filters.venue_id);
    teachers = teachers.filter((tch) => tch.venue_id === filters.venue_id);
  }

  if (filters.institution_id && filters.institution_id !== "ALL") {
    students = students.filter((s) => s.institution_id === filters.institution_id);
    teams = teams.filter((t) => t.institution_id === filters.institution_id);
    teachers = teachers.filter((tch) => tch.institution_id === filters.institution_id);
  }

  const rows: AttendanceReportRow[] = [];

  switch (dimension) {
    case "STUDENT": {
      // Individual student breakdown
      for (const s of students) {
        rows.push({
          key: s.id,
          code: s.student_code,
          name: s.student_name,
          secondary_info: `${s.institution_name} • ${s.class_name}`,
          event_day: `Day ${s.event_day}`,
          total_registered: 1,
          present_count: s.status === "PRESENT" ? 1 : 0,
          absent_count: s.status === "ABSENT" ? 1 : 0,
          not_marked_count: s.status === "NOT_MARKED" ? 1 : 0,
          turnout_rate: s.status === "PRESENT" ? 100 : 0,
        });
      }
      break;
    }

    case "TEAM": {
      // Group troupe breakdown
      for (const t of teams) {
        const rate = t.total_members > 0 ? Math.round((t.present_members / t.total_members) * 100) : 0;
        rows.push({
          key: t.id,
          code: t.team_code,
          name: t.team_name,
          secondary_info: `${t.institution_name} • ${t.competition_name_english}`,
          event_day: `Day ${t.event_day}`,
          total_registered: t.total_members,
          present_count: t.present_members,
          absent_count: t.absent_members,
          not_marked_count: t.total_members - (t.present_members + t.absent_members),
          turnout_rate: rate,
        });
      }
      break;
    }

    case "TEACHER": {
      // Teacher duty breakdown
      for (const tch of teachers) {
        rows.push({
          key: tch.id,
          code: tch.teacher_code,
          name: tch.teacher_name,
          secondary_info: `${tch.institution_name} • ${tch.duty_role}`,
          event_day: `Day ${tch.event_day}`,
          total_registered: 1,
          present_count: tch.status === "PRESENT" ? 1 : 0,
          absent_count: tch.status === "ABSENT" ? 1 : 0,
          not_marked_count: tch.status === "NOT_MARKED" ? 1 : 0,
          turnout_rate: tch.status === "PRESENT" ? 100 : 0,
        });
      }
      break;
    }

    case "COMPETITION": {
      // Competition-wise aggregated
      const map = new Map<string, { code: string; name: string; day: number; total: number; pres: number; abs: number; notMarked: number }>();
      
      // Individual
      for (const s of students) {
        const k = s.competition_code;
        const cur = map.get(k) || { code: s.competition_code, name: s.competition_name_english, day: s.event_day, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += 1;
        if (s.status === "PRESENT") cur.pres += 1;
        else if (s.status === "ABSENT") cur.abs += 1;
        else cur.notMarked += 1;
        map.set(k, cur);
      }
      // Teams
      for (const t of teams) {
        const k = t.competition_code;
        const cur = map.get(k) || { code: t.competition_code, name: t.competition_name_english, day: t.event_day, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += t.total_members;
        cur.pres += t.present_members;
        cur.abs += t.absent_members;
        cur.notMarked += (t.total_members - (t.present_members + t.absent_members));
        map.set(k, cur);
      }

      for (const [k, v] of map.entries()) {
        const rate = v.total > 0 ? Math.round((v.pres / v.total) * 100) : 0;
        rows.push({
          key: k,
          code: v.code,
          name: v.name,
          event_day: `Day ${v.day}`,
          total_registered: v.total,
          present_count: v.pres,
          absent_count: v.abs,
          not_marked_count: v.notMarked,
          turnout_rate: rate,
        });
      }
      break;
    }

    case "INSTITUTION": {
      // Institution-wise aggregated
      const map = new Map<string, { name: string; total: number; pres: number; abs: number; notMarked: number }>();

      for (const s of students) {
        const cur = map.get(s.institution_name) || { name: s.institution_name, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += 1;
        if (s.status === "PRESENT") cur.pres += 1;
        else if (s.status === "ABSENT") cur.abs += 1;
        else cur.notMarked += 1;
        map.set(s.institution_name, cur);
      }

      for (const t of teams) {
        const cur = map.get(t.institution_name) || { name: t.institution_name, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += t.total_members;
        cur.pres += t.present_members;
        cur.abs += t.absent_members;
        cur.notMarked += (t.total_members - (t.present_members + t.absent_members));
        map.set(t.institution_name, cur);
      }

      for (const [name, v] of map.entries()) {
        const rate = v.total > 0 ? Math.round((v.pres / v.total) * 100) : 0;
        rows.push({
          key: name,
          name,
          total_registered: v.total,
          present_count: v.pres,
          absent_count: v.abs,
          not_marked_count: v.notMarked,
          turnout_rate: rate,
        });
      }
      break;
    }

    case "DAY": {
      // Day 1, Day 2, Day 3
      for (const d of [1, 2, 3]) {
        const dayStus = students.filter((s) => s.event_day === d);
        const dayTeams = teams.filter((t) => t.event_day === d);
        const dayTchs = teachers.filter((tch) => tch.event_day === d);

        const totalStus = dayStus.length;
        const presStus = dayStus.filter((s) => s.status === "PRESENT").length;
        const absStus = dayStus.filter((s) => s.status === "ABSENT").length;
        const notStus = dayStus.filter((s) => s.status === "NOT_MARKED").length;

        const totalTeamMembers = dayTeams.reduce((acc, t) => acc + t.total_members, 0);
        const presTeamMembers = dayTeams.reduce((acc, t) => acc + t.present_members, 0);
        const absTeamMembers = dayTeams.reduce((acc, t) => acc + t.absent_members, 0);
        const notTeamMembers = totalTeamMembers - (presTeamMembers + absTeamMembers);

        const totalTchs = dayTchs.length;
        const presTchs = dayTchs.filter((tch) => tch.status === "PRESENT").length;
        const absTchs = dayTchs.filter((tch) => tch.status === "ABSENT").length;
        const notTchs = dayTchs.filter((tch) => tch.status === "NOT_MARKED").length;

        const totalAll = totalStus + totalTeamMembers + totalTchs;
        const presAll = presStus + presTeamMembers + presTchs;
        const absAll = absStus + absTeamMembers + absTchs;
        const notAll = notStus + notTeamMembers + notTchs;
        const rate = totalAll > 0 ? Math.round((presAll / totalAll) * 100) : 0;

        rows.push({
          key: `Day-${d}`,
          name: `Event Day ${d} (Utsav Day ${d})`,
          secondary_info: `${totalStus} Students • ${dayTeams.length} Teams (${totalTeamMembers} Participants) • ${totalTchs} Teachers`,
          event_day: `Day ${d}`,
          total_registered: totalAll,
          present_count: presAll,
          absent_count: absAll,
          not_marked_count: notAll,
          turnout_rate: rate,
        });
      }
      break;
    }

    case "VENUE": {
      // Venue-wise breakdown
      const map = new Map<string, { name: string; total: number; pres: number; abs: number; notMarked: number }>();

      for (const s of students) {
        const cur = map.get(s.venue_name) || { name: s.venue_name, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += 1;
        if (s.status === "PRESENT") cur.pres += 1;
        else if (s.status === "ABSENT") cur.abs += 1;
        else cur.notMarked += 1;
        map.set(s.venue_name, cur);
      }

      for (const t of teams) {
        const cur = map.get(t.venue_name) || { name: t.venue_name, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += t.total_members;
        cur.pres += t.present_members;
        cur.abs += t.absent_members;
        cur.notMarked += (t.total_members - (t.present_members + t.absent_members));
        map.set(t.venue_name, cur);
      }

      for (const [name, v] of map.entries()) {
        const rate = v.total > 0 ? Math.round((v.pres / v.total) * 100) : 0;
        rows.push({
          key: name,
          name,
          total_registered: v.total,
          present_count: v.pres,
          absent_count: v.abs,
          not_marked_count: v.notMarked,
          turnout_rate: rate,
        });
      }
      break;
    }

    case "CATEGORY": {
      // Category-wise (Shishu, Bala, Kishore, Taruna)
      const map = new Map<string, { name: string; total: number; pres: number; abs: number; notMarked: number }>();

      for (const s of students) {
        const cat = s.category_name || "General";
        const cur = map.get(cat) || { name: cat, total: 0, pres: 0, abs: 0, notMarked: 0 };
        cur.total += 1;
        if (s.status === "PRESENT") cur.pres += 1;
        else if (s.status === "ABSENT") cur.abs += 1;
        else cur.notMarked += 1;
        map.set(cat, cur);
      }

      for (const t of teams) {
        for (const m of t.members) {
          const cat = m.category_name || "General";
          const cur = map.get(cat) || { name: cat, total: 0, pres: 0, abs: 0, notMarked: 0 };
          cur.total += 1;
          if (m.status === "PRESENT") cur.pres += 1;
          else if (m.status === "ABSENT") cur.abs += 1;
          else cur.notMarked += 1;
          map.set(cat, cur);
        }
      }

      for (const [cat, v] of map.entries()) {
        const rate = v.total > 0 ? Math.round((v.pres / v.total) * 100) : 0;
        rows.push({
          key: cat,
          name: cat,
          total_registered: v.total,
          present_count: v.pres,
          absent_count: v.abs,
          not_marked_count: v.notMarked,
          turnout_rate: rate,
        });
      }
      break;
    }
  }

  // Calculate totals
  const totalRegistered = rows.reduce((acc, r) => acc + r.total_registered, 0);
  const totalPresent = rows.reduce((acc, r) => acc + r.present_count, 0);
  const totalAbsent = rows.reduce((acc, r) => acc + r.absent_count, 0);
  const totalNotMarked = rows.reduce((acc, r) => acc + r.not_marked_count, 0);
  const overallTurnout = totalRegistered > 0 ? Math.round((totalPresent / totalRegistered) * 100) : 0;

  return {
    dimension,
    rows,
    totalRegistered,
    totalPresent,
    totalAbsent,
    totalNotMarked,
    overallTurnout,
  };
}

export function resetAttendanceStore() {
  studentAttendance = [];
  teamAttendance = [];
  teacherAttendance = [];
  auditHistory = [];
  isInitialized = false;
}
