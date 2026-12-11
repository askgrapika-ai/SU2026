/**
 * In-Memory Analytics & Reporting Engine for Bharatiya Samskruti Utsav 2026
 * Module: Phase 11 — Reports & Analytics Management
 */

import {
  AnalyticsOverviewStats,
  InstitutionReportItem,
  StudentReportItem,
  RegistrationReportItem,
  CompetitionReportItem,
  DayWiseReportItem,
  CategoryWiseReportItem,
  TeacherReportItem,
  TeamReportItem,
  VenueScheduleReportItem,
  CutoffAnalyticsReportItem,
  ReportFilterParams,
  ExportDatasetType,
} from "@/types/reports";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";
import { INITIAL_STUDENTS, INITIAL_CATEGORIES } from "@/lib/students/store";
import { INITIAL_REGISTRATIONS, INITIAL_TEAMS } from "@/lib/registrations/store";
import { INITIAL_TEACHERS } from "@/lib/teachers/store";
import { INITIAL_COMPETITIONS_CATALOG, getCompetitions, getVenues } from "@/lib/competitions/store";
import { getSchedules, EVENT_DAYS_LIST } from "@/lib/schedules/store";
import { getRegistrationCutoffs, getCutoffHistory } from "@/lib/cutoffs/store";
import { getStudentAttendance, getTeamAttendance, getTeacherAttendance } from "@/lib/attendance/store";

/**
 * 1. Main Analytics Dashboard Overview Stats
 */
export function getAnalyticsOverviewStats(): AnalyticsOverviewStats {
  const totalInstitutions = INITIAL_INSTITUTIONS.length;
  const totalSchools = INITIAL_INSTITUTIONS.filter((i) => i.institution_type === "SCHOOL").length;
  const totalColleges = INITIAL_INSTITUTIONS.filter((i) => i.institution_type === "COLLEGE").length;

  const totalStudents = INITIAL_STUDENTS.length;
  const totalTeachers = INITIAL_TEACHERS.length;
  const totalCompetitions = getCompetitions({ limit: 500 }).total || INITIAL_COMPETITIONS_CATALOG.length;

  const confirmedRegs = INITIAL_REGISTRATIONS.filter((r) => r.registration_status === "CONFIRMED");
  const totalRegistrations = confirmedRegs.length;
  const individualRegistrations = confirmedRegs.filter((r) => r.participation_type === "INDIVIDUAL").length;
  const groupRegistrations = confirmedRegs.filter((r) => r.participation_type === "GROUP").length;
  const preRegistrations = confirmedRegs.filter((r) => r.registration_type === "PRE_REGISTRATION").length;
  const spotRegistrations = confirmedRegs.filter((r) => r.registration_type === "SPOT_REGISTRATION").length;

  // Attendance metrics
  const stuAtt = getStudentAttendance({ limit: 5000 });
  const studentsPresent = stuAtt.presentCount;
  const studentsAbsent = stuAtt.absentCount;
  const studentsNotMarked = stuAtt.notMarkedCount;
  const totalMarkedAttendance = studentsPresent + studentsAbsent;

  // Attendance Percentage = (Present / (Present + Absent)) * 100 strictly excluding NOT_MARKED from denominator
  const attendancePercentage =
    totalMarkedAttendance > 0
      ? Math.round((studentsPresent / totalMarkedAttendance) * 100)
      : 0;

  // Unique registered students calculation across both individual and group entries
  const registeredStudentIds = new Set<string>();
  for (const reg of confirmedRegs) {
    if (reg.participation_type === "INDIVIDUAL" && reg.students) {
      for (const s of reg.students) {
        registeredStudentIds.add(s.student_id);
      }
    } else if (reg.participation_type === "GROUP" && reg.team && reg.team.members) {
      for (const m of reg.team.members) {
        registeredStudentIds.add(m.student_id);
      }
    }
  }

  // Total team members
  const totalTeamMembers = confirmedRegs.reduce((acc, r) => {
    if (r.team && r.team.members) {
      return acc + r.team.members.length;
    }
    return acc;
  }, 0);

  // Schedules & Venues
  const schedulesResult = getSchedules({ limit: 100 });
  const totalScheduledSessions = schedulesResult.total || 0;
  const venuesResult = getVenues({ limit: 100 });
  const activeVenuesCount = venuesResult.venues.length;

  const schoolsRatio = totalInstitutions > 0 ? Math.round((totalSchools / totalInstitutions) * 100) : 0;
  const collegesRatio = totalInstitutions > 0 ? Math.round((totalColleges / totalInstitutions) * 100) : 0;

  return {
    total_institutions: totalInstitutions,
    total_schools: totalSchools,
    total_colleges: totalColleges,
    total_students: totalStudents,
    total_teachers: totalTeachers,
    total_competitions: totalCompetitions,
    total_registrations: totalRegistrations,
    individual_registrations: individualRegistrations,
    group_registrations: groupRegistrations,
    pre_registrations: preRegistrations,
    spot_registrations: spotRegistrations,
    students_present: studentsPresent,
    students_absent: studentsAbsent,
    students_not_marked: studentsNotMarked,
    total_marked_attendance: totalMarkedAttendance,
    attendance_percentage: attendancePercentage,
    schools_ratio: schoolsRatio,
    colleges_ratio: collegesRatio,
    active_venues_count: activeVenuesCount,
    total_scheduled_sessions: totalScheduledSessions,
    total_teams: confirmedRegs.filter((r) => r.team).length,
    total_team_members: totalTeamMembers,
    unique_registered_students: registeredStudentIds.size,
  };
}

