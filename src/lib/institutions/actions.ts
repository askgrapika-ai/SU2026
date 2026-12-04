"use server";

import { revalidatePath } from "next/cache";
import {
  Institution,
  InstitutionBranch,
  InstitutionStatus,
  InstitutionWithBranches,
  InstitutionFilterParams,
  BranchFilterParams,
  InstitutionFormData,
  BranchFormData,
  InstitutionStats,
} from "@/types/institution";
import {
  INITIAL_INSTITUTIONS,
  INITIAL_BRANCHES,
  generateNextInstitutionCode,
  generateNextBranchCode,
  queryInstitutions,
  getInstitutionById,
  queryBranches,
  getInstitutionStats,
} from "@/lib/institutions/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { ensureAppStateHydrated, persistAppState } from "@/lib/persistence/state-sync";

/**
 * Server Action: Query institutions with filters, sorting, and pagination
 */
export async function getInstitutionsAction(params: InstitutionFilterParams): Promise<{
  institutions: InstitutionWithBranches[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  await ensureAppStateHydrated();
  return queryInstitutions(params);
}

/**
 * Server Action: Get single institution by ID or Code with attached branches
 */
export async function getInstitutionByIdAction(
  idOrCode: string
): Promise<{ success: boolean; institution?: InstitutionWithBranches; error?: string }> {
  await ensureAppStateHydrated();
  const institution = getInstitutionById(idOrCode);
  if (!institution) {
    return { success: false, error: "Institution record not found." };
  }
  return { success: true, institution };
}

/**
 * Server Action: Check for potential duplicate institutions (soft warning)
 */
export async function checkDuplicateInstitutionAction(
  name: string,
  contactNumber: string,
  city: string,
  excludeId?: string
): Promise<{ hasWarning: boolean; warning?: string }> {
  const cleanName = name.trim().toLowerCase();
  const cleanContact = contactNumber.trim();
  const cleanCity = city.trim().toLowerCase();

  const match = INITIAL_INSTITUTIONS.find((i) => {
    if (excludeId && i.id === excludeId) return false;
    const sameName = i.institution_name.toLowerCase().trim() === cleanName;
    const sameContact = i.contact_number.trim() === cleanContact;
    const sameCity = i.city.toLowerCase().trim() === cleanCity;
    return (sameName && sameCity) || (sameContact && cleanContact.length > 5);
  });

  if (match) {
    return {
      hasWarning: true,
      warning: `A similar institution "${match.institution_name}" (${match.institution_code}) in ${match.city} is already registered with contact ${match.contact_number}. Please verify before proceeding.`,
    };
  }

  return { hasWarning: false };
}

/**
 * Server Action: Create a new Institution
 */
export async function createInstitutionAction(
  data: InstitutionFormData
): Promise<{ success: boolean; institution?: InstitutionWithBranches; error?: string }> {
  await ensureAppStateHydrated();
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to create institutions." };
  }

  // Permission Check: institutions.create
  const canCreate = hasPermission(currentUser, "Institutions", "create");
  if (!canCreate) {
    return { success: false, error: "Unauthorized. You lack permission to create institutions." };
  }

  // Required Field Validations
  if (!data.institution_name || !data.institution_name.trim()) {
    return { success: false, error: "Institution name is required." };
  }
  if (!data.institution_type || !["SCHOOL", "COLLEGE"].includes(data.institution_type)) {
    return { success: false, error: "Valid institution type (School or College) is required." };
  }
  if (!data.contact_number || !data.contact_number.trim()) {
    return { success: false, error: "Contact number is required." };
  }
  if (!data.city || !data.city.trim()) {
    return { success: false, error: "City is required." };
  }
  if (!data.district || !data.district.trim()) {
    return { success: false, error: "District is required." };
  }

  const institutionId = `ins-uuid-${Date.now()}`;
  const institutionCode = generateNextInstitutionCode();
  const now = new Date().toISOString();

  const newInstitution: Institution = {
    id: institutionId,
    institution_code: institutionCode,
    institution_name: data.institution_name.trim(),
    institution_type: data.institution_type,
    address: data.address?.trim() || null,
    city: data.city.trim(),
    district: data.district.trim(),
    state: data.state?.trim() || "Andhra Pradesh",
    pincode: data.pincode?.trim() || null,
    contact_number: data.contact_number.trim(),
    email: data.email?.trim() || null,
    principal_name: data.principal_name?.trim() || null,
    teacher_coordinator_name: data.teacher_coordinator_name?.trim() || null,
    teacher_coordinator_contact: data.teacher_coordinator_contact?.trim() || null,
    has_multiple_branches: Boolean(data.initialBranches && data.initialBranches.length > 0),
    institution_status: data.institution_status || "ACTIVE",
    created_at: now,
    updated_at: now,
    created_by: currentUser.id,
    updated_by: currentUser.id,
  };

  INITIAL_INSTITUTIONS.unshift(newInstitution);
  await persistAppState(["institutions"]);

  // Create initial branches if provided
  const createdBranches: InstitutionBranch[] = [];
  if (data.initialBranches && data.initialBranches.length > 0) {
    for (const b of data.initialBranches) {
      if (b.branch_name && b.branch_name.trim()) {
        const branchCode = generateNextBranchCode();
        const newBranch: InstitutionBranch = {
          id: `brn-uuid-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          branch_code: branchCode,
          institution_id: institutionId,
          institution_name: newInstitution.institution_name,
          branch_name: b.branch_name.trim(),
          branch_address: null,
          city: b.city.trim() || newInstitution.city,
          district: b.district.trim() || newInstitution.district,
          state: newInstitution.state,
          pincode: null,
          contact_number: b.contact_number?.trim() || null,
          email: null,
          branch_head_name: b.branch_head_name?.trim() || null,
          branch_status: "ACTIVE",
          created_at: now,
          updated_at: now,
          created_by: currentUser.id,
        };
        INITIAL_BRANCHES.push(newBranch);
        createdBranches.push(newBranch);
      }
    }
  }

  // Audit activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "Institution Created",
    module: "Institutions",
    record_id: institutionCode,
    description: `Created new ${newInstitution.institution_type.toLowerCase()}: ${newInstitution.institution_name} (${institutionCode}) in ${newInstitution.city}`,
    created_at: now,
  });

  revalidatePath("/institutions");
  revalidatePath("/institutions/schools");
  revalidatePath("/institutions/colleges");
  revalidatePath("/institutions/reports");

  return {
    success: true,
    institution: {
      ...newInstitution,
      branches: createdBranches,
      branch_count: createdBranches.length,
    },
  };
}

/**
 * Server Action: Update Institution details (guarantees Code is immutable)
 */
export async function updateInstitutionAction(
  id: string,
  data: Partial<InstitutionFormData>
): Promise<{ success: boolean; institution?: InstitutionWithBranches; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to edit institutions." };
  }

  // Permission Check: institutions.edit
  const canEdit = hasPermission(currentUser, "Institutions", "edit");
  if (!canEdit) {
    return { success: false, error: "Unauthorized. You lack permission to edit institutions." };
  }

  const target = INITIAL_INSTITUTIONS.find((i) => i.id === id || i.institution_code === id);
  if (!target) {
    return { success: false, error: "Institution record not found." };
  }

  // Preserve Institution Code and Created At immutably
  if (data.institution_name) target.institution_name = data.institution_name.trim();
  if (data.institution_type) target.institution_type = data.institution_type;
  if (data.address !== undefined) target.address = data.address?.trim() || null;
  if (data.city) target.city = data.city.trim();
  if (data.district) target.district = data.district.trim();
  if (data.state) target.state = data.state.trim();
  if (data.pincode !== undefined) target.pincode = data.pincode?.trim() || null;
  if (data.contact_number) target.contact_number = data.contact_number.trim();
  if (data.email !== undefined) target.email = data.email?.trim() || null;
  if (data.principal_name !== undefined) target.principal_name = data.principal_name?.trim() || null;
  if (data.teacher_coordinator_name !== undefined)
    target.teacher_coordinator_name = data.teacher_coordinator_name?.trim() || null;
  if (data.teacher_coordinator_contact !== undefined)
    target.teacher_coordinator_contact = data.teacher_coordinator_contact?.trim() || null;

  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  // Also update parent name on existing branches for display consistency
  for (const b of INITIAL_BRANCHES) {
    if (b.institution_id === target.id) {
      b.institution_name = target.institution_name;
    }
  }

  // Audit activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "Institution Updated",
    module: "Institutions",
    record_id: target.institution_code,
    description: `Updated profile details for ${target.institution_name} (${target.institution_code})`,
    created_at: target.updated_at,
  });

  revalidatePath("/institutions");
  revalidatePath(`/institutions/${target.id}`);
  revalidatePath(`/institutions/${target.institution_code}`);
  revalidatePath("/institutions/schools");
  revalidatePath("/institutions/colleges");
  revalidatePath("/institutions/reports");

  const branches = INITIAL_BRANCHES.filter((b) => b.institution_id === target.id);
  return {
    success: true,
    institution: {
      ...target,
      branches,
      branch_count: branches.length,
    },
  };
}

/**
 * Server Action: Toggle Institution Status (ACTIVE / INACTIVE)
 * Preserves all historical records without physical deletion.
 */
export async function toggleInstitutionStatusAction(
  id: string,
  newStatus: InstitutionStatus
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated." };
  }

  // Permission Check: institutions.edit or institutions.delete
  const canEdit =
    hasPermission(currentUser, "Institutions", "edit") ||
    hasPermission(currentUser, "Institutions", "delete");
  if (!canEdit) {
    return { success: false, error: "Unauthorized to change institution status." };
  }

  const target = INITIAL_INSTITUTIONS.find((i) => i.id === id || i.institution_code === id);
  if (!target) {
    return { success: false, error: "Institution record not found." };
  }

  target.institution_status = newStatus;
  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: newStatus === "ACTIVE" ? "Institution Activated" : "Institution Deactivated",
    module: "Institutions",
    record_id: target.institution_code,
    description: `Status changed to ${newStatus} for ${target.institution_name} (${target.institution_code})`,
    created_at: target.updated_at,
  });

  revalidatePath("/institutions");
  revalidatePath(`/institutions/${target.id}`);
  revalidatePath("/institutions/schools");
  revalidatePath("/institutions/colleges");
  revalidatePath("/institutions/reports");

  return { success: true };
}

/**
 * Server Action: Query branches
 */
export async function getBranchesAction(params: BranchFilterParams) {
  return queryBranches(params);
}

/**
 * Server Action: Create a Branch under an Institution
 */
export async function createBranchAction(
  institutionId: string,
  data: BranchFormData
): Promise<{ success: boolean; branch?: InstitutionBranch; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated." };
  }

  const canCreate =
    hasPermission(currentUser, "Institutions", "create") ||
    hasPermission(currentUser, "Institutions", "edit");
  if (!canCreate) {
    return { success: false, error: "Unauthorized to add branches." };
  }

  const parent = INITIAL_INSTITUTIONS.find(
    (i) => i.id === institutionId || i.institution_code === institutionId
  );
  if (!parent) {
    return { success: false, error: "Parent institution not found." };
  }

  if (!data.branch_name || !data.branch_name.trim()) {
    return { success: false, error: "Branch name is required." };
  }

  const branchCode = generateNextBranchCode();
  const now = new Date().toISOString();

  const newBranch: InstitutionBranch = {
    id: `brn-uuid-${Date.now()}`,
    branch_code: branchCode,
    institution_id: parent.id,
    institution_name: parent.institution_name,
    branch_name: data.branch_name.trim(),
    branch_address: data.branch_address?.trim() || null,
    city: data.city?.trim() || parent.city,
    district: data.district?.trim() || parent.district,
    state: data.state?.trim() || parent.state,
    pincode: data.pincode?.trim() || null,
    contact_number: data.contact_number?.trim() || null,
    email: data.email?.trim() || null,
    branch_head_name: data.branch_head_name?.trim() || null,
    branch_status: data.branch_status || "ACTIVE",
    created_at: now,
    updated_at: now,
    created_by: currentUser.id,
    updated_by: currentUser.id,
  };

  INITIAL_BRANCHES.push(newBranch);
  parent.has_multiple_branches = true;
  parent.updated_at = now;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "Branch Created",
    module: "Institutions",
    record_id: branchCode,
    description: `Added branch "${newBranch.branch_name}" (${branchCode}) under ${parent.institution_name}`,
    created_at: now,
  });

  revalidatePath("/institutions/branches");
  revalidatePath(`/institutions/${parent.id}`);
  revalidatePath("/institutions");

  return { success: true, branch: newBranch };
}

/**
 * Server Action: Update Branch details
 */
export async function updateBranchAction(
  branchId: string,
  data: Partial<BranchFormData>
): Promise<{ success: boolean; branch?: InstitutionBranch; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, error: "Unauthenticated." };

  const canEdit =
    hasPermission(currentUser, "Institutions", "edit") ||
    hasPermission(currentUser, "Institutions", "create");
  if (!canEdit) return { success: false, error: "Unauthorized." };

  const target = INITIAL_BRANCHES.find((b) => b.id === branchId || b.branch_code === branchId);
  if (!target) return { success: false, error: "Branch not found." };

  if (data.branch_name) target.branch_name = data.branch_name.trim();
  if (data.branch_address !== undefined) target.branch_address = data.branch_address?.trim() || null;
  if (data.city) target.city = data.city.trim();
  if (data.district) target.district = data.district.trim();
  if (data.state) target.state = data.state.trim();
  if (data.pincode !== undefined) target.pincode = data.pincode?.trim() || null;
  if (data.contact_number !== undefined) target.contact_number = data.contact_number?.trim() || null;
  if (data.email !== undefined) target.email = data.email?.trim() || null;
  if (data.branch_head_name !== undefined) target.branch_head_name = data.branch_head_name?.trim() || null;

  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "Branch Updated",
    module: "Institutions",
    record_id: target.branch_code,
    description: `Updated branch details for ${target.branch_name} (${target.branch_code})`,
    created_at: target.updated_at,
  });

  revalidatePath("/institutions/branches");
  revalidatePath(`/institutions/${target.institution_id}`);

  return { success: true, branch: target };
}

/**
 * Server Action: Toggle Branch Status (ACTIVE / INACTIVE)
 */
export async function toggleBranchStatusAction(
  branchId: string,
  newStatus: InstitutionStatus
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, error: "Unauthenticated." };

  const canEdit =
    hasPermission(currentUser, "Institutions", "edit") ||
    hasPermission(currentUser, "Institutions", "delete");
  if (!canEdit) return { success: false, error: "Unauthorized." };

  const target = INITIAL_BRANCHES.find((b) => b.id === branchId || b.branch_code === branchId);
  if (!target) return { success: false, error: "Branch not found." };

  target.branch_status = newStatus;
  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  // Re-synchronize has_multiple_branches on parent
  const parent = INITIAL_INSTITUTIONS.find((i) => i.id === target.institution_id);
  if (parent) {
    const activeBranches = INITIAL_BRANCHES.filter(
      (b) => b.institution_id === parent.id && b.branch_status === "ACTIVE"
    );
    parent.has_multiple_branches = activeBranches.length > 0;
  }

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: newStatus === "ACTIVE" ? "Branch Activated" : "Branch Deactivated",
    module: "Institutions",
    record_id: target.branch_code,
    description: `Status changed to ${newStatus} for branch ${target.branch_name} (${target.branch_code})`,
    created_at: target.updated_at,
  });

  revalidatePath("/institutions/branches");
  if (parent) {
    revalidatePath(`/institutions/${parent.id}`);
  }

  return { success: true };
}

/**
 * Server Action: Fetch Aggregate Reports Data
 */
export async function getInstitutionReportsDataAction(): Promise<InstitutionStats> {
  return getInstitutionStats();
}
