/**
 * Student Management Types for Bharatiya Samskruti Utsav 2026
 */

import { InstitutionType } from "@/types/institution";

export type StudentCategoryCode = "CAT-01" | "CAT-02" | "CAT-03" | "CAT-04" | "CAT-05";

export type StudentCategoryName =
  | "Sub Juniors"
  | "Juniors - 1"
  | "Juniors - 2"
  | "Seniors"
  | "Super Seniors";

export interface StudentCategory {
  id: string;
  category_code: StudentCategoryCode;
  category_name: StudentCategoryName;
  eligible_classes_desc: string;
  sort_order: number;
}

export type EducationLevel =
  | "PRIMARY"
  | "UPPER_PRIMARY"
  | "HIGH_SCHOOL"
  | "INTERMEDIATE"
  | "HIGHER_EDUCATION";

export interface ClassGrade {
  id: string;
  class_code: string; // e.g. "CLS-LKG", "CLS-G01", "CLS-INT1", "CLS-DEG"
  class_name: string; // e.g. "LKG", "1st Grade", "Intermediate 1st Year", "Degree"
  education_level: EducationLevel;
  category_id: string;
  category_code: StudentCategoryCode;
  category_name: StudentCategoryName;
  institution_type: InstitutionType; // 'SCHOOL' | 'COLLEGE'
  display_order: number;
  is_active: boolean;
}

export type StudentStatus = "ACTIVE" | "INACTIVE";

export interface Student {
  id: string;
  student_code: string; // e.g. STU-2026-00001
  student_name: string;
  institution_id: string;
  institution_name: string;
  institution_code: string;
  institution_type: InstitutionType;
  branch_id?: string | null;
  branch_name?: string | null;
  branch_code?: string | null;
  class_id: string;
  class_name: string;
  section?: string | null;
  category_id: string;
  category_code: StudentCategoryCode;
  category_name: StudentCategoryName;
  parent_guardian_name?: string | null;
  parent_phone: string;
  contact_name?: string | null;
  contact_relation?: string | null;
  institution_contact_number?: string;
  email?: string | null;
  date_of_birth?: string | null;
  gender?: "Male" | "Female" | "Other" | null;
  student_status: StudentStatus;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface StudentFilterParams {
  query?: string;
  institutionId?: string | "ALL";
  branchId?: string | "ALL";
  institutionType?: InstitutionType | "ALL";
  classId?: string | "ALL";
  categoryCode?: StudentCategoryCode | "ALL";
  status?: StudentStatus | "ALL";
  section?: string | "ALL";
  page?: number;
  limit?: number;
  sortBy?: "name" | "code" | "institution" | "class" | "created_at";
  sortOrder?: "asc" | "desc";
}

export interface StudentFormData {
  student_name: string;
  institution_id: string;
  custom_institution_name?: string | null;
  branch_id?: string | null;
  custom_branch_name?: string | null;
  class_id: string;
  section?: string | null;
  parent_guardian_name?: string | null;
  parent_phone: string;
  contact_name?: string | null;
  contact_relation?: string | null;
  institution_contact_number?: string;
  email?: string | null;
  date_of_birth?: string | null;
  gender?: "Male" | "Female" | "Other" | null;
  student_status?: StudentStatus;
}

export interface StudentStats {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  schoolStudents: number;
  collegeStudents: number;
  multiBranchStudents: number;
  categoryDistribution: {
    code: StudentCategoryCode;
    name: StudentCategoryName;
    count: number;
  }[];
  classDistribution: {
    class_name: string;
    count: number;
  }[];
  institutionDistribution: {
    institution_name: string;
    count: number;
  }[];
}