/**
 * 2. Institution Analytics Reports
 */
export function getInstitutionAnalyticsReport(params: ReportFilterParams = {}): {
  items: InstitutionReportItem[];
  totalInstitutions: number;
  totalSchools: number;
  totalColleges: number;
  totalEnrolledStudents: number;
  totalRegistrations: number;
} {
  let list = [...INITIAL_INSTITUTIONS];

  if (params.institution_type && params.institution_type !== "ALL") {
    list = list.filter((i) => i.institution_type === params.institution_type);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (i) =>
        i.institution_name.toLowerCase().includes(q) ||
        i.institution_code.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.district.toLowerCase().includes(q)
    );
  }

  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  const items: InstitutionReportItem[] = list.map((inst) => {
    const branches = INITIAL_BRANCHES.filter((b) => b.institution_id === inst.id);
    const students = INITIAL_STUDENTS.filter((s) => s.institution_id === inst.id);
    const regs = INITIAL_REGISTRATIONS.filter((r) => r.institution_id === inst.id && r.registration_status === "CONFIRMED");

    const indRegs = regs.filter((r) => r.participation_type === "INDIVIDUAL").length;
    const grpRegs = regs.filter((r) => r.participation_type === "GROUP").length;
    const comps = new Set(regs.map((r) => r.competition_id));

    // Attendance for this institution
    const instAttendance = stuAtt.filter((a) => a.institution_id === inst.id);
    const pres = instAttendance.filter((a) => a.status === "PRESENT").length;
    const abs = instAttendance.filter((a) => a.status === "ABSENT").length;
    const notMarked = instAttendance.filter((a) => a.status === "NOT_MARKED").length;
    const markedTotal = pres + abs;
    const rate = markedTotal > 0 ? Math.round((pres / markedTotal) * 100) : 0;

    return {
      institution_id: inst.id,
      institution_code: inst.institution_code,
      institution_name: inst.institution_name,
      institution_type: inst.institution_type,
      city: inst.city,
      district: inst.district,
      branch_count: branches.length,
      enrolled_students: students.length,
      total_registrations: regs.length,
      individual_registrations: indRegs,
      group_registrations: grpRegs,
      competitions_count: comps.size,
      present_count: pres,
      absent_count: abs,
      not_marked_count: notMarked,
      attendance_rate: rate,
    };
  });

  const totalSchools = items.filter((i) => i.institution_type === "SCHOOL").length;
  const totalColleges = items.filter((i) => i.institution_type === "COLLEGE").length;
  const totalEnrolled = items.reduce((acc, i) => acc + i.enrolled_students, 0);
  const totalRegs = items.reduce((acc, i) => acc + i.total_registrations, 0);

  return {
    items,
    totalInstitutions: items.length,
    totalSchools,
    totalColleges,
    totalEnrolledStudents: totalEnrolled,
    totalRegistrations: totalRegs,
  };
}

/**
 * 3. Student Analytics Reports
 */
export function getStudentAnalyticsReport(params: ReportFilterParams = {}): {
  items: StudentReportItem[];
  totalUniqueStudents: number;
  totalWithRegistrations: number;
  totalMultiCompetitionStudents: number;
} {
  let list = [...INITIAL_STUDENTS];

  if (params.category_code && params.category_code !== "ALL") {
    list = list.filter((s) => s.category_code === params.category_code);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    list = list.filter((s) => s.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (s) =>
        s.student_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        s.institution_name.toLowerCase().includes(q) ||
        s.class_name.toLowerCase().includes(q)
    );
  }

  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  const items: StudentReportItem[] = list.map((stu) => {
    // Find all registrations where this student participates
    const studentRegs = INITIAL_REGISTRATIONS.filter((r) => {
      if (r.registration_status !== "CONFIRMED") return false;
      if (r.participation_type === "INDIVIDUAL" && r.students) {
        return r.students.some((s) => s.student_id === stu.id);
      }
      if (r.participation_type === "GROUP" && r.team && r.team.members) {
        return r.team.members.some((m) => m.student_id === stu.id);
      }
      return false;
    });

    const indComps = studentRegs.filter((r) => r.participation_type === "INDIVIDUAL").length;
    const grpComps = studentRegs.filter((r) => r.participation_type === "GROUP").length;
    const compsList = studentRegs.map((r) => r.competition_name_english);

    // Attendance status
    const attRecords = stuAtt.filter((a) => a.student_id === stu.id);
    let attStatus: "PRESENT" | "ABSENT" | "NOT_MARKED" | "MULTIPLE" = "NOT_MARKED";
    if (attRecords.length === 1) {
      attStatus = attRecords[0].status;
    } else if (attRecords.length > 1) {
      attStatus = "MULTIPLE";
    }

    return {
      student_id: stu.id,
      student_code: stu.student_code,
      student_name: stu.student_name,
      institution_id: stu.institution_id,
      institution_name: stu.institution_name,
      branch_name: stu.branch_name || null,
      class_name: stu.class_name,
      category_name: stu.category_name,
      parent_phone: stu.parent_phone,
      total_competitions: studentRegs.length,
      individual_competitions: indComps,
      group_competitions: grpComps,
      competitions_list: compsList,
      attendance_status: attStatus,
    };
  });

  const totalWithRegs = items.filter((s) => s.total_competitions > 0).length;
  const multiComps = items.filter((s) => s.total_competitions > 1).length;

  return {
    items,
    totalUniqueStudents: items.length,
    totalWithRegistrations: totalWithRegs,
    totalMultiCompetitionStudents: multiComps,
  };
}

