"use server";

import { revalidatePath } from "next/cache";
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
} from "@/types/registration";
import {
  getRegistrations,
  getRegistrationById,
  getCompetitions,
  getCompetitionById,
  checkDuplicateRegistration,
  createIndividualRegistration,
  createGroupRegistration,
  cancelRegistration,
  updateRegistration,
  getRegistrationStats,
  validateExcelImportData,
  importValidatedExcelRows,
  markRegistrationAttendance,
  batchMarkSchoolAttendance,
  getPresentRegistrationsForCompetition,
} from "@/lib/registrations/store";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";
import { getPersistenceStatus, PersistenceStatus } from "@/lib/persistence/cloud-store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

/**
 * Server Action: Query registrations with filters, pagination, and sorting
 */
export async function getRegistrationsAction(params: RegistrationFilterParams) {
  await ensureAppStateHydrated();
  return getRegistrations(params);
}

/**
 * Server Action: Get single registration by ID or Registration Code
 */
export async function getRegistrationByIdAction(
  idOrCode: string
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const reg = getRegistrationById(idOrCode);
  if (!reg) {
    return { success: false, error: "Registration record not found." };
  }
  return { success: true, registration: reg };
}

/**
 * Server Action: Get 14 Competitions catalog
 */
export async function getCompetitionsAction(): Promise<Competition[]> {
  return getCompetitions();
}

/**
 * Server Action: Duplicate registration check (4-point rule)
 */
export async function checkDuplicateRegistrationAction(
  params: DuplicateCheckParams
): Promise<DuplicateCheckResult> {
  await ensureAppStateHydrated();
  return checkDuplicateRegistration(params);
}

/**
 * Server Action: Create Individual Registration (Pre-Registration or Spot)
 */
export async function createIndividualRegistrationAction(
  input: IndividualRegistrationInput
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to create registrations." };
  }

  // Permission check: registrations.create
  const canCreate = hasPermission(currentUser, "Registrations", "create");
  if (!canCreate) {
    return { success: false, error: "Unauthorized. You lack permission to create registrations." };
  }

  const result = createIndividualRegistration(input, currentUser.full_name);
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to create registration." };
  }

  await persistAppState(["registrations"]);

  // Log activity
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "create",
    module: "Registrations",
    record_id: result.data.registration_code,
    description: `Created ${result.data.registration_type} for ${result.data.students[0]?.student_name} (${result.data.competition_name_english}) with ID ${result.data.registration_code}.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath("/registrations/pre");
  revalidatePath("/registrations/spot");
  revalidatePath("/registrations/reports");

  return { success: true, registration: result.data };
}

/**
 * Server Action: Create Group / Team Registration
 */
export async function createGroupRegistrationAction(
  input: GroupRegistrationInput
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to create registrations." };
  }

  // Permission check: registrations.create
  const canCreate = hasPermission(currentUser, "Registrations", "create");
  if (!canCreate) {
    return { success: false, error: "Unauthorized. You lack permission to create registrations." };
  }

  const result = createGroupRegistration(input, currentUser.full_name);
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to create team registration." };
  }

  await persistAppState(["registrations"]);

  // Log activity
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "create",
    module: "Registrations",
    record_id: result.data.registration_code,
    description: `Created Team Registration "${result.data.team?.team_name}" (${result.data.team?.member_count} members) for ${result.data.competition_name_english} with ID ${result.data.registration_code}.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath("/registrations/pre");
  revalidatePath("/registrations/spot");
  revalidatePath("/registrations/reports");

  return { success: true, registration: result.data };
}

/**
 * Server Action: Cancel Registration (Soft Deletion with Reason & Audit)
 */
