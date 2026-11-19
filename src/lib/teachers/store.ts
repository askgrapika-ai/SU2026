/**
 * In-Memory Teacher Store & Database Simulation for Bharatiya Samskruti Utsav 2026
 * Module: Phase 6 — Teacher Management
 */

import {
  Teacher,
  TeacherStudentAssignment,
  TeacherCompetitionAssignment,
  TeacherVenueAssignment,
  TeacherFilterParams,
  CreateTeacherInput,
  UpdateTeacherInput,
  TeacherStatus,
  TeacherReportsData,
  StudentAssignmentType,
  CompetitionAssignmentType,
} from "@/types/teacher";
import { Competition } from "@/types/registration";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";
import { INITIAL_STUDENTS } from "@/lib/students/store";
import { INITIAL_COMPETITIONS } from "@/lib/registrations/store";
import { INITIAL_ACTIVITY_LOGS } from "@/lib/auth/store";

// Sequence counter starting at 13 since 12 initial teachers are seeded
let nextTeacherNumber = 1;

export function generateTeacherCode(): string {
  const code = `TCH-2026-${String(nextTeacherNumber).padStart(5, "0")}`;
  nextTeacherNumber += 1;
  return code;
}

// 12 Realistic Initial Teachers Seed Data
export const INITIAL_TEACHERS: Teacher[] = [];
export const INITIAL_TEACHER_STUDENT_ASSIGNMENTS: TeacherStudentAssignment[] = [];
export const INITIAL_TEACHER_COMPETITION_ASSIGNMENTS: TeacherCompetitionAssignment[] = [];
export const INITIAL_TEACHER_VENUE_ASSIGNMENTS: TeacherVenueAssignment[] = [];

// In-Memory Mutables
const teachers: Teacher[] = [...INITIAL_TEACHERS];
const teacherStudentAssignments: TeacherStudentAssignment[] = [...INITIAL_TEACHER_STUDENT_ASSIGNMENTS];
const teacherCompetitionAssignments: TeacherCompetitionAssignment[] = [...INITIAL_TEACHER_COMPETITION_ASSIGNMENTS];
const teacherVenueAssignments: TeacherVenueAssignment[] = [...INITIAL_TEACHER_VENUE_ASSIGNMENTS];

/**
 * Enriches a teacher record with live assignment counts
 */
function enrichTeacher(teacher: Teacher): Teacher {
  const activeStudentAssignments = teacherStudentAssignments.filter(
    (a) => a.teacher_id === teacher.id && a.status === "ACTIVE"
  );
  const activeCompetitionAssignments = teacherCompetitionAssignments.filter(
    (a) => a.teacher_id === teacher.id && a.status === "ACTIVE"
  );

  return {
    ...teacher,
    assigned_students_count: activeStudentAssignments.length,
    assigned_competitions_count: activeCompetitionAssignments.length,
  };
}

/**
 * Filter, search, and paginate teachers
 */