/**
 * 4. Registration Analytics Reports
 */
export function getRegistrationAnalyticsReport(params: ReportFilterParams = {}): {
  items: RegistrationReportItem[];
  totalRecords: number;
  totalIndividualRecords: number;
  totalTeamRecords: number;
  totalPreRegistrations: number;
  totalSpotRegistrations: number;
  uniqueStudentCount: number;
  totalTeamMembersCount: number;
} {
  let list = INITIAL_REGISTRATIONS.filter((r) => r.registration_status === "CONFIRMED");

  if (params.event_day && params.event_day !== "ALL") {
    const dayComps = INITIAL_COMPETITIONS_CATALOG.filter((c) => c.event_day === Number(params.event_day)).map((c) => c.id);
    list = list.filter((r) => dayComps.includes(r.competition_id));
  }

  if (params.competition_id && params.competition_id !== "ALL") {
    list = list.filter((r) => r.competition_id === params.competition_id || r.competition_code === params.competition_id);
  }

  if (params.registration_type && params.registration_type !== "ALL") {
    list = list.filter((r) => r.registration_type === params.registration_type);
  }

  if (params.participation_type && params.participation_type !== "ALL") {
    list = list.filter((r) => r.participation_type === params.participation_type);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    list = list.filter((r) => r.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (r) =>
        r.registration_code.toLowerCase().includes(q) ||
        r.competition_name_english.toLowerCase().includes(q) ||
        r.institution_name.toLowerCase().includes(q) ||
        (r.students && r.students[0]?.student_name.toLowerCase().includes(q)) ||
        (r.team && r.team.team_name.toLowerCase().includes(q))
    );
  }

  const uniqueStudentIds = new Set<string>();
  let teamMembersTotal = 0;

  const items: RegistrationReportItem[] = list.map((reg) => {
    let pName = "—";
    let pCode = "—";
    let count = 1;

    if (reg.participation_type === "INDIVIDUAL" && reg.students && reg.students[0]) {
      pName = reg.students[0].student_name;
      pCode = reg.students[0].student_code;
      uniqueStudentIds.add(reg.students[0].student_id);
    } else if (reg.participation_type === "GROUP" && reg.team) {
      pName = reg.team.team_name;
      pCode = reg.team.team_code;
      count = reg.team.members ? reg.team.members.length : 0;
      teamMembersTotal += count;
      if (reg.team.members) {
        for (const m of reg.team.members) {
          uniqueStudentIds.add(m.student_id);
        }
      }
    }

    const matchedComp = INITIAL_COMPETITIONS_CATALOG.find((c) => c.id === reg.competition_id);

    return {
      registration_id: reg.id,
      registration_code: reg.registration_code,
      registration_type: reg.registration_type,
      participation_type: reg.participation_type,
      competition_id: reg.competition_id,
      competition_code: reg.competition_code,
      competition_name: reg.competition_name_english,
      event_day: matchedComp ? matchedComp.event_day : 1,
      institution_name: reg.institution_name,
      participant_name: pName,
      participant_code: pCode,
      member_count: count,
      status: reg.registration_status,
      created_at: reg.registered_at,
    };
  });

  const indCount = items.filter((r) => r.participation_type === "INDIVIDUAL").length;
  const teamCount = items.filter((r) => r.participation_type === "GROUP").length;
  const preCount = items.filter((r) => r.registration_type === "PRE_REGISTRATION").length;
  const spotCount = items.filter((r) => r.registration_type === "SPOT_REGISTRATION").length;

  return {
    items,
    totalRecords: items.length,
    totalIndividualRecords: indCount,
    totalTeamRecords: teamCount,
    totalPreRegistrations: preCount,
    totalSpotRegistrations: spotCount,
    uniqueStudentCount: uniqueStudentIds.size,
    totalTeamMembersCount: teamMembersTotal,
  };
}

/**
 * 5. Competition Analytics Reports
 */
