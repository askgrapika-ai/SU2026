import {
  StudentCategory,
  ClassGrade,
  Student,
  StudentStatus,
  StudentFilterParams,
  StudentStats,
  StudentFormData,
  StudentCategoryCode,
  StudentCategoryName,
} from "@/types/student";
import { InstitutionType } from "@/types/institution";
import { INITIAL_INSTITUTIONS, INITIAL_BRANCHES } from "@/lib/institutions/store";

let nextStudentNumber = 1;

export const INITIAL_CATEGORIES: StudentCategory[] = [
  {
    id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    eligible_classes_desc: "LKG, UKG, 1st Class, 2nd Class",
    sort_order: 1,
  },
  {
    id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    eligible_classes_desc: "3rd Class, 4th Class, 5th Class",
    sort_order: 2,
  },
  {
    id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    eligible_classes_desc: "6th Class, 7th Class, 8th Class",
    sort_order: 3,
  },
  {
    id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    eligible_classes_desc: "9th Class, 10th Class, Intermediate 1st & 2nd Year",
    sort_order: 4,
  },
  {
    id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    eligible_classes_desc: "Degree, Postgraduate (PG)",
    sort_order: 5,
  },
];

export const INITIAL_CLASSES: ClassGrade[] = [
  // School Classes (CAT-01, CAT-02, CAT-03, CAT-04 School)
  {
    id: "cls-uuid-0001",
    class_code: "CLS-LKG",
    class_name: "LKG",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    institution_type: "SCHOOL",
    display_order: 1,
    is_active: true,
  },
  {
    id: "cls-uuid-0002",
    class_code: "CLS-UKG",
    class_name: "UKG",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    institution_type: "SCHOOL",
    display_order: 2,
    is_active: true,
  },
  {
    id: "cls-uuid-0003",
    class_code: "CLS-G01",
    class_name: "1st Class",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    institution_type: "SCHOOL",
    display_order: 3,
    is_active: true,
  },
  {
    id: "cls-uuid-0004",
    class_code: "CLS-G02",
    class_name: "2nd Class",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    institution_type: "SCHOOL",
    display_order: 4,
    is_active: true,
  },
  {
    id: "cls-uuid-0005",
    class_code: "CLS-G03",
    class_name: "3rd Class",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    institution_type: "SCHOOL",
    display_order: 5,
    is_active: true,
  },
  {
    id: "cls-uuid-0006",
    class_code: "CLS-G04",
    class_name: "4th Class",
    education_level: "PRIMARY",
    category_id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    institution_type: "SCHOOL",
    display_order: 6,
    is_active: true,
  },
  {
    id: "cls-uuid-0007",
    class_code: "CLS-G05",
    class_name: "5th Class",
    education_level: "UPPER_PRIMARY",
    category_id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    institution_type: "SCHOOL",
    display_order: 7,
    is_active: true,
  },
  {
    id: "cls-uuid-0008",
    class_code: "CLS-G06",
    class_name: "6th Class",
    education_level: "UPPER_PRIMARY",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    institution_type: "SCHOOL",
    display_order: 8,
    is_active: true,
  },
  {
    id: "cls-uuid-0009",
    class_code: "CLS-G07",
    class_name: "7th Class",
    education_level: "UPPER_PRIMARY",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    institution_type: "SCHOOL",
    display_order: 9,
    is_active: true,
  },
  {
    id: "cls-uuid-0010",
    class_code: "CLS-G08",
    class_name: "8th Class",
    education_level: "HIGH_SCHOOL",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    institution_type: "SCHOOL",
    display_order: 10,
    is_active: true,
  },
  {
    id: "cls-uuid-0011",
    class_code: "CLS-G09",
    class_name: "9th Class",
    education_level: "HIGH_SCHOOL",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    institution_type: "SCHOOL",
    display_order: 11,
    is_active: true,
  },
  {
    id: "cls-uuid-0012",
    class_code: "CLS-G10",
    class_name: "10th Class",
    education_level: "HIGH_SCHOOL",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    institution_type: "SCHOOL",
    display_order: 12,
    is_active: true,
  },
  // College Classes (CAT-04 Intermediate & CAT-05 Higher Education)
  {
    id: "cls-uuid-0013",
    class_code: "CLS-INT1",
    class_name: "Intermediate 1st Year",
    education_level: "INTERMEDIATE",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    institution_type: "COLLEGE",
    display_order: 13,
    is_active: true,
  },
  {
    id: "cls-uuid-0014",
    class_code: "CLS-INT2",
    class_name: "Intermediate 2nd Year",
    education_level: "INTERMEDIATE",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    institution_type: "COLLEGE",
    display_order: 14,
    is_active: true,
  },
  {
    id: "cls-uuid-0015",
    class_code: "CLS-DEG",
    class_name: "Degree",
    education_level: "HIGHER_EDUCATION",
    category_id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    institution_type: "COLLEGE",
    display_order: 15,
    is_active: true,
  },
  {
    id: "cls-uuid-0016",
    class_code: "CLS-PG",
    class_name: "Postgraduate (PG)",
    education_level: "HIGHER_EDUCATION",
    category_id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    institution_type: "COLLEGE",
    display_order: 16,
    is_active: true,
  },
];