export function getTeachers(params: TeacherFilterParams = {}): {
  teachers: Teacher[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    institution_type = "ALL",
    institution_id,
    branch_id,
    designation,
    teacher_status = "ALL",
    assigned_student_id,
    assigned_competition_id,
    page = 1,
    limit = 10,
    sort_by = "teacher_code",
    sort_direction = "asc",
  } = params;

  let filtered = teachers.map(enrichTeacher);

  // Status Filter
  if (teacher_status && teacher_status !== "ALL") {
    filtered = filtered.filter((t) => t.teacher_status === teacher_status);
  }

  // Institution Type Filter
  if (institution_type && institution_type !== "ALL") {
    filtered = filtered.filter((t) => t.institution_type === institution_type);
  }

  // Specific Institution Filter
  if (institution_id) {
    filtered = filtered.filter((t) => t.institution_id === institution_id);
  }

  // Specific Branch Filter
  if (branch_id) {
    filtered = filtered.filter((t) => t.branch_id === branch_id);
  }

  // Designation Filter
  if (designation) {
    filtered = filtered.filter((t) =>
      t.designation.toLowerCase().includes(designation.toLowerCase())
    );
  }

  // Filter by Assigned Student
  if (assigned_student_id) {
    const matchingTeacherIds = new Set(
      teacherStudentAssignments
        .filter((a) => a.student_id === assigned_student_id && a.status === "ACTIVE")
        .map((a) => a.teacher_id)
    );
    filtered = filtered.filter((t) => matchingTeacherIds.has(t.id));
  }

  // Filter by Assigned Competition
  if (assigned_competition_id) {
    const matchingTeacherIds = new Set(
      teacherCompetitionAssignments
        .filter((a) => a.competition_id === assigned_competition_id && a.status === "ACTIVE")
        .map((a) => a.teacher_id)
    );
    filtered = filtered.filter((t) => matchingTeacherIds.has(t.id));
  }

  // Multi-Field Search Query
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    filtered = filtered.filter((t) => {
      const matchCode = t.teacher_code.toLowerCase().includes(q);
      const matchName = t.teacher_name.toLowerCase().includes(q);
      const matchInstitution = t.institution_name.toLowerCase().includes(q);
      const matchBranch = t.branch_name ? t.branch_name.toLowerCase().includes(q) : false;
      const matchContact = t.contact_number.includes(q);
      const matchEmail = t.email ? t.email.toLowerCase().includes(q) : false;
      const matchDesignation = t.designation.toLowerCase().includes(q);
      const matchDepartment = t.department ? t.department.toLowerCase().includes(q) : false;
      return (
        matchCode ||
        matchName ||
        matchInstitution ||
        matchBranch ||
        matchContact ||
        matchEmail ||
        matchDesignation ||
        matchDepartment
      );
    });
  }

  // Sorting
  filtered.sort((a, b) => {
    let fieldA: string | number = a.teacher_code;
    let fieldB: string | number = b.teacher_code;

    if (sort_by === "teacher_name") {
      fieldA = a.teacher_name.toLowerCase();
      fieldB = b.teacher_name.toLowerCase();
    } else if (sort_by === "institution_name") {
      fieldA = a.institution_name.toLowerCase();
      fieldB = b.institution_name.toLowerCase();
    } else if (sort_by === "created_at") {
      fieldA = new Date(a.created_at).getTime();
      fieldB = new Date(b.created_at).getTime();
    }

    if (fieldA < fieldB) return sort_direction === "asc" ? -1 : 1;
    if (fieldA > fieldB) return sort_direction === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIndex = (page - 1) * limit;
  const paginated = filtered.slice(startIndex, startIndex + limit);

  return {
    teachers: paginated,
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Retrieve a single teacher profile with complete student and competition assignment dossiers
 */
export function getTeacherById(id: string): {
  teacher: Teacher | null;
  studentAssignments: TeacherStudentAssignment[];
  competitionAssignments: TeacherCompetitionAssignment[];
  venueAssignments: TeacherVenueAssignment[];
} {
  const rawTeacher = teachers.find((t) => t.id === id || t.teacher_code === id);
  if (!rawTeacher) {
    return {
      teacher: null,
      studentAssignments: [],
      competitionAssignments: [],
      venueAssignments: [],
    };
  }

  const teacher = enrichTeacher(rawTeacher);

  const studentAssignments = teacherStudentAssignments.filter(
    (a) => a.teacher_id === teacher.id
  );

  const competitionAssignments = teacherCompetitionAssignments.filter(
    (a) => a.teacher_id === teacher.id
  );

  const venueAssignments = teacherVenueAssignments.filter(
    (a) => a.teacher_id === teacher.id
  );

  return {
    teacher,
    studentAssignments,
    competitionAssignments,
    venueAssignments,
  };
}

/**
 * Create a new teacher profile
 */
export function createTeacher(
  input: CreateTeacherInput,
  actor: { id: string; name: string }
): { success: boolean; teacher?: Teacher; error?: string } {
  // 1. Mandatory validation
  if (!input.teacher_name || !input.teacher_name.trim()) {
    return { success: false, error: "Teacher Name is required." };
  }
  if (!input.institution_id) {
    return { success: false, error: "Associated Institution is required." };
  }
  if (!input.contact_number || !input.contact_number.trim()) {
    return { success: false, error: "Primary Contact Number is required." };
  }
  if (!input.designation || !input.designation.trim()) {
    return { success: false, error: "Teacher Designation is required." };
  }

  // 2. Validate Institution exists
  const institution = INITIAL_INSTITUTIONS.find((i) => i.id === input.institution_id);
  if (!institution) {
    return { success: false, error: "Selected institution not found in database." };
  }

  // 3. Validate Branch ownership if branch provided
  let branchName: string | null = null;
  if (input.branch_id) {
    const branch = INITIAL_BRANCHES.find(
      (b) => b.id === input.branch_id && b.institution_id === input.institution_id
    );
    if (!branch) {
      return {
        success: false,
        error: "Selected branch does not belong to the selected institution.",
      };
    }
    branchName = branch.branch_name;
  }

  // 4. Generate unique atomic Teacher ID
  const teacher_code = generateTeacherCode();
  const newId = `tch-uuid-${Date.now()}`;
  const now = new Date().toISOString();

  const newTeacher: Teacher = {
    id: newId,
    teacher_code,
    teacher_name: input.teacher_name.trim(),
    institution_id: institution.id,
    institution_code: institution.institution_code,
    institution_name: institution.institution_name,
    institution_type: institution.institution_type,
    branch_id: input.branch_id || null,
    branch_name: branchName,
    designation: input.designation.trim(),
    department: input.department ? input.department.trim() : null,
    contact_number: String(input.contact_number).trim(),
    alternate_contact_number: input.alternate_contact_number
      ? String(input.alternate_contact_number).trim()
      : null,
    email: input.email ? input.email.trim() : null,
    teacher_status: "ACTIVE",
    notes: input.notes ? input.notes.trim() : null,
    created_at: now,
    updated_at: now,
    created_by: actor.id,
  };

  teachers.unshift(newTeacher);

  // 5. Activity Logging
  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Teachers",
    description: `Created teacher profile ${newTeacher.teacher_name} (${teacher_code}) for ${institution.institution_name}`,
    record_id: newTeacher.id,
    created_at: now,
  });

  return { success: true, teacher: enrichTeacher(newTeacher) };
}

/**
 * Update an existing teacher profile (Teacher ID remains permanently unchanged)
 */
export function updateTeacher(
  id: string,
  input: UpdateTeacherInput,
  actor: { id: string; name: string }
): { success: boolean; teacher?: Teacher; error?: string } {
  const index = teachers.findIndex((t) => t.id === id || t.teacher_code === id);
  if (index === -1) {
    return { success: false, error: "Teacher record not found." };
  }

  const existing = teachers[index];

  // Validate Institution if changed
  let instId = existing.institution_id;
  let instName = existing.institution_name;
  let instCode = existing.institution_code;
  let instType = existing.institution_type;

  if (input.institution_id && input.institution_id !== existing.institution_id) {
    const inst = INITIAL_INSTITUTIONS.find((i) => i.id === input.institution_id);
    if (!inst) {
      return { success: false, error: "Selected institution not found in database." };
    }
    instId = inst.id;
    instName = inst.institution_name;
    instCode = inst.institution_code;
    instType = inst.institution_type;
  }

  // Validate Branch ownership
  let branchId = input.branch_id !== undefined ? input.branch_id : existing.branch_id;
  let branchName = existing.branch_name;

  if (branchId) {
    const branch = INITIAL_BRANCHES.find(
      (b) => b.id === branchId && b.institution_id === instId
    );
    if (!branch) {
      return {
        success: false,
        error: "Selected branch does not belong to the selected institution.",
      };
    }
    branchName = branch.branch_name;
  } else {
    branchName = null;
  }

  const now = new Date().toISOString();

  const updated: Teacher = {
    ...existing,
    teacher_name: input.teacher_name ? input.teacher_name.trim() : existing.teacher_name,
    institution_id: instId,
    institution_code: instCode,
    institution_name: instName,
    institution_type: instType,
    branch_id: branchId,
    branch_name: branchName,
    designation: input.designation ? input.designation.trim() : existing.designation,
    department: input.department !== undefined ? input.department : existing.department,
    contact_number: input.contact_number
      ? String(input.contact_number).trim()
      : existing.contact_number,
    alternate_contact_number:
      input.alternate_contact_number !== undefined
        ? input.alternate_contact_number
        : existing.alternate_contact_number,
    email: input.email !== undefined ? input.email : existing.email,
    teacher_status: input.teacher_status || existing.teacher_status,
    notes: input.notes !== undefined ? input.notes : existing.notes,
    updated_at: now,
    updated_by: actor.id,
  };

  teachers[index] = updated;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Teachers",
    description: `Updated teacher profile details for ${updated.teacher_name} (${updated.teacher_code})`,
    record_id: updated.id,
    created_at: now,
  });

  return { success: true, teacher: enrichTeacher(updated) };
}