export function getCompetitionAnalyticsReport(params: ReportFilterParams = {}): {
  items: CompetitionReportItem[];
  totalCompetitions: number;
  totalParticipants: number;
} {
  let list = [...getCompetitions({ limit: 500 }).competitions];

  if (params.event_day && params.event_day !== "ALL") {
    list = list.filter((c) => c.event_day === Number(params.event_day));
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (c) =>
        c.name_english.toLowerCase().includes(q) ||
        c.competition_code.toLowerCase().includes(q)
    );
  }

  const allSchedules = getSchedules({ limit: 100 }).schedules;
  const allCutoffs = getRegistrationCutoffs();
  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  const items: CompetitionReportItem[] = list.map((comp) => {
    const regs = INITIAL_REGISTRATIONS.filter(
      (r) =>
        (r.competition_id === comp.id || r.competition_code === comp.competition_code) &&
        r.registration_status === "CONFIRMED"
    );
    const indRegs = regs.filter((r) => r.participation_type === "INDIVIDUAL");
    const teamRegs = regs.filter((r) => r.participation_type === "GROUP");

    // Total participants and unique students
    const studentIds = new Set<string>();
    let totalHeadcount = indRegs.length;

    indRegs.forEach((r) => {
      if (r.students?.[0]) studentIds.add(r.students[0].student_id);
    });

    teamRegs.forEach((r) => {
      if (r.team?.members) {
        totalHeadcount += r.team.members.length;
        r.team.members.forEach((m) => studentIds.add(m.student_id));
      }
    });

    const instCount = new Set(regs.map((r) => r.institution_id)).size;
    const compSchedules = allSchedules.filter((s) => s.competition_code === comp.competition_code);
    const venues = Array.from(new Set(compSchedules.map((s) => s.venue_name)));

    // Attendance
    const attRecords = stuAtt.filter((a) => a.competition_code === comp.competition_code);
    const pres = attRecords.filter((a) => a.status === "PRESENT").length;
    const abs = attRecords.filter((a) => a.status === "ABSENT").length;
    const marked = pres + abs;
    const attRate = marked > 0 ? Math.round((pres / marked) * 100) : 0;

    // Cutoff status
    const cutoffObj = allCutoffs.find((c) => c.competition_code === comp.competition_code);
    const cStatus = cutoffObj ? cutoffObj.status : "OPEN";

    return {
      competition_id: comp.id,
      competition_code: comp.competition_code,
      name_english: comp.name_english,
      name_telugu: comp.name_telugu,
      event_day: comp.event_day,
      participation_format: comp.participation_format,
      eligible_categories: comp.eligible_categories,
      total_registrations: regs.length,
      individual_registrations: indRegs.length,
      team_registrations: teamRegs.length,
      total_participants: totalHeadcount,
      unique_students: studentIds.size,
      institutions_count: instCount,
      schedules_count: compSchedules.length,
      venues_list: venues,
      present_count: pres,
      absent_count: abs,
      attendance_rate: attRate,
      cutoff_status: cStatus,
    };
  });

  const totalHeadcount = items.reduce((acc, c) => acc + c.total_participants, 0);

  return {
    items,
    totalCompetitions: items.length,
    totalParticipants: totalHeadcount,
  };
}

/**
 * 6. Day-Wise Analytics Reports
 */
export function getDayWiseAnalyticsReport(): DayWiseReportItem[] {
  const days: Array<{ day: 1 | 2 | 3; date: string; dow: string; theme: string }> = [
    { day: 1, date: "17 December 2026", dow: "Thursday", theme: "Classical Recitations, Vocal Arts & Choral Singing" },
    { day: 2, date: "18 December 2026", dow: "Friday", theme: "Classical Kuchipudi Dance, Theatrical Drama & Heritage Quizzes" },
    { day: 3, date: "19 December 2026", dow: "Saturday", theme: "Vedic Chanting, Story Telling & Cultural Finale (Award Ceremony: 21 Dec 2026)" },
  ];

  const allSchedules = getSchedules({ limit: 500 }).schedules;
  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  const allComps = getCompetitions({ limit: 500 }).competitions;
  return days.map((d) => {
    const comps = allComps.filter((c) => c.event_day === d.day);
    const compIds = comps.map((c) => c.id);
    const compCodes = comps.map((c) => c.competition_code);

    const regs = INITIAL_REGISTRATIONS.filter(
      (r) =>
        (compIds.includes(r.competition_id) ||
          compCodes.includes(r.competition_code) ||
          r.event_day === d.day) &&
        r.registration_status === "CONFIRMED"
    );
    const indRegs = regs.filter((r) => r.participation_type === "INDIVIDUAL").length;
    const teamRegs = regs.filter((r) => r.participation_type === "GROUP").length;

    const studentIds = new Set<string>();
    regs.forEach((r) => {
      if (r.students?.[0]) studentIds.add(r.students[0].student_id);
      if (r.team?.members) {
        r.team.members.forEach((m) => studentIds.add(m.student_id));
      }
    });

    const insts = new Set(regs.map((r) => r.institution_id)).size;
    const daySchedules = allSchedules.filter((s) => s.event_day === d.day);
    const venues = Array.from(new Set(daySchedules.map((s) => s.venue_name)));

    // Teachers on this day
    const dayTeachers = INITIAL_TEACHERS.length / 3;

    // Attendance
    const dayAtt = stuAtt.filter((a) => a.event_day === d.day);
    const pres = dayAtt.filter((a) => a.status === "PRESENT").length;
    const abs = dayAtt.filter((a) => a.status === "ABSENT").length;
    const marked = pres + abs;
    const rate = marked > 0 ? Math.round((pres / marked) * 100) : 0;

    return {
      event_day: d.day,
      date_label: d.date,
      day_of_week: d.dow,
      theme: d.theme,
      total_competitions: comps.length,
      total_registrations: regs.length,
      individual_registrations: indRegs,
      team_registrations: teamRegs,
      participating_students: studentIds.size,
      participating_institutions: insts,
      assigned_teachers: Math.round(dayTeachers),
      present_count: pres,
      absent_count: abs,
      attendance_rate: rate,
      venues_active: venues,
    };
  });
}