export const INITIAL_STUDENTS: Student[] = [];

export function generateNextStudentCode(): string {
  const code = `STU-2026-${String(nextStudentNumber).padStart(5, "0")}`;
  nextStudentNumber += 1;
  return code;
}

export function getCategoryForClass(classId: string): StudentCategory | null {
  const cls = INITIAL_CLASSES.find((c) => c.id === classId || c.class_code === classId);
  if (!cls) return null;
  return INITIAL_CATEGORIES.find((cat) => cat.id === cls.category_id) || null;
}

export function getClassesForInstitutionType(type?: InstitutionType): ClassGrade[] {
  if (!type) return INITIAL_CLASSES.filter((c) => c.is_active);
  return INITIAL_CLASSES.filter((c) => c.institution_type === type && c.is_active);
}

export function queryStudents(params: StudentFilterParams): {
  students: Student[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    institutionId = "ALL",
    branchId = "ALL",
    institutionType = "ALL",
    classId = "ALL",
    categoryCode = "ALL",
    status = "ALL",
    section = "ALL",
    sortBy = "created_at",
    sortOrder = "desc",
    page = 1,
    limit = 10,
  } = params;

  let filtered = INITIAL_STUDENTS.filter((stu) => {
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      const matchName = stu.student_name.toLowerCase().includes(q);
      const matchCode = stu.student_code.toLowerCase().includes(q);
      const matchInstName = stu.institution_name.toLowerCase().includes(q);
      const matchInstCode = stu.institution_code.toLowerCase().includes(q);
      const matchPhone = stu.parent_phone.includes(q);
      const matchContact = (stu.institution_contact_number || "").includes(q);
      const matchParent = (stu.parent_guardian_name || "").toLowerCase().includes(q);

      if (
        !matchName &&
        !matchCode &&
        !matchInstName &&
        !matchInstCode &&
        !matchPhone &&
        !matchContact &&
        !matchParent
      ) {
        return false;
      }
    }

    if (institutionId !== "ALL" && stu.institution_id !== institutionId) return false;
    if (branchId !== "ALL" && stu.branch_id !== branchId) return false;
    if (institutionType !== "ALL" && stu.institution_type !== institutionType) return false;
    if (classId !== "ALL" && stu.class_id !== classId) return false;
    if (categoryCode !== "ALL" && stu.category_code !== categoryCode) return false;
    if (status !== "ALL" && stu.student_status !== status) return false;
    if (section !== "ALL" && (stu.section || "") !== section) return false;

    return true;
  });

  filtered.sort((a, b) => {
    let cmp = 0;
    if (sortBy === "name") {
      cmp = a.student_name.localeCompare(b.student_name);
    } else if (sortBy === "code") {
      cmp = a.student_code.localeCompare(b.student_code);
    } else if (sortBy === "institution") {
      cmp = a.institution_name.localeCompare(b.institution_name);
    } else if (sortBy === "class") {
      cmp = a.class_name.localeCompare(b.class_name);
    } else {
      cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (currentPage - 1) * limit;
  const paged = filtered.slice(startIndex, startIndex + limit);

  return {
    students: paged,
    total,
    page: currentPage,
    limit,
    totalPages,
  };
}

export function getStudentById(idOrCode: string): Student | null {
  return (
    INITIAL_STUDENTS.find(
      (s) => s.id === idOrCode || s.student_code === idOrCode
    ) || null
  );
}

export function checkDuplicateStudent(
  name: string,
  institutionId: string,
  classId: string,
  parentPhone: string,
  excludeId?: string
): { hasWarning: boolean; existingStudent?: Student; message?: string } {
  const cleanName = name.trim().toLowerCase();
  const cleanPhone = parentPhone.trim();

  const match = INITIAL_STUDENTS.find((s) => {
    if (excludeId && s.id === excludeId) return false;

    const sameName = s.student_name.toLowerCase().trim() === cleanName;
    const sameInst = s.institution_id === institutionId;
    const sameClass = s.class_id === classId;
    const samePhone = s.parent_phone.trim() === cleanPhone;

    // Highest likelihood of true duplicate: Same Name + Same Institution + Same Class
    if (sameName && sameInst && sameClass) return true;

    // Same Name + Same Parent Phone
    if (sameName && samePhone && cleanPhone.length > 5) return true;

    return false;
  });

  if (match) {
    return {
      hasWarning: true,
      existingStudent: match,
      message: `A student with matching name "${match.student_name}" is already registered at "${match.institution_name}" (${match.class_name}, Parent: ${match.parent_phone}, ID: ${match.student_code}). If this is a sibling or different student, you may proceed.`,
    };
  }

  return { hasWarning: false };
}

export function getStudentStats(): StudentStats {
  const totalStudents = INITIAL_STUDENTS.length;
  const activeStudents = INITIAL_STUDENTS.filter((s) => s.student_status === "ACTIVE").length;
  const inactiveStudents = INITIAL_STUDENTS.filter((s) => s.student_status === "INACTIVE").length;
  const schoolStudents = INITIAL_STUDENTS.filter((s) => s.institution_type === "SCHOOL").length;
  const collegeStudents = INITIAL_STUDENTS.filter((s) => s.institution_type === "COLLEGE").length;
  const multiBranchStudents = INITIAL_STUDENTS.filter((s) => Boolean(s.branch_id)).length;

  const categoryDistribution: {
    code: StudentCategoryCode;
    name: StudentCategoryName;
    count: number;
  }[] = INITIAL_CATEGORIES.map((cat) => ({
    code: cat.category_code,
    name: cat.category_name,
    count: INITIAL_STUDENTS.filter((s) => s.category_id === cat.id).length,
  }));

  const classMap = new Map<string, number>();
  for (const s of INITIAL_STUDENTS) {
    classMap.set(s.class_name, (classMap.get(s.class_name) || 0) + 1);
  }
  const classDistribution = Array.from(classMap.entries())
    .map(([class_name, count]) => ({ class_name, count }))
    .sort((a, b) => b.count - a.count);

  const instMap = new Map<string, number>();
  for (const s of INITIAL_STUDENTS) {
    instMap.set(s.institution_name, (instMap.get(s.institution_name) || 0) + 1);
  }
  const institutionDistribution = Array.from(instMap.entries())
    .map(([institution_name, count]) => ({ institution_name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalStudents,
    activeStudents,
    inactiveStudents,
    schoolStudents,
    collegeStudents,
    multiBranchStudents,
    categoryDistribution,
    classDistribution,
    institutionDistribution,
  };
}