/**
 * Activate or Deactivate teacher profile (Preserves all historical assignments)
 */
export function toggleTeacherStatus(
  id: string,
  newStatus: TeacherStatus,
  actor: { id: string; name: string }
): { success: boolean; teacher?: Teacher; error?: string } {
  const index = teachers.findIndex((t) => t.id === id || t.teacher_code === id);
  if (index === -1) {
    return { success: false, error: "Teacher not found." };
  }

  const existing = teachers[index];
  const now = new Date().toISOString();

  existing.teacher_status = newStatus;
  existing.updated_at = now;
  existing.updated_by = actor.id;

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "edit",
    module: "Teachers",
    description: `${newStatus === "ACTIVE" ? "Activated" : "Deactivated"} teacher profile ${existing.teacher_name} (${existing.teacher_code})`,
    record_id: existing.id,
    created_at: now,
  });

  return { success: true, teacher: enrichTeacher(existing) };
}

/**
 * Assign one or multiple students to a teacher
 */
export function assignStudentsToTeacher(
  teacherId: string,
  studentIds: string[],
  assignmentType: StudentAssignmentType,
  notes: string = "",
  actor: { id: string; name: string }
): {
  success: boolean;
  assignedCount: number;
  skippedCount: number;
  error?: string;
} {
  const teacher = teachers.find((t) => t.id === teacherId || t.teacher_code === teacherId);
  if (!teacher) {
    return { success: false, assignedCount: 0, skippedCount: 0, error: "Teacher not found." };
  }

  let assignedCount = 0;
  let skippedCount = 0;
  const now = new Date().toISOString();

  for (const stuId of studentIds) {
    const student = INITIAL_STUDENTS.find((s) => s.id === stuId || s.student_code === stuId);
    if (!student) {
      skippedCount += 1;
      continue;
    }

    // Rule: Student must belong to same institution
    if (student.institution_id !== teacher.institution_id) {
      skippedCount += 1;
      continue;
    }

    // Inactive students skipped by default
    if (student.student_status !== "ACTIVE") {
      skippedCount += 1;
      continue;
    }

    // Prevent duplicate ACTIVE assignment
    const alreadyAssigned = teacherStudentAssignments.some(
      (a) => a.teacher_id === teacher.id && a.student_id === student.id && a.status === "ACTIVE"
    );

    if (alreadyAssigned) {
      skippedCount += 1;
      continue;
    }

    const newAssignment: TeacherStudentAssignment = {
      id: `tsa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      teacher_id: teacher.id,
      teacher_code: teacher.teacher_code,
      teacher_name: teacher.teacher_name,
      student_id: student.id,
      student_code: student.student_code,
      student_name: student.student_name,
      class_name: student.class_name,
      category_name: student.category_name,
      institution_id: student.institution_id,
      institution_name: student.institution_name,
      branch_name: student.branch_name,
      assignment_type: assignmentType,
      status: "ACTIVE",
      notes: notes || null,
      assigned_by: actor.id,
      assigned_by_name: actor.name,
      assigned_at: now,
      created_at: now,
      updated_at: now,
    };

    teacherStudentAssignments.unshift(newAssignment);
    assignedCount += 1;

    INITIAL_ACTIVITY_LOGS.unshift({
      id: `act-${Date.now()}`,
      user_id: actor.id,
      user_name: actor.name,
      action: "create",
      module: "Teachers",
      description: `Assigned student ${student.student_name} (${student.student_code}) to teacher ${teacher.teacher_name} [Role: ${assignmentType}]`,
      record_id: newAssignment.id,
      created_at: now,
    });
  }

  return { success: true, assignedCount, skippedCount };
}

/**
 * Remove student assignment while preserving audit history
 */
export function removeStudentAssignment(
  assignmentId: string,
  actor: { id: string; name: string },
  removalNotes?: string
): { success: boolean; error?: string } {
  const assignment = teacherStudentAssignments.find((a) => a.id === assignmentId);
  if (!assignment) {
    return { success: false, error: "Assignment record not found." };
  }

  const now = new Date().toISOString();
  assignment.status = "REMOVED";
  assignment.removed_at = now;
  assignment.removed_by = actor.id;
  assignment.updated_at = now;
  if (removalNotes) {
    assignment.notes = assignment.notes
      ? `${assignment.notes} | Removal: ${removalNotes}`
      : `Removal: ${removalNotes}`;
  }

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "delete",
    module: "Teachers",
    description: `Removed assignment of student ${assignment.student_name} from teacher ${assignment.teacher_name}`,
    record_id: assignment.id,
    created_at: now,
  });

  return { success: true };
}

/**
 * Assign a competition to a teacher
 */
export function assignCompetitionToTeacher(
  teacherId: string,
  competitionId: string,
  assignmentType: CompetitionAssignmentType,
  notes: string = "",
  actor: { id: string; name: string }
): { success: boolean; assignment?: TeacherCompetitionAssignment; error?: string } {
  const teacher = teachers.find((t) => t.id === teacherId || t.teacher_code === teacherId);
  if (!teacher) {
    return { success: false, error: "Teacher not found." };
  }

  const comp = INITIAL_COMPETITIONS.find(
    (c: Competition) => c.id === competitionId || c.competition_code === competitionId
  );
  if (!comp) {
    return { success: false, error: "Competition not found in festival catalog." };
  }

  // Prevent duplicate ACTIVE competition assignment
  const alreadyAssigned = teacherCompetitionAssignments.some(
    (a) => a.teacher_id === teacher.id && a.competition_id === comp.id && a.status === "ACTIVE"
  );

  if (alreadyAssigned) {
    return { success: false, error: `Teacher is already actively assigned to ${comp.name_english}.` };
  }

  const now = new Date().toISOString();
  const newAssignment: TeacherCompetitionAssignment = {
    id: `tca-${Date.now()}`,
    teacher_id: teacher.id,
    teacher_code: teacher.teacher_code,
    teacher_name: teacher.teacher_name,
    competition_id: comp.id,
    competition_code: comp.competition_code,
    competition_name: comp.name_english,
    competition_name_telugu: comp.name_telugu,
    event_day: comp.event_day,
    participation_format: comp.participation_format,
    assignment_type: assignmentType,
    status: "ACTIVE",
    notes: notes || null,
    assigned_by: actor.id,
    assigned_by_name: actor.name,
    assigned_at: now,
    created_at: now,
    updated_at: now,
  };

  teacherCompetitionAssignments.unshift(newAssignment);

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "create",
    module: "Teachers",
    description: `Assigned teacher ${teacher.teacher_name} to competition ${comp.name_english} (${comp.competition_code}) [Role: ${assignmentType}]`,
    record_id: newAssignment.id,
    created_at: now,
  });

  return { success: true, assignment: newAssignment };
}

/**
 * Remove competition assignment while preserving audit history
 */
export function removeCompetitionAssignment(
  assignmentId: string,
  actor: { id: string; name: string },
  removalNotes?: string
): { success: boolean; error?: string } {
  const assignment = teacherCompetitionAssignments.find((a) => a.id === assignmentId);
  if (!assignment) {
    return { success: false, error: "Competition assignment not found." };
  }

  const now = new Date().toISOString();
  assignment.status = "REMOVED";
  assignment.removed_at = now;
  assignment.updated_at = now;
  if (removalNotes) {
    assignment.notes = assignment.notes
      ? `${assignment.notes} | Removal: ${removalNotes}`
      : `Removal: ${removalNotes}`;
  }

  INITIAL_ACTIVITY_LOGS.unshift({
    id: `act-${Date.now()}`,
    user_id: actor.id,
    user_name: actor.name,
    action: "delete",
    module: "Teachers",
    description: `Removed assignment of teacher ${assignment.teacher_name} from competition ${assignment.competition_name}`,
    record_id: assignment.id,
    created_at: now,
  });

  return { success: true };
}

/**
 * Computes all 10 reports and metrics using actual database records
 */
export function getTeacherReportsData(): TeacherReportsData {
  const enriched = teachers.map(enrichTeacher);

  const total_teachers = enriched.length;
  const active_teachers = enriched.filter((t) => t.teacher_status === "ACTIVE").length;
  const inactive_teachers = enriched.filter((t) => t.teacher_status === "INACTIVE").length;
  const school_teachers = enriched.filter((t) => t.institution_type === "SCHOOL").length;
  const college_teachers = enriched.filter((t) => t.institution_type === "COLLEGE").length;

  const activeStudentAssignments = teacherStudentAssignments.filter((a) => a.status === "ACTIVE");
  const total_student_assignments = activeStudentAssignments.length;

  const activeCompAssignments = teacherCompetitionAssignments.filter((a) => a.status === "ACTIVE");
  const total_competition_assignments = activeCompAssignments.length;

  // Teachers by Institution
  const instMap = new Map<
    string,
    {
      institution_id: string;
      institution_code: string;
      institution_name: string;
      institution_type: "SCHOOL" | "COLLEGE";
      teacher_count: number;
      active_count: number;
    }
  >();

  for (const t of enriched) {
    if (!instMap.has(t.institution_id)) {
      instMap.set(t.institution_id, {
        institution_id: t.institution_id,
        institution_code: t.institution_code,
        institution_name: t.institution_name,
        institution_type: t.institution_type,
        teacher_count: 0,
        active_count: 0,
      });
    }
    const entry = instMap.get(t.institution_id)!;
    entry.teacher_count += 1;
    if (t.teacher_status === "ACTIVE") entry.active_count += 1;
  }

  // Teachers by Branch
  const branchMap = new Map<
    string,
    {
      branch_id: string;
      branch_name: string;
      institution_name: string;
      teacher_count: number;
    }
  >();

  for (const t of enriched) {
    if (t.branch_id && t.branch_name) {
      if (!branchMap.has(t.branch_id)) {
        branchMap.set(t.branch_id, {
          branch_id: t.branch_id,
          branch_name: t.branch_name,
          institution_name: t.institution_name,
          teacher_count: 0,
        });
      }
      branchMap.get(t.branch_id)!.teacher_count += 1;
    }
  }

  // Teachers by Designation
  const desigMap = new Map<string, number>();
  for (const t of enriched) {
    desigMap.set(t.designation, (desigMap.get(t.designation) || 0) + 1);
  }

  // Teachers by Student Assignments
  const teachers_by_student_assignments = enriched
    .map((t) => ({
      teacher_code: t.teacher_code,
      teacher_name: t.teacher_name,
      institution_name: t.institution_name,
      assigned_students_count: t.assigned_students_count || 0,
    }))
    .sort((a, b) => b.assigned_students_count - a.assigned_students_count);

  // Teachers by Competition
  const compMap = new Map<
    string,
    {
      competition_code: string;
      competition_name: string;
      event_day: number;
      coordinator_count: number;
    }
  >();

  for (const ca of activeCompAssignments) {
    if (!compMap.has(ca.competition_id)) {
      compMap.set(ca.competition_id, {
        competition_code: ca.competition_code,
        competition_name: ca.competition_name,
        event_day: ca.event_day,
        coordinator_count: 0,
      });
    }
    compMap.get(ca.competition_id)!.coordinator_count += 1;
  }

  // Teachers by Assignment Type
  const roleMap = new Map<string, number>();
  for (const sa of activeStudentAssignments) {
    roleMap.set(sa.assignment_type, (roleMap.get(sa.assignment_type) || 0) + 1);
  }
  for (const ca of activeCompAssignments) {
    roleMap.set(ca.assignment_type, (roleMap.get(ca.assignment_type) || 0) + 1);
  }

  return {
    total_teachers,
    active_teachers,
    inactive_teachers,
    school_teachers,
    college_teachers,
    total_student_assignments,
    total_competition_assignments,
    teachers_by_institution: Array.from(instMap.values()),
    teachers_by_branch: Array.from(branchMap.values()),
    teachers_by_designation: Array.from(desigMap.entries()).map(([designation, count]) => ({
      designation,
      count,
    })),
    teachers_by_student_assignments,
    teachers_by_competition: Array.from(compMap.values()),
    teachers_by_assignment_type: Array.from(roleMap.entries()).map(
      ([assignment_type, count]) => ({
        assignment_type,
        count,
      })
    ),
  };
}