/**
 * 7. Category-Wise Analytics Reports
 */
export function getCategoryWiseAnalyticsReport(): CategoryWiseReportItem[] {
  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  return INITIAL_CATEGORIES.map((cat) => {
    const targetName = cat.category_name.toLowerCase();
    const students = INITIAL_STUDENTS.filter(
      (s) =>
        s.category_code === cat.category_code ||
        s.category_name.toLowerCase() === targetName
    );
    
    // Registrations for this category
    const regs = INITIAL_REGISTRATIONS.filter((r) => {
      if (r.registration_status !== "CONFIRMED") return false;
      if (r.category_code === cat.category_code || r.category_name.toLowerCase() === targetName) return true;
      if (r.students?.[0]?.category_code === cat.category_code || r.students?.[0]?.category_name?.toLowerCase() === targetName) return true;
      if (r.team?.members?.some((m) => m.category_name.toLowerCase() === targetName)) return true;
      return false;
    });

    const indRegs = regs.filter((r) => r.participation_type === "INDIVIDUAL").length;
    const teamRegs = regs.filter((r) => r.participation_type === "GROUP").length;
    const comps = new Set(regs.map((r) => r.competition_id)).size;
    const insts = new Set(regs.map((r) => r.institution_id)).size;

    // Attendance
    const catAtt = stuAtt.filter((a) => a.category_name === cat.category_name);
    const pres = catAtt.filter((a) => a.status === "PRESENT").length;
    const abs = catAtt.filter((a) => a.status === "ABSENT").length;
    const marked = pres + abs;
    const rate = marked > 0 ? Math.round((pres / marked) * 100) : 0;

    return {
      category_code: cat.category_code,
      category_name: cat.category_name,
      eligible_classes: cat.eligible_classes_desc,
      total_students: students.length,
      total_registrations: regs.length,
      individual_registrations: indRegs,
      team_registrations: teamRegs,
      competitions_count: comps,
      institutions_count: insts,
      present_count: pres,
      absent_count: abs,
      attendance_rate: rate,
    };
  });
}

/**
 * 8. Teacher Analytics Reports
 */
export function getTeacherAnalyticsReport(params: ReportFilterParams = {}): {
  items: TeacherReportItem[];
  totalTeachers: number;
} {
  let list = [...INITIAL_TEACHERS];

  if (params.institution_id && params.institution_id !== "ALL") {
    list = list.filter((t) => t.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (t) =>
        t.teacher_name.toLowerCase().includes(q) ||
        t.teacher_code.toLowerCase().includes(q) ||
        t.institution_name.toLowerCase().includes(q) ||
        t.designation.toLowerCase().includes(q)
    );
  }

  const tchAtt = getTeacherAttendance({ limit: 5000 }).records;

  const items: TeacherReportItem[] = list.map((tch) => {
    const att = tchAtt.find((a) => a.teacher_id === tch.id);
    const dutyRoles = att ? [att.duty_role] : ["General Stage Assistant"];

    return {
      teacher_id: tch.id,
      teacher_code: tch.teacher_code,
      teacher_name: tch.teacher_name,
      institution_name: tch.institution_name,
      branch_name: tch.branch_name || null,
      designation: tch.designation,
      contact_number: tch.contact_number,
      competition_assignments_count: 1,
      venue_assignments_count: 1,
      duty_roles: dutyRoles,
      attendance_status: att ? att.status : "NOT_MARKED",
    };
  });

  return {
    items,
    totalTeachers: items.length,
  };
}

/**
 * 9. Team / Troupe Analytics Reports
 */
