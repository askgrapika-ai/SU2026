"use server";

import { revalidatePath } from "next/cache";
import {
  Student,
  StudentStatus,
  StudentFilterParams,
  StudentFormData,
  StudentStats,
  StudentCategory,
  ClassGrade,
} from "@/types/student";
import {
  INITIAL_STUDENTS,
  INITIAL_CLASSES,
  INITIAL_CATEGORIES,
  generateNextStudentCode,
  queryStudents,
  getStudentById,
  checkDuplicateStudent,
  getStudentStats,
  getClassesForInstitutionType,
} from "@/lib/students/store";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";
import { getCurrentUser } from "@/lib/auth/server";
import { hasPermission } from "@/lib/auth/permissions";
import { InstitutionType } from "@/types/institution";

/**
 * Server Action: Query students with filters, pagination, and sorting
 */
export async function getStudentsAction(params: StudentFilterParams) {
  return queryStudents(params);
}

/**
 * Server Action: Get single student by ID or Student Code
 */
export async function getStudentByIdAction(
  idOrCode: string
): Promise<{ success: boolean; student?: Student; error?: string }> {
  const student = getStudentById(idOrCode);
  if (!student) {
    return { success: false, error: "Student record not found." };
  }
  return { success: true, student };
}

/**
 * Server Action: Get categories and classes
 */
export async function getCategoriesAction(): Promise<StudentCategory[]> {
  return INITIAL_CATEGORIES;
}

export async function getClassesAction(institutionType?: InstitutionType): Promise<ClassGrade[]> {
  return getClassesForInstitutionType(institutionType);
}

/**
 * Server Action: Duplicate student soft check
 */
export async function checkDuplicateStudentAction(
  name: string,
  institutionId: string,
  classId: string,
  parentPhone: string,
  excludeId?: string
) {
  return checkDuplicateStudent(name, institutionId, classId, parentPhone, excludeId);
}

/**
 * Server Action: Create Student Master Record
 */
export async function createStudentAction(
  data: StudentFormData
): Promise<{ success: boolean; student?: Student; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return { success: false, error: "Unauthenticated. Please sign in to register students." };
  }

  // Permission Check: students.create
  const canCreate = hasPermission(currentUser, "Students", "create");
  if (!canCreate) {
    return { success: false, error: "Unauthorized. You lack permission to register students." };
  }

  // Validations
  if (!data.student_name || !data.student_name.trim()) {
    return { success: false, error: "Student name is required." };
  }
  if (!data.institution_id) {
    return { success: false, error: "Institution must be selected from the master database." };
  }
  if (!data.class_id) {
    return { success: false, error: "Class / Grade must be selected." };
  }
  if (!data.parent_phone || !data.parent_phone.trim()) {
    return { success: false, error: "Parent phone number is required." };
  }
  if (!data.institution_contact_number || !data.institution_contact_number.trim()) {
    return { success: false, error: "Institution contact number is required." };
  }

  // Validate Institution
  const institution = INITIAL_INSTITUTIONS.find((i) => i.id === data.institution_id);
  if (!institution) {
    return { success: false, error: "Selected institution not found in database." };
  }

  // Validate Branch if provided
  let branchName: string | null = null;
  let branchCode: string | null = null;
  if (data.branch_id) {
    const branch = INITIAL_BRANCHES.find((b) => b.id === data.branch_id);
    if (!branch) {
      return { success: false, error: "Selected branch not found." };
    }
    if (branch.institution_id !== institution.id) {
      return { success: false, error: "Selected branch does not belong to the chosen institution." };
    }
    branchName = branch.branch_name;
    branchCode = branch.branch_code;
  }

  // Validate Class & Category Mapping
  const targetClass = INITIAL_CLASSES.find((c) => c.id === data.class_id);
  if (!targetClass) {
    return { success: false, error: "Selected class is invalid." };
  }
  if (targetClass.institution_type !== institution.institution_type) {
    return {
      success: false,
      error: `Class "${targetClass.class_name}" is only valid for ${targetClass.institution_type.toLowerCase()}s, but "${institution.institution_name}" is a ${institution.institution_type.toLowerCase()}.`,
    };
  }

  const category = INITIAL_CATEGORIES.find((cat) => cat.id === targetClass.category_id);
  if (!category) {
    return { success: false, error: "Category mapping could not be determined for this class." };
  }

  const studentId = `stu-uuid-${Date.now()}`;
  const studentCode = generateNextStudentCode();
  const now = new Date().toISOString();

  const newStudent: Student = {
    id: studentId,
    student_code: studentCode,
    student_name: data.student_name.trim(),
    institution_id: institution.id,
    institution_name: institution.institution_name,
    institution_code: institution.institution_code,
    institution_type: institution.institution_type,
    branch_id: data.branch_id || null,
    branch_name: branchName,
    branch_code: branchCode,
    class_id: targetClass.id,
    class_name: targetClass.class_name,
    section: data.section?.trim() || null,
    category_id: category.id,
    category_code: category.category_code,
    category_name: category.category_name,
    parent_guardian_name: data.parent_guardian_name?.trim() || null,
    parent_phone: data.parent_phone.trim(),
    institution_contact_number: data.institution_contact_number.trim(),
    email: data.email?.trim() || null,
    date_of_birth: data.date_of_birth || null,
    gender: data.gender || null,
    student_status: data.student_status || "ACTIVE",
    created_at: now,
    updated_at: now,
    created_by: currentUser.id,
    updated_by: currentUser.id,
  };

  INITIAL_STUDENTS.unshift(newStudent);

  // Audit activity log
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: "Student Created",
    module: "Students",
    record_id: studentCode,
    description: `Enrolled master student ${newStudent.student_name} (${studentCode}) in ${newStudent.class_name} (${newStudent.category_name}) from ${newStudent.institution_name}`,
    created_at: now,
  });

  revalidatePath("/students");
  revalidatePath("/students/reports");
  revalidatePath("/dashboard");

  return { success: true, student: newStudent };
}

