/**
 * Registration Management In-Memory Store & Query Engine
 * Bharatiya Samskruti Utsav 2026
 *
 * Implements:
 * 1. Pre-Registration & Fast Spot Registration
 * 2. Individual & Group/Team Registration
 * 3. Atomic Sequence-driven IDs (REG-2026-XXXXX, TEAM-2026-XXXXX)
 * 4. Multi-Competition Participation (Same student in multiple different competitions)
 * 5. Strict 4-point Duplicate Registration Detection
 * 6. Multi-faceted Filtering, Sorting & Pagination
 * 7. Excel Import multi-stage validation
 */

import {
  Registration,
  RegistrationFilterParams,
  DuplicateCheckParams,
  DuplicateCheckResult,
  IndividualRegistrationInput,
  GroupRegistrationInput,
  Competition,
  RegistrationStats,
  ExcelImportRow,
  ExcelImportValidationResult,
} from "@/types/registration";
import { STUDENT_CATEGORIES, INITIAL_COMPETITIONS } from "@/lib/constants";
import { INITIAL_STUDENTS, INITIAL_CLASSES, getStudentById } from "@/lib/students/store";
import { INITIAL_INSTITUTIONS } from "@/lib/institutions/store";

// =====================================================================
// CUTOFF VALIDATOR HOOK (Phase 9 Integration without circular import)
// =====================================================================
type CutoffValidator = (compId: string, schedId?: string) => { is_allowed: boolean; reason?: string };
let cutoffValidatorFn: CutoffValidator | null = null;

export function registerCutoffValidator(fn: CutoffValidator | null) {
  cutoffValidatorFn = fn;
}
// =====================================================================
export const COMPETITIONS_CATALOG: Competition[] = INITIAL_COMPETITIONS.map((c, idx) => {
  // Determine participation format based on festival guidelines
  let format: "INDIVIDUAL" | "GROUP" | "BOTH" = "INDIVIDUAL";
  if (["COMP-03", "COMP-08", "COMP-09", "COMP-14"].includes(c.code)) {
    format = "GROUP";
  }

  const dayNumber = c.day === "Day 1" ? 1 : c.day === "Day 2" ? 2 : 3;

  return {
    id: `comp-${String(idx + 1).padStart(2, "0")}`, // Unified 2-digit comp-01, comp-02
    competition_code: c.code,
    name_telugu: c.teluguName,
    name_english: c.englishName,
    event_day: dayNumber,
    participation_format: format,
    eligible_categories: [...c.eligibleCategories] as any,
    status: "SCHEDULED",
  };
});

export function getCompetitions(): Competition[] {
  return COMPETITIONS_CATALOG;
}

export { COMPETITIONS_CATALOG as INITIAL_COMPETITIONS };

export function getCompetitionById(idOrCode: string): Competition | undefined {
  if (!idOrCode) return undefined;
  const clean = idOrCode.toLowerCase().trim();
  return COMPETITIONS_CATALOG.find(
    (c) =>
      c.id.toLowerCase() === clean ||
      c.competition_code.toLowerCase() === clean ||
      c.id.replace("comp-0", "comp-") === clean.replace("comp-0", "comp-") ||
      clean.includes(c.competition_code.toLowerCase())
  );
}

// =====================================================================
// 2. ATOMIC SEQUENCE COUNTERS & PER-COMPETITION TOKEN GENERATOR
// =====================================================================
let regSequence = 0;
let teamSequence = 0;

// Per-competition sequential token counters starting from 1 for each competition
const competitionTokenCounters: Record<string, number> = {};

import { COMPETITION_TOKEN_PREFIXES, DEFAULT_FESTIVAL_VENUE, DEFAULT_FESTIVAL_TIME } from "@/lib/constants";

export function getNextRegistrationCode(): string {
  regSequence += 1;
  return "REG-2026-" + String(regSequence).padStart(5, "0");
}

export function getNextTeamCode(): string {
  teamSequence += 1;
  return "TEAM-2026-" + String(teamSequence).padStart(5, "0");
}

export function getNextCompetitionToken(competitionCodeOrId: string): string {
  const comp = getCompetitionById(competitionCodeOrId);
  const code = comp?.competition_code || competitionCodeOrId.toUpperCase();
  const prefix = COMPETITION_TOKEN_PREFIXES[code] || code.replace("COMP-", "T");

  const currentCount = competitionTokenCounters[code] || 0;
  const nextCount = currentCount + 1;
  competitionTokenCounters[code] = nextCount;

  return `${prefix}-${String(nextCount).padStart(2, "0")}`;
}

