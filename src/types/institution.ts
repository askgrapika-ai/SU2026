/**
 * Institution and Branch Management Types for Bharatiya Samskruti Utsav 2026
 */

export type InstitutionType = "SCHOOL" | "COLLEGE";
export type InstitutionStatus = "ACTIVE" | "INACTIVE";

export interface Institution {
  id: string;
  institution_code: string; // e.g. INS-2026-00001
  institution_name: string;
  institution_type: InstitutionType;
  address?: string | null;
  city: string;
  district: string;
  state: string;
  pincode?: string | null;
  contact_number: string;
  email?: string | null;
  principal_name?: string | null;
  teacher_coordinator_name?: string | null;
  teacher_coordinator_contact?: string | null;
  has_multiple_branches: boolean;
  institution_status: InstitutionStatus;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface InstitutionBranch {
  id: string;
  branch_code: string; // e.g. BRN-2026-00001
  institution_id: string;
  institution_name?: string; // Denormalized for display convenience
  branch_name: string;
  branch_address?: string | null;
  city: string;
  district: string;
  state: string;
  pincode?: string | null;
  contact_number?: string | null;
  email?: string | null;
  branch_head_name?: string | null;
  branch_status: InstitutionStatus;
  created_at: string;
  updated_at: string;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface InstitutionWithBranches extends Institution {
  branches: InstitutionBranch[];
  branch_count: number;
}

export interface InstitutionFilterParams {
  query?: string;
  type?: InstitutionType | "ALL";
  status?: InstitutionStatus | "ALL";
  city?: string | "ALL";
  district?: string | "ALL";
  hasBranches?: "ALL" | "YES" | "NO";
  sortBy?: "name" | "code" | "city" | "created_at";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface BranchFilterParams {
  query?: string;
  institutionId?: string | "ALL";
  city?: string | "ALL";
  district?: string | "ALL";
  status?: InstitutionStatus | "ALL";
  page?: number;
  limit?: number;
}

export interface InstitutionStats {
  totalInstitutions: number;
  totalSchools: number;
  totalColleges: number;
  activeInstitutions: number;
  inactiveInstitutions: number;
  institutionsWithBranches: number;
  cityDistribution: { city: string; count: number }[];
  districtDistribution: { district: string; count: number }[];
}

export interface InstitutionFormData {
  institution_name: string;
  institution_type: InstitutionType;
  address?: string;
  city: string;
  district: string;
  state?: string;
  pincode?: string;
  contact_number: string;
  email?: string;
  principal_name?: string;
  teacher_coordinator_name?: string;
  teacher_coordinator_contact?: string;
  has_multiple_branches?: boolean;
  institution_status?: InstitutionStatus;
  initialBranches?: {
    branch_name: string;
    city: string;
    district: string;
    contact_number?: string;
    branch_head_name?: string;
  }[];
}

export interface BranchFormData {
  institution_id: string;
  branch_name: string;
  branch_address?: string;
  city: string;
  district: string;
  state?: string;
  pincode?: string;
  contact_number?: string;
  email?: string;
  branch_head_name?: string;
  branch_status?: InstitutionStatus;
}
