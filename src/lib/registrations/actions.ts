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
} from "@/lib/registrations/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

/**
 * Server Action: Query registrations with filters, pagination, and sorting
 */
export async function getRegistrationsAction(params: RegistrationFilterParams) {
  return getRegistrations(params);
}

/**
 * Server Action: Get single registration by ID or Registration Code
 */
export async function getRegistrationByIdAction(
  idOrCode: string
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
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
  return checkDuplicateRegistration(params);
}

/**
 * Server Action: Create Individual Registration (Pre-Registration or Spot)
 */
export async function createIndividualRegistrationAction(
  input: IndividualRegistrationInput
): Promise<{ success: boolean; registration?: Registration; error?: string }> {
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
  return getRegistrationStats();
}

/**
 * Server Action: Validate raw rows from uploaded Excel file
 */
export async function validateExcelImportAction(
  rawRows: Array<Record<string, any>>
): Promise<ExcelImportValidationResult> {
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
}> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      success: false,
      importedCount: 0,
      failedCount: 0,
      createdRegistrationCodes: [],
      error: "Unauthenticated.",
    };
  }

  const canImport = hasPermission(currentUser, "Registrations", "import");
  if (!canImport) {
    return {
      success: false,
      importedCount: 0,
      failedCount: 0,
      createdRegistrationCodes: [],
      error: "Unauthorized. You lack permission to import registrations.",
    };
  }

  let importedCount = 0;
  let failedCount = 0;
  const createdRegistrationCodes: string[] = [];

  for (const row of validRows) {
    // Only import rows that are VALID or have a matched student
    if (row.status === "VALID" || row.status === "EXISTING_STUDENT") {
      // Find or create student, then create individual registration
      if (row.matchedStudentId && row.matchedInstitutionId && row.matchedCompetitionId) {
        const result = createIndividualRegistration(
          {
            registrationType: row.registrationType as any,
            eventDay: 1,
            competitionId: row.matchedCompetitionId,
            institutionId: row.matchedInstitutionId,
            branchId: null,
            studentId: row.matchedStudentId,
          },
          currentUser.full_name
        );

        if (result.success && result.data) {
          importedCount += 1;
          createdRegistrationCodes.push(result.data.registration_code);
        } else {
          failedCount += 1;
        }
      } else {
        failedCount += 1;
      }
    } else {
      failedCount += 1;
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
    description: `Bulk Excel Import completed: ${importedCount} registrations created successfully, ${failedCount} skipped or failed.`,
    created_at: new Date().toISOString(),
  });

  revalidatePath("/registrations");
  revalidatePath("/registrations/reports");

  return {
    success: true,
    importedCount,
    failedCount,
    createdRegistrationCodes,
  };
}

/**
 * Server Action: Get Judge Calling Sheet Data for a Competition
 */
export async function getJudgeCallingSheetAction(
  competitionIdOrCode: string
): Promise<{
  success: boolean;
  competition?: Competition;
  registrations: Registration[];
  venueName: string;
  scheduledTime: string;
  totalParticipants: number;
}> {
  const comp = getCompetitionById(competitionIdOrCode);
  if (!comp) {
    return {
      success: false,
      registrations: [],
      venueName: "Joyru",
      scheduledTime: "10:00 AM",
      totalParticipants: 0,
    };
  }

  // Get all confirmed registrations for this competition
  const allRegs = getRegistrations({
    competitionId: comp.id,
    status: "CONFIRMED",
    pageSize: 500,
  }).data;

  const matching = allRegs.filter(
    (r) => r.competition_code === comp.competition_code || r.competition_id === comp.id
  );

  return {
    success: true,
    competition: comp,
    registrations: matching,
    venueName: "Joyru",
    scheduledTime: "10:00 AM",
    totalParticipants: matching.length,
  };
}