export async function cancelRegistrationAction(
  idOrCode: string,
  reason: string
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in." };
  }

  // Permission check: registrations.delete or registrations.edit
  const canCancel =
    hasPermission(currentUser, "Registrations", "delete") ||
    hasPermission(currentUser, "Registrations", "edit");
  if (!canCancel) {
    return { success: false, error: "Unauthorized. You lack permission to cancel registrations." };
  }

  const result = cancelRegistration(idOrCode, reason, currentUser.full_name);
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to cancel registration." };
  }

  await persistAppState(["registrations"]);

  // Log activity
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "delete",
    module: "Registrations",
    record_id: result.data.registration_code,
    description: `Cancelled registration ${result.data.registration_code} for ${result.data.competition_name_english}. Reason: ${reason}.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath(`/registrations/${result.data.id}`);
  revalidatePath("/registrations/reports");

  return { success: true, registration: result.data };
}

/**
 * Server Action: Update Registration details
 */
export async function updateRegistrationAction(
  idOrCode: string,
  data: Partial<Registration>
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated." };
  }

  const canEdit = hasPermission(currentUser, "Registrations", "edit");
  if (!canEdit) {
    return { success: false, error: "Unauthorized. You lack permission to edit registrations." };
  }

  const result = updateRegistration(idOrCode, data);
  if (!result.success || !result.data) {
    return { success: false, error: result.error || "Failed to update registration." };
  }

  await persistAppState(["registrations"]);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "edit",
    module: "Registrations",
    record_id: result.data.registration_code,
    description: `Updated registration details for ${result.data.registration_code}.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath(`/registrations/${result.data.id}`);

  return { success: true, registration: result.data };
}

/**
 * Server Action: Get Registration Reports & Statistics
 */
export async function getRegistrationReportsAction(): Promise<RegistrationStats> {
  await ensureAppStateHydrated();
  return getRegistrationStats();
}

/**
 * Server Action: Validate raw rows from uploaded Excel file
 */
export async function validateExcelImportAction(
  rawRows: Array<Record<string, any>>
): Promise<ExcelImportValidationResult> {
  await ensureAppStateHydrated();
  return validateExcelImportData(rawRows);
}

/**
 * Server Action: Process and save validated Excel import rows
 */