/**
 * Server Action: Update Student Record
 * Guarantees Student ID is permanently immutable. Recalculates category if class changes.
 */
export async function updateStudentAction(
  id: string,
  data: Partial<StudentFormData>
): Promise<{ success: boolean; student?: Student; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, error: "Unauthenticated." };

  const canEdit = hasPermission(currentUser, "Students", "edit");
  if (!canEdit) return { success: false, error: "Unauthorized to edit student records." };

  const target = INITIAL_STUDENTS.find((s) => s.id === id || s.student_code === id);
  if (!target) return { success: false, error: "Student not found." };

  let institutionChanged = false;
  let classChanged = false;

  // Handle Institution Change
  if (data.institution_id && data.institution_id !== target.institution_id) {
    const institution = INITIAL_INSTITUTIONS.find((i) => i.id === data.institution_id);
    if (!institution) return { success: false, error: "Selected institution not found." };
    target.institution_id = institution.id;
    target.institution_name = institution.institution_name;
    target.institution_code = institution.institution_code;
    target.institution_type = institution.institution_type;
    target.branch_id = null;
    target.branch_name = null;
    target.branch_code = null;
    institutionChanged = true;
  }

  // Handle Branch Change
  if (data.branch_id !== undefined) {
    if (data.branch_id) {
      const branch = INITIAL_BRANCHES.find((b) => b.id === data.branch_id);
      if (!branch || branch.institution_id !== target.institution_id) {
        return { success: false, error: "Branch is invalid or does not belong to chosen institution." };
      }
      target.branch_id = branch.id;
      target.branch_name = branch.branch_name;
      target.branch_code = branch.branch_code;
    } else {
      target.branch_id = null;
      target.branch_name = null;
      target.branch_code = null;
    }
  }

  // Handle Class Change
  if (data.class_id && data.class_id !== target.class_id) {
    const newClass = INITIAL_CLASSES.find((c) => c.id === data.class_id);
    if (!newClass) return { success: false, error: "Selected class is invalid." };
    if (newClass.institution_type !== target.institution_type) {
      return {
        success: false,
        error: `Class "${newClass.class_name}" is incompatible with institution type ${target.institution_type}.`,
      };
    }
    const newCategory = INITIAL_CATEGORIES.find((cat) => cat.id === newClass.category_id);
    if (!newCategory) return { success: false, error: "Category mapping error." };

    target.class_id = newClass.id;
    target.class_name = newClass.class_name;
    target.category_id = newCategory.id;
    target.category_code = newCategory.category_code;
    target.category_name = newCategory.category_name;
    classChanged = true;
  }

  // Other Details
  if (data.student_name) target.student_name = data.student_name.trim();
  if (data.section !== undefined) target.section = data.section?.trim() || null;
  if (data.parent_guardian_name !== undefined) target.parent_guardian_name = data.parent_guardian_name?.trim() || null;
  if (data.parent_phone) target.parent_phone = data.parent_phone.trim();
  if (data.institution_contact_number) target.institution_contact_number = data.institution_contact_number.trim();
  if (data.email !== undefined) target.email = data.email?.trim() || null;
  if (data.date_of_birth !== undefined) target.date_of_birth = data.date_of_birth || null;
  if (data.gender !== undefined) target.gender = data.gender || null;

  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  // Log activity
  const actionName = institutionChanged
    ? "Student Institution Changed"
    : classChanged
    ? "Student Class Changed"
    : "Student Updated";

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: actionName,
    module: "Students",
    record_id: target.student_code,
    description: `Updated student record for ${target.student_name} (${target.student_code}): ${target.class_name} (${target.category_name})`,
    created_at: target.updated_at,
  });

  revalidatePath("/students");
  revalidatePath(`/students/${target.id}`);
  revalidatePath("/students/reports");

  return { success: true, student: target };
}

/**
 * Server Action: Toggle Student Status (ACTIVE / INACTIVE)
 * Preserves historical registrations; avoids physical deletion.
 */
export async function toggleStudentStatusAction(
  id: string,
  newStatus: StudentStatus
): Promise<{ success: boolean; error?: string }> {
  const currentUser = await getCurrentUser();
  if (!currentUser) return { success: false, error: "Unauthenticated." };

  const canEdit =
    hasPermission(currentUser, "Students", "edit") ||
    hasPermission(currentUser, "Students", "delete");
  if (!canEdit) return { success: false, error: "Unauthorized to change student status." };

  const target = INITIAL_STUDENTS.find((s) => s.id === id || s.student_code === id);
  if (!target) return { success: false, error: "Student not found." };

  target.student_status = newStatus;
  target.updated_at = new Date().toISOString();
  target.updated_by = currentUser.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: currentUser.id,
    user_name: `${currentUser.full_name} (${currentUser.role_display_name})`,
    action: newStatus === "ACTIVE" ? "Student Activated" : "Student Deactivated",
    module: "Students",
    record_id: target.student_code,
    description: `Status changed to ${newStatus} for student ${target.student_name} (${target.student_code})`,
    created_at: target.updated_at,
  });

  revalidatePath("/students");
  revalidatePath(`/students/${target.id}`);
  revalidatePath("/students/reports");

  return { success: true };
}

/**
 * Server Action: Aggregate Student Reports Data
 */
export async function getStudentReportsDataAction(): Promise<StudentStats> {
  return getStudentStats();
}