export function getTeamAnalyticsReport(params: ReportFilterParams = {}): {
  items: TeamReportItem[];
  totalTeams: number;
  totalMembers: number;
  fullyPresentTeams: number;
  partiallyPresentTeams: number;
  absentTeams: number;
} {
  const teamAtt = getTeamAttendance({ limit: 5000 }).records;
  let list = [...teamAtt];

  if (params.competition_id && params.competition_id !== "ALL") {
    list = list.filter((t) => t.competition_id === params.competition_id || t.competition_code === params.competition_id);
  }

  if (params.institution_id && params.institution_id !== "ALL") {
    list = list.filter((t) => t.institution_id === params.institution_id);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.toLowerCase().trim();
    list = list.filter(
      (t) =>
        t.team_name.toLowerCase().includes(q) ||
        t.team_code.toLowerCase().includes(q) ||
        t.institution_name.toLowerCase().includes(q) ||
        t.competition_name_english.toLowerCase().includes(q)
    );
  }

  let totalMembersCount = 0;

  const items: TeamReportItem[] = list.map((team) => {
    totalMembersCount += team.total_members;
    const leader = team.members.find((m) => m.member_role === "LEADER") || team.members[0];

    return {
      team_id: team.team_id,
      team_code: team.team_code,
      team_name: team.team_name,
      registration_code: team.registration_code,
      competition_code: team.competition_code,
      competition_name: team.competition_name_english,
      institution_name: team.institution_name,
      branch_name: team.branch_name || null,
      team_leader_name: leader ? leader.student_name : "Troupe Captain",
      team_leader_code: leader ? leader.student_code : "—",
      member_count: team.total_members,
      present_members: team.present_members,
      absent_members: team.absent_members,
      summary_status: team.summary_status,
      schedule_code: team.schedule_code,
      venue_name: team.venue_name,
    };
  });

  const fullPres = items.filter((t) => t.summary_status === "PRESENT").length;
  const partial = items.filter((t) => t.summary_status === "PARTIALLY_PRESENT").length;
  const fullAbs = items.filter((t) => t.summary_status === "ABSENT").length;

  return {
    items,
    totalTeams: items.length,
    totalMembers: totalMembersCount,
    fullyPresentTeams: fullPres,
    partiallyPresentTeams: partial,
    absentTeams: fullAbs,
  };
}

/**
 * 10. Venue & Schedule Analytics Reports
 */
export function getVenueScheduleAnalyticsReport(): {
  items: VenueScheduleReportItem[];
  totalActiveVenues: number;
  totalScheduledSlots: number;
} {
  const currentVenues = getVenues({ limit: 100 }).venues;
  const allSchedules = getSchedules({ limit: 100 }).schedules;
  const stuAtt = getStudentAttendance({ limit: 5000 }).records;

  const items: VenueScheduleReportItem[] = currentVenues.map((venue) => {
    const venueSlots = allSchedules.filter((s) => s.venue_id === venue.id || s.venue_name === venue.venue_name);
    const comps = new Set(venueSlots.map((s) => s.competition_code)).size;
    
    const d1 = venueSlots.filter((s) => s.event_day === 1).length;
    const d2 = venueSlots.filter((s) => s.event_day === 2).length;
    const d3 = venueSlots.filter((s) => s.event_day === 3).length;

    // Attendance
    const venueAtt = stuAtt.filter((a) => a.venue_id === venue.id || a.venue_name === venue.venue_name);
    const pres = venueAtt.filter((a) => a.status === "PRESENT").length;
    const abs = venueAtt.filter((a) => a.status === "ABSENT").length;
    const marked = pres + abs;
    const rate = marked > 0 ? Math.round((pres / marked) * 100) : 0;

    return {
      venue_id: venue.id,
      venue_code: venue.venue_code || "VEN-001",
      venue_name: venue.venue_name,
      venue_type: venue.venue_type || "Main Auditorium",
      venue_location: venue.venue_location || "Festival Campus",
      total_sessions: venueSlots.length,
      total_competitions: comps,
      total_allocated_participants: venueAtt.length,
      day1_sessions: d1,
      day2_sessions: d2,
      day3_sessions: d3,
      present_count: pres,
      absent_count: abs,
      attendance_rate: rate,
    };
  });

  return {
    items,
    totalActiveVenues: items.length,
    totalScheduledSlots: allSchedules.length,
  };
}

/**
 * 11. Registration Cutoff Analytics Reports
 */
export function getCutoffAnalyticsReport(): {
  items: CutoffAnalyticsReportItem[];
  openCount: number;
  closingSoonCount: number;
  fiveMinCount: number;
  closedCount: number;
  extendedCount: number;
  reopenedCount: number;
  manuallyClosedCount: number;
} {
  const cutoffs = getRegistrationCutoffs();
  const history = getCutoffHistory();

  const items: CutoffAnalyticsReportItem[] = cutoffs.map((c) => {
    const compEvents = history.filter((h) => h.competition_id === c.competition_id);

    return {
      competition_id: c.competition_id,
      competition_code: c.competition_code,
      competition_name: c.competition_name_english,
      event_day: (c.event_day || 1) as number,
      start_time: c.scheduled_start_time || "09:00",
      cutoff_time: c.effective_cutoff_time || "08:50",
      current_status: c.status,
      override_type: c.override_type,
      override_reason: c.override_reason,
      last_updated: c.updated_at,
      history_events_count: compEvents.length,
    };
  });

  const openCount = items.filter((c) => c.current_status === "OPEN").length;
  const closingSoonCount = items.filter((c) => c.current_status === "CLOSING_SOON").length;
  const fiveMinCount = items.filter((c) => c.current_status === "FIVE_MINUTES_LEFT").length;
  const closedCount = items.filter((c) => c.current_status === "CLOSED").length;
  const extendedCount = items.filter((c) => c.override_type === "EXTENDED").length;
  const reopenedCount = items.filter((c) => c.override_type === "REOPENED").length;
  const manuallyClosedCount = items.filter((c) => c.override_type === "MANUALLY_CLOSED").length;

  return {
    items,
    openCount,
    closingSoonCount,
    fiveMinCount,
    closedCount,
    extendedCount,
    reopenedCount,
    manuallyClosedCount,
  };
}