// =====================================================================
// 3. INITIAL SEED REGISTRATIONS
// =====================================================================
/**
 * Clean registration store ready for live event participant registrations.
 */
const initialRegistrations: Registration[] = [];

// Global in-memory list
const registrations: Registration[] = [...initialRegistrations];

export { initialRegistrations as INITIAL_REGISTRATIONS };

export const INITIAL_TEAMS = initialRegistrations
  .filter((r) => r.team)
  .map((r) => ({
    id: r.team!.id,
    team_code: r.team!.team_code,
    team_name: r.team!.team_name,
    competition_id: r.competition_id,
    competition_code: r.competition_code,
    institution_id: r.institution_id,
    institution_name: r.institution_name,
    category_name: r.category_name,
    member_count: r.team!.member_count || (r.team!.members ? r.team!.members.length : 1),
    members: r.team!.members || [],
    created_at: r.registered_at,
  }));

// =====================================================================
// 4. DUPLICATE REGISTRATION DETECTION
// =====================================================================
/**
 * CRITICAL BUSINESS RULE:
 * A duplicate registration warning occurs ONLY when ALL 4 CONDITIONS MATCH:
 * 1. Student Name (case-insensitive & trimmed)
 * 2. Institution ID
 * 3. Class Name (case-insensitive & trimmed)
 * 4. Competition ID
 *
 * DO NOT flag duplicate if:
 * - Student name matches but institution differs.
 * - Institution matches but class differs.
 * - Student name, institution, and class match BUT competition differs!
 * - Two students have identical names but belong to different parents/phone or different classes.
 */
export function checkDuplicateRegistration(
  params: DuplicateCheckParams
): DuplicateCheckResult {
  const normName = params.studentName.trim().toLowerCase();
  const normClass = params.className.trim().toLowerCase();

  // Search active/confirmed registrations
  const match = registrations.find((reg) => {
    // Only check active registrations (cancelled ones do not block new registrations)
    if (reg.registration_status !== "CONFIRMED") return false;

    // Condition 4: Competition must match
    if (reg.competition_id !== params.competitionId) return false;

    // Condition 2: Institution must match
    if (reg.institution_id !== params.institutionId) return false;

    // Check each student associated with this registration
    return reg.students.some((st) => {
      // Condition 1: Student Name must match
      const stNormName = st.student_name.trim().toLowerCase();
      const nameMatches = stNormName === normName;

      // Condition 3: Class Name must match
      const stNormClass = st.class_name.trim().toLowerCase();
      const classMatches = stNormClass === normClass;

      return nameMatches && classMatches;
    });
  });

  if (match) {
    return {
      isDuplicate: true,
      matchedRegistration: match,
      matchedOn: `Student Name: "${params.studentName}", Institution: "${match.institution_name}", Class: "${params.className}", Competition: "${match.competition_name_english}"`,
      message: `A confirmed registration (${match.registration_code}) already exists for ${params.studentName} from ${match.institution_name} in ${match.competition_name_english}.`,
    };
  }

  return {
    isDuplicate: false,
    matchedRegistration: null,
  };
}

