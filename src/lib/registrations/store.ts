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
  AttendanceStatus,
  ExternalRegistrationPayload,
  ExternalRegistrationResult,
} from "@/types/registration";
import { STUDENT_CATEGORIES, INITIAL_COMPETITIONS } from "@/lib/constants";
import {
  INITIAL_STUDENTS,
  INITIAL_CLASSES,
  getStudentById,
  resolveClassGradeSmart,
  findOrCreateStudentRecord,
} from "@/lib/students/store";
import {
  INITIAL_INSTITUTIONS,
  findOrCreateInstitutionRecord,
} from "@/lib/institutions/store";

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

import {
  COMPETITION_TOKEN_PREFIXES,
  DEFAULT_FESTIVAL_VENUE,
  DEFAULT_FESTIVAL_TIME,
  COMPETITION_DEFAULT_TIMINGS,
} from "@/lib/constants";
import { SEED_PRE_REGISTRATIONS } from "./seed-pre-registrations";

// =====================================================================
// 2 & 3. ATOMIC SEQUENCE COUNTERS & GLOBAL PERSISTENCE BACKING
// =====================================================================
const initialRegistrations: Registration[] = [...SEED_PRE_REGISTRATIONS];

interface GlobalRegistrationStore {
  registrations: Registration[];
  regSequence: number;
  teamSequence: number;
  competitionTokenCounters: Record<string, number>;
}

const gReg = globalThis as unknown as { __BSU_REG_STORE__?: GlobalRegistrationStore };
if (!gReg.__BSU_REG_STORE__) {
  gReg.__BSU_REG_STORE__ = {
    registrations: [...initialRegistrations],
    regSequence: 0,
    teamSequence: 0,
    competitionTokenCounters: {},
  };
}

const regStore = gReg.__BSU_REG_STORE__!;
const registrations = regStore.registrations;

export function getNextRegistrationCode(): string {
  regStore.regSequence += 1;
  return "REG-2026-" + String(regStore.regSequence).padStart(5, "0");
}

export function getNextTeamCode(): string {
  regStore.teamSequence += 1;
  return "TEAM-2026-" + String(regStore.teamSequence).padStart(5, "0");
}

export function getNextCompetitionToken(competitionCodeOrId: string): string {
  const comp = getCompetitionById(competitionCodeOrId);
  const code = comp?.competition_code || competitionCodeOrId.toUpperCase();
  const prefix = COMPETITION_TOKEN_PREFIXES[code] || code.replace("COMP-", "T");

  const existingMaximum = regStore.registrations.reduce((maximum, registration) => {
    if (
      registration.competition_code !== code ||
      !registration.token_number
    ) {
      return maximum;
    }
    const token = registration.token_number.trim();
    const expectedPrefix = `${prefix}-`;
    if (!token.toUpperCase().startsWith(expectedPrefix.toUpperCase())) return maximum;
    const suffix = token.slice(expectedPrefix.length);
    if (!/^\d+$/.test(suffix)) return maximum;
    return Math.max(maximum, Number(suffix));
  }, 0);
  const currentCount = Math.max(regStore.competitionTokenCounters[code] || 0, existingMaximum);
  const nextCount = currentCount + 1;
  regStore.competitionTokenCounters[code] = nextCount;

  return `${prefix}-${String(nextCount).padStart(2, "0")}`;
}

export function ensureCompetitionTokenCounterAtLeast(
  competitionCodeOrId: string,
  tokenNumber: string
): void {
  const competition = getCompetitionById(competitionCodeOrId);
  const code = competition?.competition_code || competitionCodeOrId.toUpperCase();
  const prefix = COMPETITION_TOKEN_PREFIXES[code] || code.replace("COMP-", "T");
  const token = tokenNumber.trim();
  const expectedPrefix = `${prefix}-`;
  if (!token.toUpperCase().startsWith(expectedPrefix.toUpperCase())) return;
  const suffix = token.slice(expectedPrefix.length);
  if (!/^\d+$/.test(suffix)) return;
  const sequence = Number(suffix);
  if (!Number.isSafeInteger(sequence)) return;
  regStore.competitionTokenCounters[code] = Math.max(
    regStore.competitionTokenCounters[code] || 0,
    sequence
  );
}