export async function processExcelImportAction(
  validRows: ExcelImportRow[]
): Promise<{
  success: boolean;
  importedCount: number;
  failedCount: number;
  createdRegistrationCodes: string[];
  error?: string;
  persistenceWarning?: string;
}> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      success: false,
      importedCount: 0,
      failedCount: 0,
      createdRegistrationCodes: [],
      error: "Unauthenticated. Please sign in to import registrations.",
    };
  }

  const canImport = hasPermission(currentUser, "Registrations", "import");
  if (!canImport) {
    return {
      success: false,
      importedCount: 0,
      failedCount: 0,
      createdRegistrationCodes: [],
      error: "Unauthorized. Your role does not have Excel import permission.",
    };
  }

  const importSummary = importValidatedExcelRows(validRows, currentUser.full_name);

  let persistenceWarning: string | undefined;
  if (importSummary.importedCount > 0) {
    await persistAppState(["institutions", "students", "registrations"]);
    const pStatus = getPersistenceStatus();
    if (pStatus.lastError) {
      persistenceWarning = pStatus.lastError;
    } else if (pStatus.mode === "EPHEMERAL_MEMORY") {
      persistenceWarning = "Supabase is not configured — data is stored only in temporary server memory.";
    }
  }

  // Log batch import activity
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "import",
    module: "Registrations",
    record_id: `BATCH-${Date.now()}`,
    description: `Bulk Excel Import completed: ${importSummary.importedCount} registrations created successfully, ${importSummary.failedCount} skipped or failed.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath("/registrations/pre");
  revalidatePath("/registrations/import");
  revalidatePath("/registrations/reports");
  revalidatePath("/attendance");
  revalidatePath("/students");
  revalidatePath("/institutions");
  revalidatePath("/dashboard");

  return {
    success: true,
    importedCount: importSummary.importedCount,
    failedCount: importSummary.failedCount,
    createdRegistrationCodes: importSummary.createdRegistrationCodes,
    error: importSummary.errors.length > 0 ? importSummary.errors.slice(0, 3).join("; ") : undefined,
    persistenceWarning,
  };
}

/**
 * Server Action: Query live stored registrations & persistence health for Import page viewer
 */
export async function getStoredImportSummaryAction(params: {
  query?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<{
  registrations: Registration[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: RegistrationStats;
  persistence: PersistenceStatus;
}> {
  await ensureAppStateHydrated();
  const res = getRegistrations({
    query: params.query,
    page: params.page || 1,
    pageSize: params.pageSize || 10,
    sortBy: "registered_at",
    sortOrder: "desc",
  });
  return {
    registrations: res.data,
    total: res.total,
    page: res.page,
    pageSize: res.pageSize,
    totalPages: res.totalPages,
    stats: getRegistrationStats(),
    persistence: getPersistenceStatus(),
  };
}

import {
  DEFAULT_FESTIVAL_VENUE,
  DEFAULT_FESTIVAL_TIME,
  COMPETITION_DEFAULT_TIMINGS,
  STUDENT_CATEGORIES,
} from "@/lib/constants";
import { getVenues } from "@/lib/competitions/store";
import { getSchedules } from "@/lib/schedules/store";

function formatTime24To12(t: string): string {
  if (!t || !t.includes(":")) return t;
  const [hStr, mStr] = t.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return t;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

/**
 * Interleave confirmed registrations in school-rotated rounds (e.g. 2 per school per round)
 * while preserving each contestant's original assigned token number.
 */
function interleaveRegistrationsBySchool(
  sortedByToken: Registration[],
  batchSize: number = 2
): Registration[] {
  if (sortedByToken.length <= batchSize) return [...sortedByToken];

  const buckets = new Map<string, Registration[]>();
  const schoolKeys: string[] = [];

  for (const reg of sortedByToken) {
    const key = (
      reg.institution_id ||
      reg.institution_name ||
      reg.id
    )
      .trim()
      .toLowerCase();
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
      schoolKeys.push(key);
    }
    list.push(reg);
  }

  const rotated: Registration[] = [];
  let hasMore = true;

  while (hasMore) {
    hasMore = false;
    for (const key of schoolKeys) {
      const queue = buckets.get(key);
      if (!queue || queue.length === 0) continue;
      const chunk = queue.splice(0, batchSize);
      rotated.push(...chunk);
      if (queue.length > 0) {
        hasMore = true;
      }
    }
  }

  return rotated;
}

function toIstDateString(isoStr?: string | null): string {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function getTodayIstDateString(): string {
  return toIstDateString(new Date().toISOString());
}

export interface JudgeCallingSheetGroup {
  competition: Competition;
  registrations: Registration[];
  venueName: string;
  scheduledTime: string;
  totalParticipants: number;
  presentCount: number;
  absentCount: number;
  unmarkedCount: number;
}

function buildCallingSheetForCompetition(
  comp: Competition,
  allConfirmedRegs: Registration[],
  schedulesList: ReturnType<typeof getSchedules>["schedules"],
  venues: ReturnType<typeof getVenues>["venues"],
  options: {
    presentOnly?: boolean;
    eventDay?: number;
    categoryName?: string;
    sortMode: "SCHOOL_ROTATED" | "TOKEN";
    registrationType: "ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION";
    targetDateIst: string; // "" when no date filter ("ALL"), else YYYY-MM-DD
  }
) {
  let baseMatching = allConfirmedRegs.filter(
    (r) => r.competition_code === comp.competition_code || r.competition_id === comp.id
  );

  if (options.eventDay) {
    baseMatching = baseMatching.filter((r) => r.event_day === options.eventDay);
  }

  if (options.registrationType !== "ALL") {
    baseMatching = baseMatching.filter(
      (r) => r.registration_type === options.registrationType
    );
  }

  if (options.targetDateIst) {
    baseMatching = baseMatching.filter(
      (r) => toIstDateString(r.registered_at) === options.targetDateIst
    );
  }

  const categoryCounts: Record<string, number> = {};
  for (const cat of STUDENT_CATEGORIES) {
    categoryCounts[cat.name] = baseMatching.filter(
      (r) =>
        r.category_name.toLowerCase() === cat.name.toLowerCase() ||
        r.students?.[0]?.category_name?.toLowerCase() === cat.name.toLowerCase()
    ).length;
  }

  let matching = [...baseMatching];

  if (options.categoryName && options.categoryName !== "ALL") {
    const targetCat = options.categoryName.trim().toLowerCase();
    matching = matching.filter(
      (r) =>
        r.category_name.toLowerCase() === targetCat ||
        r.students?.[0]?.category_name?.toLowerCase() === targetCat
    );
  }

  const presentCount = matching.filter((r) => r.attendance_status === "PRESENT").length;
  const absentCount = matching.filter((r) => r.attendance_status === "ABSENT").length;
  const unmarkedCount = matching.filter(
    (r) => !r.attendance_status || r.attendance_status === "NOT_ARRIVED"
  ).length;

  if (options.presentOnly) {
    matching = matching.filter((r) => r.attendance_status === "PRESENT");
  }

  // Sort deterministically by assigned token number first
  matching.sort((a, b) => {
    const tokenA = a.token_number || a.registration_code;
    const tokenB = b.token_number || b.registration_code;
    return tokenA.localeCompare(tokenB, undefined, { numeric: true });
  });

  if (options.sortMode === "SCHOOL_ROTATED") {
    matching = interleaveRegistrationsBySchool(matching, 2);
  }

  const matchedSched = schedulesList.find(
    (s) =>
      s.status !== "CANCELLED" &&
      (s.competition_id === comp.id || s.competition_code === comp.competition_code)
  );
  const compMeta = COMPETITION_DEFAULT_TIMINGS[comp.competition_code];
  const assignedVenue = venues.find((v) => v.id === (comp as any).venue_id);

  const venueName =
    matchedSched?.venue_name ||
    assignedVenue?.venue_name ||
    compMeta?.venueName ||
    DEFAULT_FESTIVAL_VENUE;
  const scheduledTime = matchedSched
    ? `${formatTime24To12(matchedSched.start_time)} – ${formatTime24To12(matchedSched.end_time)}`
    : compMeta?.label || DEFAULT_FESTIVAL_TIME;

  return {
    competition: comp,
    registrations: matching,
    venueName,
    scheduledTime,
    totalParticipants: matching.length,
    presentCount,
    absentCount,
    unmarkedCount,
    categoryCounts,
  };
}

/**
 * Server Action: Get Judge Calling Sheet Data for one Competition or ALL Competitions combined
 */
export async function getJudgeCallingSheetAction(
  competitionIdOrCode: string,
  options?: {
    presentOnly?: boolean;
    eventDay?: number;
    categoryName?: string;
    sortMode?: "SCHOOL_ROTATED" | "TOKEN";
    registrationType?: "ALL" | "PRE_REGISTRATION" | "SPOT_REGISTRATION";
    registeredDate?: string; // "TODAY" | "ALL" | "YYYY-MM-DD"
  }
): Promise<{
  success: boolean;
  competition?: Competition;
  registrations: Registration[];
  groups?: JudgeCallingSheetGroup[];
  venueName: string;
  scheduledTime: string;
  totalParticipants: number;
  presentCount: number;
  absentCount: number;
  unmarkedCount: number;
  categoryCounts?: Record<string, number>;
  todayIstDate?: string;
  resolvedDateIst?: string;
}> {
  await ensureAppStateHydrated();
  const todayIst = getTodayIstDateString();
  const sortMode = options?.sortMode || "SCHOOL_ROTATED";
  const registrationType = options?.registrationType || "ALL";

  let targetDateIst = "";
  if (options?.registeredDate && options.registeredDate !== "ALL") {
    targetDateIst =
      options.registeredDate === "TODAY" ? todayIst : options.registeredDate.trim();
  }

  const allConfirmed = getRegistrations({
    status: "CONFIRMED",
    pageSize: 5000,
  }).data;
  const schedulesList = getSchedules({ limit: 100 }).schedules;
  const venues = getVenues({ limit: 100 }).venues;

  // Combined Mode across ALL competitions (skips competitions with 0 matching entries)
  if (competitionIdOrCode === "ALL_COMPETITIONS") {
    const comps = getCompetitions().filter(
      (c) => !options?.eventDay || c.event_day === options.eventDay
    );

    const groups: JudgeCallingSheetGroup[] = [];
    const combinedRegs: Registration[] = [];
    const combinedCatCounts: Record<string, number> = {};
    for (const cat of STUDENT_CATEGORIES) {
      combinedCatCounts[cat.name] = 0;
    }

    let totalPresent = 0;
    let totalAbsent = 0;
    let totalUnmarked = 0;

    for (const c of comps) {
      const built = buildCallingSheetForCompetition(c, allConfirmed, schedulesList, venues, {
        presentOnly: options?.presentOnly,
        eventDay: options?.eventDay,
        categoryName: options?.categoryName,
        sortMode,
        registrationType,
        targetDateIst,
      });

      for (const cat of STUDENT_CATEGORIES) {
        combinedCatCounts[cat.name] += built.categoryCounts[cat.name] || 0;
      }

      if (built.registrations.length > 0) {
        groups.push({
          competition: built.competition,
          registrations: built.registrations,
          venueName: built.venueName,
          scheduledTime: built.scheduledTime,
          totalParticipants: built.totalParticipants,
          presentCount: built.presentCount,
          absentCount: built.absentCount,
          unmarkedCount: built.unmarkedCount,
        });
        combinedRegs.push(...built.registrations);
        totalPresent += built.presentCount;
        totalAbsent += built.absentCount;
        totalUnmarked += built.unmarkedCount;
      }
    }

    return {
      success: true,
      registrations: combinedRegs,
      groups,
      venueName: `${groups.length} Venue${groups.length === 1 ? "" : "s"} / Stages`,
      scheduledTime: options?.eventDay ? `Day ${options.eventDay} Schedule` : "All Days Schedule",
      totalParticipants: combinedRegs.length,
      presentCount: totalPresent,
      absentCount: totalAbsent,
      unmarkedCount: totalUnmarked,
      categoryCounts: combinedCatCounts,
      todayIstDate: todayIst,
      resolvedDateIst: targetDateIst,
    };
  }

  const comp = getCompetitionById(competitionIdOrCode);
  if (!comp) {
    return {
      success: false,
      registrations: [],
      venueName: DEFAULT_FESTIVAL_VENUE,
      scheduledTime: DEFAULT_FESTIVAL_TIME,
      totalParticipants: 0,
      presentCount: 0,
      absentCount: 0,
      unmarkedCount: 0,
      categoryCounts: {},
      todayIstDate: todayIst,
      resolvedDateIst: targetDateIst,
    };
  }

  const built = buildCallingSheetForCompetition(comp, allConfirmed, schedulesList, venues, {
    presentOnly: options?.presentOnly,
    eventDay: options?.eventDay,
    categoryName: options?.categoryName,
    sortMode,
    registrationType,
    targetDateIst,
  });

  return {
    success: true,
    ...built,
    todayIstDate: todayIst,
    resolvedDateIst: targetDateIst,
  };
}

/**
 * Server Action: Mark individual registration attendance
 */
export async function markRegistrationAttendanceAction(
  registrationId: string,
  status: AttendanceStatus,
  notes?: string
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actorName = user?.full_name || "Pre-Registration Desk";

  const result = markRegistrationAttendance(registrationId, status, actorName, notes);
  if (result.success && result.data) {
    await persistAppState(["registrations"]);
    revalidatePath("/registrations/pre");
    revalidatePath("/attendance");
    revalidatePath("/reports/judge-sheets");
    return { success: true, registration: result.data };
  }
  return { success: false, error: result.error || "Failed to update attendance." };
}

/**
 * Server Action: Batch mark attendance for an entire school or list of students
 */
export async function batchMarkSchoolAttendanceAction(
  institutionId: string,
  updates: { registrationId: string; status: AttendanceStatus }[]
): Promise<{ success: boolean; count: number; error?: string }> {
  await ensureAppStateHydrated();
  const user = await getCurrentUser();
  const actorName = user?.full_name || "School Batch Desk";

  const result = batchMarkSchoolAttendance(institutionId, updates, actorName);
  if (result.success) {
    await persistAppState(["registrations"]);
    revalidatePath("/registrations/pre");
    revalidatePath("/attendance");
    revalidatePath("/reports/judge-sheets");
    return { success: true, count: result.count };
  }
  return { success: false, count: 0, error: result.error || "Failed to batch update attendance." };
}

/**
 * Server Action: Fetch present registrations for competition judges
 */
export async function getPresentRegistrationsForCompetitionAction(
  competitionIdOrCode: string,
  eventDay?: number
): Promise<{ success: boolean; registrations: Registration[] }> {
  await ensureAppStateHydrated();
  const data = getPresentRegistrationsForCompetition(competitionIdOrCode, eventDay);
  return { success: true, registrations: data };
}

export interface BatchSpotRegistrationInput {
  studentId: string;
  institutionId: string;
  branchId?: string;
  placeName?: string;
  competitionIds: string[];
  participationFormat: "INDIVIDUAL" | "GROUP";
  additionalMemberNames?: string[];
  teamName?: string;
}

/**
 * Server Action: Multi-Competition Batch Spot Registration
 * Registers the participant for multiple selected competitions simultaneously,
 * issuing continuous sequential tokens per competition in one transaction.
 */
export async function createBatchSpotRegistrationsAction(
  input: BatchSpotRegistrationInput
): Promise<{ success: boolean; registrations: Registration[]; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, registrations: [], error: "Unauthenticated. Please sign in." };
  }

  const canCreate = hasPermission(currentUser, "Registrations", "create");
  if (!canCreate) {
    return { success: false, registrations: [], error: "Unauthorized to create registrations." };
  }

  if (!input.competitionIds || input.competitionIds.length === 0) {
    return { success: false, registrations: [], error: "Please select at least one competition." };
  }

  const createdList: Registration[] = [];
  const errors: string[] = [];

  for (const compId of input.competitionIds) {
    const comp = getCompetitionById(compId);
    if (!comp) continue;

    if (input.participationFormat === "GROUP") {
      const groupRes = createGroupRegistration(
        {
          teamName: input.teamName || undefined,
          institutionId: input.institutionId,
          branchId: input.branchId,
          placeName: input.placeName,
          competitionId: comp.id,
          registrationType: "SPOT_REGISTRATION",
          eventDay: comp.event_day,
          memberStudentIds: [input.studentId],
          teamLeaderStudentId: input.studentId,
          additionalMemberNames: input.additionalMemberNames || [],
        },
        currentUser.full_name
      );

      if (groupRes.success && groupRes.data) {
        createdList.push(groupRes.data);
      } else {
        errors.push(`${comp.name_english}: ${groupRes.error || "Failed to register"}`);
      }
    } else {
      const indRes = createIndividualRegistration(
        {
          studentId: input.studentId,
          institutionId: input.institutionId,
          competitionId: comp.id,
          registrationType: "SPOT_REGISTRATION",
          eventDay: comp.event_day,
          placeName: input.placeName,
        },
        currentUser.full_name
      );

      if (indRes.success && indRes.data) {
        createdList.push(indRes.data);
      } else {
        errors.push(`${comp.name_english}: ${indRes.error || "Failed to register"}`);
      }
    }
  }

  if (createdList.length === 0) {
    return {
      success: false,
      registrations: [],
      error: errors.join("; ") || "Failed to register for selected competitions.",
    };
  }

  // Activity Log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `log-${Date.now()}`,
    user_id: currentUser.id,
    user_name: currentUser.full_name,
    action: "create",
    module: "Registrations",
    record_id: createdList[0].registration_code,
    description: `Multi-spot registration: Enrolled participant in ${createdList.length} competition(s) with tokens: ${createdList.map((r) => r.token_number).join(", ")}.`,
    created_at: new Date().toISOString(),
  });

  if (createdList.length > 0) {
    await persistAppState(["registrations"]);
  }

  revalidatePath("/registrations");
  revalidatePath("/registrations/spot");
  revalidatePath("/display/main");
  revalidatePath("/dashboard");

  return { success: true, registrations: createdList };
}