// =====================================================================
// 5. QUERY & FILTER ENGINE
// =====================================================================
export function getRegistrations(params: RegistrationFilterParams = {}): {
  data: Registration[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  let filtered = [...registrations];

  // 1. Text Search (Registration Code, Student ID, Student Name, Team Name, Institution Name, Competition Name, Parent Phone)
  if (params.query && params.query.trim() !== "") {
    const q = params.query.trim().toLowerCase();
    filtered = filtered.filter((r) => {
      const matchCode = r.registration_code.toLowerCase().includes(q);
      const matchInst = r.institution_name.toLowerCase().includes(q);
      const matchComp =
        r.competition_name_english.toLowerCase().includes(q) ||
        r.competition_name_telugu.toLowerCase().includes(q) ||
        r.competition_code.toLowerCase().includes(q);
      const matchTeam = r.team ? r.team.team_name.toLowerCase().includes(q) : false;
      const matchStudents = r.students.some(
        (st) =>
          st.student_name.toLowerCase().includes(q) ||
          st.student_code.toLowerCase().includes(q) ||
          st.parent_phone.includes(q)
      );

      return matchCode || matchInst || matchComp || matchTeam || matchStudents;
    });
  }

  // 2. Registration Type Filter (PRE_REGISTRATION / SPOT_REGISTRATION)
  if (params.registrationType && params.registrationType !== "ALL") {
    filtered = filtered.filter((r) => r.registration_type === params.registrationType);
  }

  // 3. Participation Type Filter (INDIVIDUAL / GROUP)
  if (params.participationType && params.participationType !== "ALL") {
    filtered = filtered.filter((r) => r.participation_type === params.participationType);
  }

  // 4. Competition Filter
  if (params.competitionId && params.competitionId !== "ALL") {
    filtered = filtered.filter(
      (r) => r.competition_id === params.competitionId || r.competition_code === params.competitionId
    );
  }

  // 5. Institution Filter
  if (params.institutionId && params.institutionId !== "ALL") {
    filtered = filtered.filter((r) => r.institution_id === params.institutionId);
  }

  // 6. Branch Filter
  if (params.branchId && params.branchId !== "ALL") {
    filtered = filtered.filter((r) => r.branch_id === params.branchId);
  }

  // 7. Category Filter
  if (params.categoryId && params.categoryId !== "ALL") {
    filtered = filtered.filter(
      (r) => r.category_id === params.categoryId || r.category_code === params.categoryId
    );
  }

  // 8. Event Day Filter (1, 2, 3)
  if (params.eventDay && params.eventDay !== "ALL") {
    filtered = filtered.filter((r) => r.event_day === Number(params.eventDay));
  }

  // 9. Status Filter (CONFIRMED / CANCELLED)
  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((r) => r.registration_status === params.status);
  }

  // Sorting
  const sortBy = params.sortBy || "registered_at";
  const sortOrder = params.sortOrder || "desc";

  filtered.sort((a, b) => {
    let compA: any = a.registered_at;
    let compB: any = b.registered_at;

    if (sortBy === "registration_code") {
      compA = a.registration_code;
      compB = b.registration_code;
    } else if (sortBy === "competition") {
      compA = a.competition_name_english;
      compB = b.competition_name_english;
    } else if (sortBy === "institution") {
      compA = a.institution_name;
      compB = b.institution_name;
    } else if (sortBy === "status") {
      compA = a.registration_status;
      compB = b.registration_status;
    }

    if (compA < compB) return sortOrder === "asc" ? -1 : 1;
    if (compA > compB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const page = params.page || 1;
  const pageSize = params.pageSize || 10;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const startIndex = (page - 1) * pageSize;
  const paginatedData = filtered.slice(startIndex, startIndex + pageSize);

  return {
    data: paginatedData,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function getRegistrationById(idOrCode: string): Registration | undefined {
  return registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );
}

// =====================================================================
// 6. CREATE INDIVIDUAL REGISTRATION
// =====================================================================
export function createIndividualRegistration(
  input: IndividualRegistrationInput,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  // 1. Verify Student exists
  const student = getStudentById(input.studentId);
  if (!student) {
    return { success: false, error: "Selected student record not found in the master database." };
  }

  // 2. Verify Competition exists
  const competition = getCompetitionById(input.competitionId);
  if (!competition) {
    return { success: false, error: "Selected competition not found." };
  }

  // 3. Verify Competition Category Eligibility
  const isEligible = competition.eligible_categories.includes(student.category_name);
  if (!isEligible) {
    return {
      success: false,
      error: `Student category "${student.category_name}" is not eligible for ${competition.name_english}. Eligible categories: ${competition.eligible_categories.join(", ")}.`,
    };
  }

  // 4. Duplicate Check (Critical 4-point rule)
  const dupCheck = checkDuplicateRegistration({
    studentName: student.student_name,
    institutionId: student.institution_id,
    className: student.class_name,
    competitionId: competition.id,
    studentId: student.id,
  });

  if (dupCheck.isDuplicate) {
    return {
      success: false,
      error: dupCheck.message || "Duplicate registration detected for this student and competition.",
    };
  }

  // 4b. Phase 9 Backend Cutoff Enforcement (Authoritative Server Deadline Check)
  if (cutoffValidatorFn) {
    const cutoffCheck = cutoffValidatorFn(competition.id, (input as any).scheduleId);
    if (!cutoffCheck.is_allowed) {
      return {
        success: false,
        error: cutoffCheck.reason || `Registration Closed: The registration deadline for ${competition.name_english} has passed.`,
      };
    }
  }

  // 5. Generate Atomic Registration ID & Competition Token
  const newRegistrationCode = getNextRegistrationCode();
  const tokenNumber = getNextCompetitionToken(competition.competition_code);

  const newReg: Registration = {
    id: `reg-${Date.now()}`,
    registration_code: newRegistrationCode,
    registration_type: input.registrationType,
    participation_type: "INDIVIDUAL",
    competition_id: competition.id,
    competition_code: competition.competition_code,
    competition_name_english: competition.name_english,
    competition_name_telugu: competition.name_telugu,
    institution_id: student.institution_id,
    institution_name: student.institution_name,
    institution_code: student.institution_code,
    branch_id: student.branch_id,
    branch_name: student.branch_name,
    category_id: student.category_id,
    category_code: student.category_code,
    category_name: student.category_name,
    event_day: input.eventDay || competition.event_day,
    registration_status: "CONFIRMED",
    token_number: tokenNumber,
    venue_name: DEFAULT_FESTIVAL_VENUE,
    scheduled_time: DEFAULT_FESTIVAL_TIME,
    registered_at: new Date().toISOString(),
    registered_by: "usr-admin",
    registered_by_name: actorName,
    updated_at: new Date().toISOString(),
    students: [
      {
        student_id: student.id,
        student_code: student.student_code,
        student_name: student.student_name,
        institution_id: student.institution_id,
        institution_name: student.institution_name,
        branch_id: student.branch_id,
        branch_name: student.branch_name,
        class_id: student.class_id,
        class_name: student.class_name,
        category_id: student.category_id,
        category_code: student.category_code,
        category_name: student.category_name,
        parent_phone: student.parent_phone,
        participation_role: "PARTICIPANT",
      },
    ],
  };

  registrations.unshift(newReg);
  return { success: true, data: newReg };
}

// =====================================================================
// 7. CREATE GROUP / TEAM REGISTRATION
// =====================================================================
export function createGroupRegistration(
  input: GroupRegistrationInput,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  // 1. Validate team members count
  if (!input.memberStudentIds || input.memberStudentIds.length === 0) {
    return { success: false, error: "At least one team member must be selected." };
  }

  // 2. Prevent duplicate members in the same team
  const uniqueMemberIds = Array.from(new Set(input.memberStudentIds));
  if (uniqueMemberIds.length !== input.memberStudentIds.length) {
    return { success: false, error: "The same student cannot be added twice to the same team." };
  }

  // 3. Verify Competition exists
  const competition = getCompetitionById(input.competitionId);
  if (!competition) {
    return { success: false, error: "Selected competition not found." };
  }

  // 4. Retrieve member student records
  const memberStudents = uniqueMemberIds
    .map((id) => getStudentById(id))
    .filter(Boolean) as ReturnType<typeof getStudentById>[];

  if (memberStudents.length !== uniqueMemberIds.length) {
    return { success: false, error: "One or more selected students could not be found." };
  }

  // 5. Verify all members belong to the selected institution
  const invalidInstitutionMember = memberStudents.find(
    (s) => s?.institution_id !== input.institutionId
  );
  if (invalidInstitutionMember) {
    return {
      success: false,
      error: `Member "${invalidInstitutionMember.student_name}" does not belong to the selected institution. All team members must belong to the same institution.`,
    };
  }

  // 6. Verify all members satisfy competition category eligibility
  for (const s of memberStudents) {
    if (s && !competition.eligible_categories.includes(s.category_name)) {
      return {
        success: false,
        error: `Team member "${s.student_name}" (${s.category_name}) is not eligible for ${competition.name_english}. Eligible: ${competition.eligible_categories.join(", ")}.`,
      };
    }
  }

  // 7. Check duplicates for all members in this competition
  for (const s of memberStudents) {
    if (s) {
      const dup = checkDuplicateRegistration({
        studentName: s.student_name,
        institutionId: s.institution_id,
        className: s.class_name,
        competitionId: competition.id,
        studentId: s.id,
      });
      if (dup.isDuplicate) {
        return {
          success: false,
          error: `Team member "${s.student_name}" is already registered for this competition (${dup.matchedRegistration?.registration_code}).`,
        };
      }
    }
  }

  // 7b. Phase 9 Backend Cutoff Enforcement (Authoritative Server Deadline Check)
  if (cutoffValidatorFn) {
    const cutoffCheck = cutoffValidatorFn(competition.id, (input as any).scheduleId);
    if (!cutoffCheck.is_allowed) {
      return {
        success: false,
        error: cutoffCheck.reason || `Registration Closed: The registration deadline for ${competition.name_english} has passed.`,
      };
    }
  }

  // 8. Generate atomic identifiers & Competition Token
  const newRegistrationCode = getNextRegistrationCode();
  const newTeamCode = getNextTeamCode();
  const tokenNumber = getNextCompetitionToken(competition.competition_code);

  const primaryStudent = memberStudents[0]!;
  const leaderId = input.teamLeaderStudentId || primaryStudent.id;
  const leader = memberStudents.find((s) => s?.id === leaderId) || primaryStudent;

  const regStudents = memberStudents.map((s) => ({
    student_id: s!.id,
    student_code: s!.student_code,
    student_name: s!.student_name,
    institution_id: s!.institution_id,
    institution_name: s!.institution_name,
    branch_id: s!.branch_id,
    branch_name: s!.branch_name,
    class_id: s!.class_id,
    class_name: s!.class_name,
    category_id: s!.category_id,
    category_code: s!.category_code,
    category_name: s!.category_name,
    parent_phone: s!.parent_phone,
    participation_role: (s!.id === leaderId ? "TEAM_LEADER" : "TEAM_MEMBER") as any,
  }));

  const teamMembers = memberStudents.map((s) => ({
    student_id: s!.id,
    student_code: s!.student_code,
    student_name: s!.student_name,
    class_name: s!.class_name,
    category_name: s!.category_name,
    parent_phone: s!.parent_phone,
    member_role: (s!.id === leaderId ? "LEADER" : "MEMBER") as any,
  }));

  const newRegId = `reg-${Date.now()}`;

  const newReg: Registration = {
    id: newRegId,
    registration_code: newRegistrationCode,
    registration_type: input.registrationType,
    participation_type: "GROUP",
    competition_id: competition.id,
    competition_code: competition.competition_code,
    competition_name_english: competition.name_english,
    competition_name_telugu: competition.name_telugu,
    institution_id: primaryStudent.institution_id,
    institution_name: primaryStudent.institution_name,
    institution_code: primaryStudent.institution_code,
    branch_id: input.branchId || primaryStudent.branch_id,
    branch_name: primaryStudent.branch_name,
    category_id: leader.category_id,
    category_code: leader.category_code,
    category_name: leader.category_name,
    event_day: input.eventDay || competition.event_day,
    registration_status: "CONFIRMED",
    token_number: tokenNumber,
    venue_name: DEFAULT_FESTIVAL_VENUE,
    scheduled_time: DEFAULT_FESTIVAL_TIME,
    registered_at: new Date().toISOString(),
    registered_by: "usr-admin",
    registered_by_name: actorName,
    updated_at: new Date().toISOString(),
    students: regStudents,
    team: {
      id: `team-${Date.now()}`,
      team_code: newTeamCode,
      team_name: input.teamName,
      registration_id: newRegId,
      competition_id: competition.id,
      institution_id: primaryStudent.institution_id,
      branch_id: input.branchId || primaryStudent.branch_id,
      team_leader_student_id: leaderId,
      team_leader_name: leader.student_name,
      member_count: memberStudents.length,
      members: teamMembers,
    },
  };

  registrations.unshift(newReg);
  return { success: true, data: newReg };
}

// =====================================================================
// 8. CANCEL REGISTRATION (Soft Deactivation with Audit Trail)
// =====================================================================
export function cancelRegistration(
  idOrCode: string,
  reason: string,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );

  if (!reg) {
    return { success: false, error: "Registration not found." };
  }

  if (reg.registration_status === "CANCELLED") {
    return { success: false, error: "Registration is already cancelled." };
  }

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Please provide a valid cancellation reason (minimum 5 characters)." };
  }

  reg.registration_status = "CANCELLED";
  reg.cancellation_reason = reason.trim();
  reg.cancelled_at = new Date().toISOString();
  reg.cancelled_by = "usr-admin";
  reg.cancelled_by_name = actorName;
  reg.updated_at = new Date().toISOString();

  return { success: true, data: reg };
}

// =====================================================================
// 9. UPDATE REGISTRATION
// =====================================================================
export function updateRegistration(
  idOrCode: string,
  data: Partial<Registration>
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );

  if (!reg) {
    return { success: false, error: "Registration not found." };
  }

  // Preserve permanent Registration Code and Registration ID
  if (data.team && reg.team) {
    reg.team.team_name = data.team.team_name || reg.team.team_name;
  }

  reg.updated_at = new Date().toISOString();
  return { success: true, data: reg };
}

// =====================================================================
// 10. REGISTRATION STATS & ANALYTICS
// =====================================================================
export function getRegistrationStats(): RegistrationStats {
  const totalRegistrations = registrations.length;
  const preRegistrations = registrations.filter(
    (r) => r.registration_type === "PRE_REGISTRATION"
  ).length;
  const spotRegistrations = registrations.filter(
    (r) => r.registration_type === "SPOT_REGISTRATION"
  ).length;
  const individualRegistrations = registrations.filter(
    (r) => r.participation_type === "INDIVIDUAL"
  ).length;
  const groupRegistrations = registrations.filter(
    (r) => r.participation_type === "GROUP"
  ).length;
  const confirmedRegistrations = registrations.filter(
    (r) => r.registration_status === "CONFIRMED"
  ).length;
  const cancelledRegistrations = registrations.filter(
    (r) => r.registration_status === "CANCELLED"
  ).length;

  // Breakdown by competition
  const byCompetition = COMPETITIONS_CATALOG.map((c) => {
    const count = registrations.filter(
      (r) => r.competition_id === c.id && r.registration_status === "CONFIRMED"
    ).length;
    return {
      competitionCode: c.competition_code,
      nameEnglish: c.name_english,
      nameTelugu: c.name_telugu,
      count,
      eventDay: c.event_day,
    };
  });

  // Breakdown by institution
  const instMap: Record<string, number> = {};
  registrations.forEach((r) => {
    if (r.registration_status === "CONFIRMED") {
      instMap[r.institution_name] = (instMap[r.institution_name] || 0) + 1;
    }
  });
  const byInstitution = Object.entries(instMap)
    .map(([institutionName, count]) => ({ institutionName, count }))
    .sort((a, b) => b.count - a.count);

  // Breakdown by category
  const byCategory = STUDENT_CATEGORIES.map((cat) => {
    const count = registrations.filter(
      (r) => r.category_name === cat.name && r.registration_status === "CONFIRMED"
    ).length;
    return {
      categoryName: cat.name as any,
      count,
    };
  });

  // Breakdown by day
  const byDay = [1, 2, 3].map((d) => {
    const count = registrations.filter(
      (r) => r.event_day === d && r.registration_status === "CONFIRMED"
    ).length;
    return {
      dayNumber: d,
      count,
    };
  });

  return {
    totalRegistrations,
    preRegistrations,
    spotRegistrations,
    individualRegistrations,
    groupRegistrations,
    confirmedRegistrations,
    cancelledRegistrations,
    byCompetition,
    byInstitution,
    byCategory,
    byDay,
  };
}

// =====================================================================
// 11. EXCEL IMPORT MULTI-STAGE VALIDATION ENGINE
// =====================================================================
export function validateExcelImportData(
  rawRows: Array<Record<string, any>>
): ExcelImportValidationResult {
  const allInstitutions = INITIAL_INSTITUTIONS;
  const allStudents = INITIAL_STUDENTS;
  const allCompetitions = COMPETITIONS_CATALOG;
  const allClasses = INITIAL_CLASSES;

  const validatedRows: ExcelImportRow[] = [];
  let validCount = 0;
  let existingStudentsCount = 0;
  let potentialDuplicateStudentsCount = 0;
  let duplicateRegistrationsCount = 0;
  let invalidCount = 0;

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // assuming 1-based index with header at row 1
    const errors: string[] = [];

    // Extract fields with normalization
    const studentName = String(row["Student Name"] || row["student_name"] || "").trim();
    const institutionName = String(row["Institution Name"] || row["institution_name"] || "").trim();
    const branchName = String(row["Branch Name"] || row["branch_name"] || "").trim();
    const institutionType = String(row["Institution Type"] || row["institution_type"] || "SCHOOL").toUpperCase().trim();
    const className = String(row["Class"] || row["class"] || "").trim();
    const section = String(row["Section"] || row["section"] || "").trim();
    const parentGuardianName = String(row["Parent / Guardian Name"] || row["parent_name"] || "").trim();
    const parentPhone = String(row["Parent Phone"] || row["parent_phone"] || "").trim();
    const institutionContactNumber = String(row["Institution Contact Number"] || row["contact_number"] || "").trim();
    const competitionName = String(row["Competition Name"] || row["competition_name"] || "").trim();
    const registrationType = String(row["Registration Type"] || row["registration_type"] || "PRE_REGISTRATION").toUpperCase().trim();

    // 1. Mandatory field validations
    if (!studentName) errors.push("Student Name is required");
    if (!institutionName) errors.push("Institution Name is required");
    if (!className) errors.push("Class is required");
    if (!parentPhone) errors.push("Parent Phone is required");
    if (!competitionName) errors.push("Competition Name is required");

    // 2. Institution matching
    const matchedInst = allInstitutions.find(
      (inst: any) =>
        inst.institution_name.toLowerCase() === institutionName.toLowerCase() ||
        inst.institution_code.toLowerCase() === institutionName.toLowerCase()
    );
    if (!matchedInst) {
      errors.push(`Institution "${institutionName}" not found in database`);
    }

    // 3. Class matching & category resolution
    const matchedClass = allClasses.find(
      (c: any) => c.class_name.toLowerCase() === className.toLowerCase() || c.class_code.toLowerCase() === className.toLowerCase()
    );
    if (!matchedClass) {
      errors.push(`Class "${className}" is not a recognized grade`);
    }

    // 4. Competition matching
    const matchedComp = allCompetitions.find(
      (comp: any) =>
        comp.name_english.toLowerCase() === competitionName.toLowerCase() ||
        comp.competition_code.toLowerCase() === competitionName.toLowerCase()
    );
    if (!matchedComp) {
      errors.push(`Competition "${competitionName}" not found`);
    } else if (matchedClass) {
      // Validate category eligibility
      if (!matchedComp.eligible_categories.includes(matchedClass.category_name)) {
        errors.push(
          `Category "${matchedClass.category_name}" is not eligible for ${matchedComp.name_english}`
        );
      }
    }

    // 5. Existing student identification
    let status: ExcelImportRow["status"] = "VALID";
    let matchedStudentId: string | undefined;

    if (matchedInst && matchedClass && studentName) {
      const existingStudent = allStudents.find(
        (st: any) =>
          st.institution_id === matchedInst.id &&
          st.student_name.toLowerCase() === studentName.toLowerCase() &&
          st.class_id === matchedClass.id
      );

      if (existingStudent) {
        status = "EXISTING_STUDENT";
        matchedStudentId = existingStudent.id;
        existingStudentsCount += 1;
      }
    }

    // 6. Duplicate Registration check (4-point rule)
    if (matchedInst && matchedClass && matchedComp && studentName) {
      const dup = checkDuplicateRegistration({
        studentName,
        institutionId: matchedInst.id,
        className: matchedClass.class_name,
        competitionId: matchedComp.id,
      });

      if (dup.isDuplicate) {
        status = "DUPLICATE_REGISTRATION";
        errors.push(
          `Duplicate registration: Already registered for ${matchedComp.name_english} (${dup.matchedRegistration?.registration_code})`
        );
        duplicateRegistrationsCount += 1;
      }
    }

    if (errors.length > 0 && status !== "DUPLICATE_REGISTRATION") {
      status = "INVALID";
      invalidCount += 1;
    } else if (status === "VALID") {
      validCount += 1;
    }

    validatedRows.push({
      rowNumber,
      studentName,
      institutionName,
      branchName: branchName || undefined,
      institutionType,
      className,
      section: section || undefined,
      parentGuardianName: parentGuardianName || undefined,
      parentPhone,
      institutionContactNumber: institutionContactNumber || undefined,
      competitionName,
      registrationType: registrationType.includes("SPOT") ? "SPOT_REGISTRATION" : "PRE_REGISTRATION",
      status,
      errors,
      matchedStudentId,
      matchedInstitutionId: matchedInst?.id,
      matchedCompetitionId: matchedComp?.id,
    });
  });

  return {
    totalRows: rawRows.length,
    validCount,
    existingStudentsCount,
    potentialDuplicateStudentsCount,
    duplicateRegistrationsCount,
    invalidCount,
    rows: validatedRows,
  };
}