export function getRegistrationsSnapshot() {
  return {
    registrations: [...regStore.registrations],
    regSequence: regStore.regSequence,
    teamSequence: regStore.teamSequence,
    competitionTokenCounters: { ...regStore.competitionTokenCounters },
  };
}

export function hydrateRegistrationsSnapshot(snap: {
  registrations?: Registration[];
  regSequence?: number;
  teamSequence?: number;
  competitionTokenCounters?: Record<string, number>;
}) {
  if (Array.isArray(snap.registrations)) {
    regStore.registrations.splice(0, regStore.registrations.length, ...snap.registrations);
    for (const registration of regStore.registrations) {
      if (registration.token_number) {
        ensureCompetitionTokenCounterAtLeast(registration.competition_code, registration.token_number);
      }
    }
  }
  if (typeof snap.regSequence === "number") {
    regStore.regSequence = snap.regSequence;
  }
  if (typeof snap.teamSequence === "number") {
    regStore.teamSequence = snap.teamSequence;
  }
  if (snap.competitionTokenCounters) {
    regStore.competitionTokenCounters = { ...snap.competitionTokenCounters };
  }
}

export function resetRegistrationsStore() {
  regStore.registrations.splice(0, regStore.registrations.length);
  regStore.regSequence = 0;
  regStore.teamSequence = 0;
  regStore.competitionTokenCounters = {};
}

export { registrations as INITIAL_REGISTRATIONS };