/**
 * 12. Central Export Dataset Generator
 */
export function generateExportData(
  datasetType: ExportDatasetType,
  canViewPhone: boolean = true
): {
  filename: string;
  sheetName: string;
  title: string;
  headers: string[];
  rows: (string | number)[][];
} {
  const dateStr = new Date().toISOString().slice(0, 10);

  switch (datasetType) {
    case "ALL_STUDENTS": {
      const report = getStudentAnalyticsReport().items;
      return {
        filename: `BSU2026_All_Students_${dateStr}`,
        sheetName: "Students Master",
        title: "Bharatiya Samskruti Utsav 2026 — Master Student Directory",
        headers: ["Student Code", "Student Name", "Institution", "Branch", "Class", "Category", "Parent Phone", "Enrolled Competitions", "Attendance Status"],
        rows: report.map((s) => [
          s.student_code,
          s.student_name,
          s.institution_name,
          s.branch_name || "Main",
          s.class_name,
          s.category_name,
          canViewPhone ? s.parent_phone : "PROTECTED",
          s.total_competitions,
          s.attendance_status,
        ]),
      };
    }

    case "ALL_INSTITUTIONS": {
      const report = getInstitutionAnalyticsReport().items;
      return {
        filename: `BSU2026_All_Institutions_${dateStr}`,
        sheetName: "Institutions",
        title: "Bharatiya Samskruti Utsav 2026 — Registered Institutions Summary",
        headers: ["Institution Code", "Institution Name", "Type", "City", "District", "Branches", "Enrolled Students", "Total Registrations", "Attendance Turnout"],
        rows: report.map((i) => [
          i.institution_code,
          i.institution_name,
          i.institution_type,
          i.city,
          i.district,
          i.branch_count,
          i.enrolled_students,
          i.total_registrations,
          `${i.attendance_rate}%`,
        ]),
      };
    }

    case "ALL_REGISTRATIONS": {
      const report = getRegistrationAnalyticsReport().items;
      return {
        filename: `BSU2026_All_Registrations_${dateStr}`,
        sheetName: "Registrations",
        title: "Bharatiya Samskruti Utsav 2026 — Complete Registration Master Log",
        headers: ["Registration Code", "Type", "Format", "Competition Code", "Competition Name", "Event Day", "Institution", "Participant Name", "Participant Code", "Members Count", "Status"],
        rows: report.map((r) => [
          r.registration_code,
          r.registration_type,
          r.participation_type,
          r.competition_code,
          r.competition_name,
          `Day ${r.event_day}`,
          r.institution_name,
          r.participant_name,
          r.participant_code,
          r.member_count,
          r.status,
        ]),
      };
    }

    case "COMPETITION_REGISTRATIONS": {
      const report = getCompetitionAnalyticsReport().items;
      return {
        filename: `BSU2026_Competition_Analytics_${dateStr}`,
        sheetName: "Competitions",
        title: "Bharatiya Samskruti Utsav 2026 — Competition-Wise Analytics & Participation",
        headers: ["Comp Code", "Competition Name", "Event Day", "Format", "Registrations", "Ind. Regs", "Team Regs", "Total Participants", "Unique Students", "Institutions", "Attendance Rate", "Cutoff Status"],
        rows: report.map((c) => [
          c.competition_code,
          c.name_english,
          `Day ${c.event_day}`,
          c.participation_format,
          c.total_registrations,
          c.individual_registrations,
          c.team_registrations,
          c.total_participants,
          c.unique_students,
          c.institutions_count,
          `${c.attendance_rate}%`,
          c.cutoff_status,
        ]),
      };
    }

    case "DAY_WISE_REGISTRATIONS": {
      const report = getDayWiseAnalyticsReport();
      return {
        filename: `BSU2026_Day_Wise_Analytics_${dateStr}`,
        sheetName: "Day-Wise",
        title: "Bharatiya Samskruti Utsav 2026 — Day-Wise Festival Overview (Dec 17 - 19, 2026)",
        headers: ["Event Day", "Date", "Day", "Competitions", "Total Registrations", "Participating Students", "Institutions", "Teachers Assigned", "Attendance Rate"],
        rows: report.map((d) => [
          `Day ${d.event_day}`,
          d.date_label,
          d.day_of_week,
          d.total_competitions,
          d.total_registrations,
          d.participating_students,
          d.participating_institutions,
          d.assigned_teachers,
          `${d.attendance_rate}%`,
        ]),
      };
    }

    case "CATEGORY_REGISTRATIONS": {
      const report = getCategoryWiseAnalyticsReport();
      return {
        filename: `BSU2026_Category_Analytics_${dateStr}`,
        sheetName: "Categories",
        title: "Bharatiya Samskruti Utsav 2026 — Category-Wise Age Group Participation",
        headers: ["Category Code", "Category Name", "Eligible Classes", "Total Students", "Total Registrations", "Individual Regs", "Team Regs", "Competitions", "Attendance Rate"],
        rows: report.map((cat) => [
          cat.category_code,
          cat.category_name,
          cat.eligible_classes,
          cat.total_students,
          cat.total_registrations,
          cat.individual_registrations,
          cat.team_registrations,
          cat.competitions_count,
          `${cat.attendance_rate}%`,
        ]),
      };
    }

    case "TEAM_REGISTRATIONS": {
      const report = getTeamAnalyticsReport().items;
      return {
        filename: `BSU2026_Team_Troupes_${dateStr}`,
        sheetName: "Teams",
        title: "Bharatiya Samskruti Utsav 2026 — Group & Cultural Troupe Ledger",
        headers: ["Team Code", "Team Name", "Reg Code", "Competition", "Institution", "Team Leader", "Members Count", "Present Members", "Absent Members", "Summary Status", "Venue"],
        rows: report.map((t) => [
          t.team_code,
          t.team_name,
          t.registration_code,
          t.competition_name,
          t.institution_name,
          t.team_leader_name,
          t.member_count,
          t.present_members,
          t.absent_members,
          t.summary_status,
          t.venue_name,
        ]),
      };
    }

    case "TEACHER_ASSIGNMENTS": {
      const report = getTeacherAnalyticsReport().items;
      return {
        filename: `BSU2026_Teacher_Assignments_${dateStr}`,
        sheetName: "Teachers",
        title: "Bharatiya Samskruti Utsav 2026 — Faculty Coordinators & Duty Rosters",
        headers: ["Teacher Code", "Teacher Name", "Institution", "Designation", "Contact Number", "Duty Role", "Duty Attendance"],
        rows: report.map((tch) => [
          tch.teacher_code,
          tch.teacher_name,
          tch.institution_name,
          tch.designation,
          canViewPhone ? tch.contact_number : "PROTECTED",
          tch.duty_roles.join(", "),
          tch.attendance_status,
        ]),
      };
    }

    case "ATTENDANCE_REPORTS": {
      const report = getStudentAttendance({ limit: 5000 }).records;
      return {
        filename: `BSU2026_Official_Attendance_${dateStr}`,
        sheetName: "Attendance",
        title: "Bharatiya Samskruti Utsav 2026 — Official Roll Call Attendance Records",
        headers: ["Student Code", "Student Name", "Institution", "Category", "Class", "Competition", "Schedule", "Venue", "Status", "Check-In Time"],
        rows: report.map((a) => [
          a.student_code,
          a.student_name,
          a.institution_name,
          a.category_name,
          a.class_name,
          a.competition_name_english,
          a.schedule_code,
          a.venue_name,
          a.status,
          a.check_in_time ? new Date(a.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—",
        ]),
      };
    }

    case "VENUE_REPORTS":
    case "SCHEDULE_REPORTS": {
      const report = getVenueScheduleAnalyticsReport().items;
      return {
        filename: `BSU2026_Venue_Schedule_Analytics_${dateStr}`,
        sheetName: "Venues",
        title: "Bharatiya Samskruti Utsav 2026 — Venue Utilization & Session Schedules",
        headers: ["Venue Code", "Venue Name", "Venue Type", "Location", "Total Sessions", "Competitions", "Allocated Participants", "Day 1 Slots", "Day 2 Slots", "Day 3 Slots", "Attendance Rate"],
        rows: report.map((v) => [
          v.venue_code,
          v.venue_name,
          v.venue_type,
          v.venue_location,
          v.total_sessions,
          v.total_competitions,
          v.total_allocated_participants,
          v.day1_sessions,
          v.day2_sessions,
          v.day3_sessions,
          `${v.attendance_rate}%`,
        ]),
      };
    }

    case "CUTOFF_HISTORY": {
      const report = getCutoffAnalyticsReport().items;
      return {
        filename: `BSU2026_Cutoff_Analytics_${dateStr}`,
        sheetName: "Cutoffs",
        title: "Bharatiya Samskruti Utsav 2026 — Registration Cutoff Status & History",
        headers: ["Comp Code", "Competition Name", "Event Day", "Start Time", "Cutoff Time", "Status", "Override Type", "Override Reason", "Audit Events"],
        rows: report.map((c) => [
          c.competition_code,
          c.competition_name,
          `Day ${c.event_day}`,
          c.start_time,
          c.cutoff_time,
          c.current_status,
          c.override_type,
          c.override_reason || "None",
          c.history_events_count,
        ]),
      };
    }
  }
}