export function getTeamsFromRegistrations() {
  return regStore.registrations
    .filter((r) => r.team && r.registration_status === "CONFIRMED")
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
}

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

  // 7. Category Filter (matches category_id, category_code, category_name, or team member category)
  if (params.categoryId && params.categoryId !== "ALL") {
    const targetCat = params.categoryId.trim().toLowerCase();
    filtered = filtered.filter(
      (r) =>
        r.category_id.toLowerCase() === targetCat ||
        r.category_code.toLowerCase() === targetCat ||
        r.category_name.toLowerCase() === targetCat ||
        r.students?.some((s) => s.category_name.toLowerCase() === targetCat || s.category_code.toLowerCase() === targetCat) ||
        r.team?.members?.some((m) => m.category_name.toLowerCase() === targetCat)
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

  // 10. Attendance Status Filter (NOT_ARRIVED / PRESENT / ABSENT)
  if (params.attendanceStatus && params.attendanceStatus !== "ALL") {
    filtered = filtered.filter((r) => (r.attendance_status || "NOT_ARRIVED") === params.attendanceStatus);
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

  // 4b. Phase 9 Backend Cutoff Enforcement (Authoritative Server Deadline Check for Spot Registrations)
  if (cutoffValidatorFn && input.registrationType !== "PRE_REGISTRATION") {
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

  const compAny = competition as any;
  const compMeta = COMPETITION_DEFAULT_TIMINGS[competition.competition_code];
  const effectiveVenue =
    compAny.venue_name ||
    compMeta?.venueName ||
    (compAny.venue_id === "ven-sa" ? "Sponsored Area" :
     compAny.venue_id === "ven-od" ? "Open Dias" :
     compAny.venue_id === "ven-all" ? "All Areas" : "AGK Premises");
  const effectiveTime = compMeta?.label || DEFAULT_FESTIVAL_TIME;

  const newReg: Registration = {
    id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
    attendance_status: input.registrationType === "PRE_REGISTRATION" ? "NOT_ARRIVED" : "PRESENT",
    token_number: tokenNumber,
    venue_name: effectiveVenue,
    scheduled_time: effectiveTime,
    place_name: (input as any).placeName || null,
    attendance_notes: (input as any).notes || null,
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

  const compGroupAny = competition as any;
  const compGroupMeta = COMPETITION_DEFAULT_TIMINGS[competition.competition_code];
  const effectiveGroupVenue =
    compGroupAny.venue_name ||
    compGroupMeta?.venueName ||
    (compGroupAny.venue_id === "ven-sa" ? "Sponsored Area" :
     compGroupAny.venue_id === "ven-od" ? "Open Dias" :
     compGroupAny.venue_id === "ven-all" ? "All Areas" : "AGK Premises");
  const effectiveGroupTime = compGroupMeta?.label || DEFAULT_FESTIVAL_TIME;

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
    venue_name: effectiveGroupVenue,
    scheduled_time: effectiveGroupTime,
    registered_at: new Date().toISOString(),
    registered_by: "usr-admin",
    registered_by_name: actorName,
    updated_at: new Date().toISOString(),
    place_name: input.placeName || null,
    team_member_names: input.additionalMemberNames || [],
    students: regStudents,
    team: {
      id: `team-${Date.now()}`,
      team_code: newTeamCode,
      team_name: input.teamName || `${leader.student_name}'s Group`,
      registration_id: newRegId,
      competition_id: competition.id,
      institution_id: primaryStudent.institution_id,
      branch_id: input.branchId || primaryStudent.branch_id,
      team_leader_student_id: leaderId,
      team_leader_name: leader.student_name,
      member_count: 1 + (input.additionalMemberNames?.length || 0),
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

export function setRegistrationTokenNumber(
  idOrCode: string,
  tokenNumber: string | undefined
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );
  if (!reg) {
    return { success: false, error: "Registration not found." };
  }

  reg.token_number = tokenNumber;
  reg.updated_at = new Date().toISOString();
  return { success: true, data: reg };
}

// =====================================================================
// 9.5 ATTENDANCE & VERIFICATION CONTROLLERS
// =====================================================================
export function markRegistrationAttendance(
  idOrCode: string,
  status: AttendanceStatus,
  actorName: string = "Pre-Registration Desk",
  notes?: string
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );
  if (!reg) {
    return { success: false, error: "Registration record not found." };
  }

  reg.attendance_status = status;
  reg.verified_at = status === "NOT_ARRIVED" ? null : new Date().toISOString();
  reg.verified_by_name = status === "NOT_ARRIVED" ? null : actorName;
  if (notes !== undefined) {
    reg.attendance_notes = notes;
  }
  reg.updated_at = new Date().toISOString();

  return { success: true, data: reg };
}

export function batchMarkSchoolAttendance(
  institutionId: string,
  updates: { registrationId: string; status: AttendanceStatus }[],
  actorName: string = "Pre-Registration Desk"
): { success: boolean; count: number; error?: string } {
  let updatedCount = 0;
  const now = new Date().toISOString();

  for (const item of updates) {
    const reg = registrations.find(
      (r) =>
        (r.id === item.registrationId || r.registration_code === item.registrationId) &&
        r.institution_id === institutionId
    );
    if (reg) {
      reg.attendance_status = item.status;
      reg.verified_at = item.status === "NOT_ARRIVED" ? null : now;
      reg.verified_by_name = item.status === "NOT_ARRIVED" ? null : actorName;
      reg.updated_at = now;
      updatedCount++;
    }
  }

  return { success: true, count: updatedCount };
}

export function getPresentRegistrationsForCompetition(
  competitionIdOrCode: string,
  eventDay?: number
): Registration[] {
  const comp = getCompetitionById(competitionIdOrCode);
  const targetId = comp?.id || competitionIdOrCode;
  const targetCode = comp?.competition_code || competitionIdOrCode;

  return registrations
    .filter((r) => {
      const matchesComp =
        r.competition_id === targetId ||
        r.competition_code === targetCode ||
        (comp && r.competition_name_english.toLowerCase() === comp.name_english.toLowerCase());
      const matchesDay = eventDay ? r.event_day === eventDay : true;
      const isPresent = r.attendance_status === "PRESENT";
      const isConfirmed = r.registration_status === "CONFIRMED";
      return matchesComp && matchesDay && isPresent && isConfirmed;
    })
    .sort((a, b) => {
      const tokenA = a.token_number || a.registration_code;
      const tokenB = b.token_number || b.registration_code;
      return tokenA.localeCompare(tokenB, undefined, { numeric: true });
    });
}

// =====================================================================
// 9.6 EXTERNAL WEBHOOK PRE-REGISTRATION HANDLER
// =====================================================================
export function createExternalPreRegistration(
  payload: ExternalRegistrationPayload
): ExternalRegistrationResult {
  if (!payload.student_name || !payload.student_name.trim()) {
    return { success: false, error: "student_name is required" };
  }
  if (!payload.phone || !payload.phone.trim()) {
    return { success: false, error: "phone number is required" };
  }
  if (!payload.institution_name || !payload.institution_name.trim()) {
    return { success: false, error: "institution_name is required" };
  }

  // 1. Resolve Competition
  let comp: Competition | undefined;
  if (payload.competition_code) {
    comp = getCompetitionById(payload.competition_code);
  }
  if (!comp && payload.competition_name) {
    const q = payload.competition_name.toLowerCase().trim();
    comp = COMPETITIONS_CATALOG.find(
      (c) =>
        c.name_english.toLowerCase().includes(q) ||
        c.name_telugu.toLowerCase().includes(q) ||
        c.competition_code.toLowerCase() === q
    );
  }
  if (!comp) {
    // Default to first individual competition (Bhagavad Gita) if not specified
    comp = COMPETITIONS_CATALOG[0];
  }

  // 2. Resolve Category
  let categoryName: any = "Juniors - 1";
  let categoryCode: any = "CAT_JUNIORS_1";
  const catInput = (payload.category_name || "").toLowerCase();
  const classInput = (payload.class_name || "").toLowerCase();

  if (
    catInput.includes("sub") ||
    classInput.includes("1") ||
    classInput.includes("2") ||
    classInput.includes("3") ||
    classInput.includes("4") ||
    classInput.includes("lkg") ||
    classInput.includes("ukg")
  ) {
    categoryName = "Sub Juniors";
    categoryCode = "CAT_SUB_JUNIORS";
  } else if (
    catInput.includes("juniors - 2") ||
    catInput.includes("juniors 2") ||
    classInput.includes("8") ||
    classInput.includes("9") ||
    classInput.includes("10")
  ) {
    categoryName = "Juniors - 2";
    categoryCode = "CAT_JUNIORS_2";
  } else if (
    catInput.includes("super") ||
    classInput.includes("degree") ||
    classInput.includes("b.sc") ||
    classInput.includes("b.com") ||
    classInput.includes("b.tech") ||
    classInput.includes("pg")
  ) {
    categoryName = "Super Seniors";
    categoryCode = "CAT_SUPER_SENIORS";
  } else if (
    catInput.includes("senior") ||
    classInput.includes("inter") ||
    classInput.includes("11") ||
    classInput.includes("12")
  ) {
    categoryName = "Seniors";
    categoryCode = "CAT_SENIORS";
  } else {
    categoryName = "Juniors - 1";
    categoryCode = "CAT_JUNIORS_1";
  }

  // 3. Duplicate check (4-point rule)
  const normName = payload.student_name.trim().toLowerCase();
  const normInst = payload.institution_name.trim().toLowerCase();
  const normCompId = comp.id;

  const existing = registrations.find((r) => {
    if (r.registration_status !== "CONFIRMED") return false;
    if (r.competition_id !== normCompId) return false;
    const instMatch = r.institution_name.trim().toLowerCase() === normInst;
    if (!instMatch) return false;
    return r.students.some((st) => st.student_name.trim().toLowerCase() === normName);
  });

  if (existing) {
    return {
      success: true,
      is_existing: true,
      registration_code: existing.registration_code,
      token_number: existing.token_number,
      student_name: existing.students[0]?.student_name || payload.student_name,
      competition: existing.competition_name_english,
      event_day: existing.event_day,
      attendance_status: existing.attendance_status || "NOT_ARRIVED",
      message: `Registration already exists with code ${existing.registration_code} and token ${existing.token_number}.`,
    };
  }

  // 4. Generate Codes
  const newRegistrationCode = getNextRegistrationCode();
  const tokenNumber = getNextCompetitionToken(comp.competition_code);
  const studentCode = `STU-EXT-${String(Date.now()).slice(-5)}`;

  const studentObj: any = {
    student_id: `stu-${Date.now()}`,
    student_code: studentCode,
    student_name: payload.student_name.trim(),
    institution_id: `inst-ext`,
    institution_name: payload.institution_name.trim(),
    branch_id: null,
    branch_name: null,
    class_id: `cls-ext`,
    class_name: payload.class_name || "General",
    category_id: `cat-${String(categoryCode).toLowerCase()}`,
    category_code: categoryCode,
    category_name: categoryName,
    parent_phone: payload.phone.trim(),
    participation_role: "PARTICIPANT",
  };

  const compAny = comp as any;
  const extCompMeta = COMPETITION_DEFAULT_TIMINGS[comp.competition_code];
  const effectiveVenue =
    compAny.venue_name ||
    extCompMeta?.venueName ||
    (compAny.venue_id === "ven-sa"
      ? "Sponsored Area"
      : compAny.venue_id === "ven-od"
      ? "Open Dias"
      : compAny.venue_id === "ven-all"
      ? "All Areas"
      : "AGK Premises");
  const effectiveExtTime = extCompMeta?.label || DEFAULT_FESTIVAL_TIME;

  const notesParts: string[] = [];
  if (payload.external_reference_id) {
    notesParts.push(`Online Web Receipt: #${payload.external_reference_id}`);
  }
  notesParts.push(`Phone: ${payload.phone.trim()}`);
  if (payload.email) {
    notesParts.push(`Email: ${payload.email.trim()}`);
  }
  if (payload.gender) {
    notesParts.push(`Gender: ${payload.gender.trim()}`);
  }
  if (payload.dob) {
    notesParts.push(`DOB: ${payload.dob.trim()}`);
  }
  if (payload.audio_url) {
    notesParts.push(`Audio: ${payload.audio_url.trim()}`);
  }
  if (payload.notes) {
    notesParts.push(`Note: ${payload.notes.trim()}`);
  }

  const newReg: Registration = {
    id: `reg-ext-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    registration_code: newRegistrationCode,
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: comp.id,
    competition_code: comp.competition_code,
    competition_name_english: comp.name_english,
    competition_name_telugu: comp.name_telugu,
    institution_id: `inst-ext`,
    institution_name: payload.institution_name.trim(),
    institution_code: "INST-ONLINE",
    branch_id: null,
    branch_name: null,
    category_id: `cat-${String(categoryCode).toLowerCase()}`,
    category_code: categoryCode,
    category_name: categoryName,
    event_day: comp.event_day,
    registration_status: "CONFIRMED",
    attendance_status: "NOT_ARRIVED",
    registered_at: new Date().toISOString(),
    registered_by_name: "Akondi Trust Website (Online Pre-Reg)",
    updated_at: new Date().toISOString(),
    token_number: tokenNumber,
    venue_name: effectiveVenue,
    scheduled_time: effectiveExtTime,
    place_name: payload.city?.trim() || "Amalapuram",
    attendance_notes: notesParts.join(" | "),
    students: [studentObj],
  };

  registrations.push(newReg);

  return {
    success: true,
    registration_code: newReg.registration_code,
    token_number: newReg.token_number,
    student_name: studentObj.student_name,
    competition: comp.name_english,
    event_day: comp.event_day,
    attendance_status: newReg.attendance_status,
    message: `Pre-registration successfully created! Token ${newReg.token_number} assigned.`,
  };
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
      (r) =>
        (r.competition_id === c.id || r.competition_code === c.competition_code) &&
        r.registration_status === "CONFIRMED"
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
    const targetName = cat.name.toLowerCase();
    const count = registrations.filter(
      (r) =>
        r.registration_status === "CONFIRMED" &&
        (r.category_name.toLowerCase() === targetName ||
          r.students?.[0]?.category_name.toLowerCase() === targetName ||
          r.team?.members?.some((m) => m.category_name.toLowerCase() === targetName))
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
// 11. EXCEL IMPORT MULTI-STAGE VALIDATION & IMPORT ENGINE
// =====================================================================
function pickExcelField(row: Record<string, any>, aliases: string[]): string {
  const keys = Object.keys(row);
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== null && String(row[alias]).trim() !== "") {
      return String(row[alias]).trim();
    }
  }
  const normalizedMap = new Map<string, any>();
  for (const k of keys) {
    normalizedMap.set(k.toLowerCase().replace(/[^a-z0-9]/g, ""), row[k]);
  }
  for (const alias of aliases) {
    const norm = alias.toLowerCase().replace(/[^a-z0-9]/g, "");
    const val = normalizedMap.get(norm);
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function matchCompetitionSmart(input: string): Competition | undefined {
  const raw = (input || "").trim().toLowerCase();
  if (!raw) return undefined;

  // Direct / exact / partial match against English, Telugu, or Code
  const direct = COMPETITIONS_CATALOG.find(
    (comp) =>
      comp.name_english.toLowerCase() === raw ||
      comp.name_telugu.toLowerCase() === raw ||
      comp.competition_code.toLowerCase() === raw
  );
  if (direct) return direct;

  const partial = COMPETITIONS_CATALOG.find(
    (comp) =>
      comp.name_english.toLowerCase().includes(raw) ||
      raw.includes(comp.name_english.toLowerCase()) ||
      comp.name_telugu.toLowerCase().includes(raw) ||
      raw.includes(comp.name_telugu.toLowerCase())
  );
  if (partial) return partial;

  // Common short aliases from Akondi Trust forms
  if (raw.includes("gita")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-01");
  if (raw.includes("bhagavata") || raw.includes("padya")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-02");
  if (raw.includes("burrakatha")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-03");
  if (raw.includes("ramayan")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-04");
  if (raw.includes("vignana") || raw.includes("vijnana") || raw.includes("science")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-05");
  if (raw.includes("harathi") || raw.includes("harati") || raw.includes("lali") || raw.includes("harikatha")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-06");
  if (raw.includes("katha sudha") || raw.includes("rama katha")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-07");
  if (raw.includes("quiz") || raw.includes("sangam")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-08");
  if (raw.includes("janapada") || raw.includes("folk")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-09");
  if (raw.includes("story")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-10");
  if (raw.includes("craft")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-11");
  if (raw.includes("retro") || raw.includes("80")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-12");
  if (raw.includes("elocution") || raw.includes("speech")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-13");
  if (raw.includes("prerana") || raw.includes("inspirational")) return COMPETITIONS_CATALOG.find((c) => c.competition_code === "COMP-14");

  return undefined;
}

export function validateExcelImportData(
  rawRows: Array<Record<string, any>>
): ExcelImportValidationResult {
  const allInstitutions = INITIAL_INSTITUTIONS;
  const allStudents = INITIAL_STUDENTS;

  const validatedRows: ExcelImportRow[] = [];
  const seenBatchKeys = new Set<string>();
  let validCount = 0;
  let existingStudentsCount = 0;
  let potentialDuplicateStudentsCount = 0;
  let duplicateRegistrationsCount = 0;
  let invalidCount = 0;

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // assuming 1-based index with header at row 1
    const errors: string[] = [];

    // Extract fields flexibly (supports both SU2026 template & akonditrust.com Excel exports)
    const studentName = pickExcelField(row, [
      "Student Name",
      "student_name",
      "Participant Name",
      "Name",
      "Full Name",
    ]);
    const schoolRaw = pickExcelField(row, [
      "Institution Name",
      "institution_name",
      "School Name",
      "school_name",
      "School / College",
      "School",
    ]);
    const collegeRaw = pickExcelField(row, ["College Name", "college_name", "College"]);
    const institutionName = schoolRaw || collegeRaw;
    const branchName = pickExcelField(row, ["Branch Name", "branch_name", "Branch"]);
    let institutionType = pickExcelField(row, ["Institution Type", "institution_type"]).toUpperCase();
    if (!institutionType) {
      institutionType =
        collegeRaw || /college|junior|degree|polytechnic|university|b\.tech|pg/i.test(institutionName)
          ? "COLLEGE"
          : "SCHOOL";
    }
    const className = pickExcelField(row, [
      "Class",
      "class_name",
      "Class / Qualification",
      "Standard",
      "Grade",
      "Qualification",
    ]);
    const section = pickExcelField(row, ["Section", "section"]);
    const categoryNameHint = pickExcelField(row, [
      "Age Category",
      "age_category",
      "Category",
      "category_name",
      "Age Section / Category",
      "Age Section",
    ]);
    const parentGuardianName = pickExcelField(row, [
      "Parent / Guardian Name",
      "Parent Name",
      "parent_name",
      "Guardian Name",
      "Father Name",
    ]);
    const parentPhone = pickExcelField(row, [
      "Parent Phone",
      "parent_phone",
      "Mobile Number",
      "Mobile",
      "mobile",
      "Phone",
      "phone",
      "Contact Number",
    ]);
    const institutionContactNumber = pickExcelField(row, [
      "Institution Contact Number",
      "contact_number",
    ]);
    const competitionName = pickExcelField(row, [
      "Competition Name",
      "competition_name",
      "Competition",
      "Event Name",
      "Event",
    ]);
    const registrationType = (
      pickExcelField(row, ["Registration Type", "registration_type"]) || "PRE_REGISTRATION"
    ).toUpperCase();
    const city = pickExcelField(row, ["City", "city", "City / Village", "Place", "Village", "Town"]);
    const dob = pickExcelField(row, ["DOB", "dob", "Date of Birth"]);
    const gender = pickExcelField(row, ["Gender", "gender"]);
    const email = pickExcelField(row, ["Email", "email", "Email ID"]);
    const receiptId = pickExcelField(row, [
      "Receipt ID",
      "receipt_id",
      "external_reference_id",
      "Registration ID",
      "Reference ID",
    ]);
    const audioUrl = pickExcelField(row, ["Audio URL", "audio_url", "Song URL"]);

    // 1. Mandatory field validations
    if (!studentName) errors.push("Student Name is required");
    if (!institutionName) errors.push("School / Institution Name is required");
    if (!className && !categoryNameHint) errors.push("Class or Age Category is required");
    if (!parentPhone) errors.push("Mobile / Phone Number is required");
    if (!competitionName) errors.push("Competition Name is required");

    // 2. Institution matching (auto-created on import if not already in seed list)
    const matchedInst = institutionName
      ? allInstitutions.find(
          (inst: any) =>
            inst.institution_name.trim().toLowerCase() === institutionName.toLowerCase() ||
            inst.institution_code.trim().toLowerCase() === institutionName.toLowerCase()
        )
      : undefined;

    // 3. Smart Class & Category resolution
    const resolvedClass = resolveClassGradeSmart(
      className,
      categoryNameHint,
      institutionType === "COLLEGE" ? "COLLEGE" : "SCHOOL"
    );
    const displayClassName = className || resolvedClass.class_name;

    // 4. Smart Competition matching
    const matchedComp = matchCompetitionSmart(competitionName);
    if (competitionName && !matchedComp) {
      errors.push(`Competition "${competitionName}" not recognized`);
    }

    // 5. Existing student identification
    let status: ExcelImportRow["status"] = "VALID";
    let matchedStudentId: string | undefined;

    if (matchedInst && studentName) {
      const existingStudent = allStudents.find(
        (st: any) =>
          st.institution_id === matchedInst.id &&
          st.student_name.trim().toLowerCase() === studentName.toLowerCase() &&
          st.class_id === resolvedClass.id
      );

      if (existingStudent) {
        status = "EXISTING_STUDENT";
        matchedStudentId = existingStudent.id;
        existingStudentsCount += 1;
      }
    }

    // 6. Duplicate Registration check (existing DB + intra-spreadsheet)
    if (institutionName && matchedComp && studentName) {
      const batchKey = `${studentName.toLowerCase()}|${institutionName.toLowerCase()}|${resolvedClass.class_name.toLowerCase()}|${matchedComp.id}`;
      if (seenBatchKeys.has(batchKey)) {
        status = "DUPLICATE_REGISTRATION";
        errors.push(`Duplicate row in Excel sheet for ${matchedComp.name_english}`);
        duplicateRegistrationsCount += 1;
      } else {
        seenBatchKeys.add(batchKey);
        if (matchedInst) {
          const dup = checkDuplicateRegistration({
            studentName,
            institutionId: matchedInst.id,
            className: resolvedClass.class_name,
            competitionId: matchedComp.id,
          });

          if (dup.isDuplicate) {
            status = "DUPLICATE_REGISTRATION";
            errors.push(
              `Already registered for ${matchedComp.name_english} (${dup.matchedRegistration?.registration_code})`
            );
            duplicateRegistrationsCount += 1;
          }
        }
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
      className: displayClassName,
      section: section || undefined,
      categoryName: categoryNameHint || resolvedClass.category_name,
      parentGuardianName: parentGuardianName || undefined,
      parentPhone,
      institutionContactNumber: institutionContactNumber || undefined,
      competitionName: matchedComp ? matchedComp.name_english : competitionName,
      registrationType: registrationType.includes("SPOT") ? "SPOT_REGISTRATION" : "PRE_REGISTRATION",
      city: city || undefined,
      dob: dob || undefined,
      gender: gender || undefined,
      email: email || undefined,
      receiptId: receiptId || undefined,
      audioUrl: audioUrl || undefined,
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

/**
 * Executes bulk Excel import: auto-creates any new institutions & students,
 * then creates sequential pre-registration records with chest tokens.
 */
export function importValidatedExcelRows(
  rows: ExcelImportRow[],
  actorName: string = "Admin Staff"
): {
  importedCount: number;
  failedCount: number;
  createdRegistrationCodes: string[];
  errors: string[];
} {
  let importedCount = 0;
  let failedCount = 0;
  const createdRegistrationCodes: string[] = [];
  const errors: string[] = [];

  for (const row of rows) {
    if (row.status !== "VALID" && row.status !== "EXISTING_STUDENT") {
      failedCount += 1;
      continue;
    }

    const comp =
      (row.matchedCompetitionId && getCompetitionById(row.matchedCompetitionId)) ||
      matchCompetitionSmart(row.competitionName);

    if (!comp) {
      failedCount += 1;
      errors.push(`Row ${row.rowNumber}: Competition not found (${row.competitionName})`);
      continue;
    }

    const instType = row.institutionType === "COLLEGE" ? "COLLEGE" : "SCHOOL";
    const institution =
      (row.matchedInstitutionId &&
        INITIAL_INSTITUTIONS.find((i) => i.id === row.matchedInstitutionId)) ||
      findOrCreateInstitutionRecord({
        name: row.institutionName,
        type: instType,
        city: row.city,
        contactNumber: row.institutionContactNumber || row.parentPhone,
      });

    const resolvedClass = resolveClassGradeSmart(row.className, row.categoryName, institution.institution_type);
    const student =
      (row.matchedStudentId && getStudentById(row.matchedStudentId)) ||
      findOrCreateStudentRecord({
        studentName: row.studentName,
        institution,
        classGrade: resolvedClass,
        section: row.section,
        parentGuardianName: row.parentGuardianName,
        parentPhone: row.parentPhone,
        institutionContactNumber: row.institutionContactNumber,
      });

    const noteParts: string[] = [];
    if (row.receiptId) noteParts.push(`Akondi Receipt: #${row.receiptId}`);
    if (row.gender) noteParts.push(`Gender: ${row.gender}`);
    if (row.dob) noteParts.push(`DOB: ${row.dob}`);
    if (row.email) noteParts.push(`Email: ${row.email}`);
    if (row.audioUrl) noteParts.push(`Audio: ${row.audioUrl}`);

    const result = createIndividualRegistration(
      {
        registrationType: (row.registrationType as any) || "PRE_REGISTRATION",
        eventDay: comp.event_day,
        competitionId: comp.id,
        institutionId: institution.id,
        branchId: null,
        studentId: student.id,
        placeName: row.city || institution.city || "Amalapuram",
        notes: noteParts.length > 0 ? noteParts.join(" | ") : undefined,
      } as any,
      actorName
    );

    if (result.success && result.data) {
      importedCount += 1;
      createdRegistrationCodes.push(result.data.registration_code);
    } else {
      failedCount += 1;
      errors.push(`Row ${row.rowNumber}: ${result.error || "Failed to register"}`);
    }
  }

  return {
    importedCount,
    failedCount,
    createdRegistrationCodes,
    errors,
  };
}
