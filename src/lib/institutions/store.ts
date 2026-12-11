import {
  Institution,
  InstitutionBranch,
  InstitutionType,
  InstitutionStatus,
  InstitutionWithBranches,
  InstitutionFilterParams,
  BranchFilterParams,
  InstitutionStats,
  InstitutionFormData,
  BranchFormData,
} from "@/types/institution";

// Atomic counters & Global Backing across Next.js route/action chunks
interface GlobalInstitutionStore {
  institutions: Institution[];
  branches: InstitutionBranch[];
  nextInsNumber: number;
  nextBrnNumber: number;
}

const gInst = globalThis as unknown as { __BSU_INST_STORE__?: GlobalInstitutionStore };
if (!gInst.__BSU_INST_STORE__) {
  gInst.__BSU_INST_STORE__ = {
    institutions: [],
    branches: [],
    nextInsNumber: 1,
    nextBrnNumber: 1,
  };
}

const instStore = gInst.__BSU_INST_STORE__!;

export const INITIAL_INSTITUTIONS: Institution[] = instStore.institutions;

export const INITIAL_BRANCHES: InstitutionBranch[] = instStore.branches;

// Helper: generate next Institution ID
export function generateNextInstitutionCode(): string {
  const code = `INS-2026-${String(instStore.nextInsNumber).padStart(5, "0")}`;
  instStore.nextInsNumber += 1;
  return code;
}

// Helper: generate next Branch ID
export function generateNextBranchCode(): string {
  const code = `BRN-2026-${String(instStore.nextBrnNumber).padStart(5, "0")}`;
  instStore.nextBrnNumber += 1;
  return code;
}

// Query helper with full filtering, sorting, and pagination
export function queryInstitutions(params: InstitutionFilterParams): {
  institutions: InstitutionWithBranches[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    type = "ALL",
    status = "ALL",
    city = "ALL",
    district = "ALL",
    hasBranches = "ALL",
    sortBy = "name",
    sortOrder = "asc",
    page = 1,
    limit = 10,
  } = params;

  let filtered = INITIAL_INSTITUTIONS.filter((ins) => {
    // Search query matches code, name, contact, email, city, district
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      const matchName = ins.institution_name.toLowerCase().includes(q);
      const matchCode = ins.institution_code.toLowerCase().includes(q);
      const matchContact = ins.contact_number.includes(q);
      const matchEmail = (ins.email || "").toLowerCase().includes(q);
      const matchCity = ins.city.toLowerCase().includes(q);
      const matchDistrict = ins.district.toLowerCase().includes(q);
      const matchPrincipal = (ins.principal_name || "").toLowerCase().includes(q);
      if (
        !matchName &&
        !matchCode &&
        !matchContact &&
        !matchEmail &&
        !matchCity &&
        !matchDistrict &&
        !matchPrincipal
      ) {
        return false;
      }
    }

    if (type !== "ALL" && ins.institution_type !== type) return false;
    if (status !== "ALL" && ins.institution_status !== status) return false;
    if (city !== "ALL" && ins.city.toLowerCase() !== city.toLowerCase()) return false;
    if (district !== "ALL" && ins.district.toLowerCase() !== district.toLowerCase())
      return false;

    if (hasBranches === "YES" && !ins.has_multiple_branches) return false;
    if (hasBranches === "NO" && ins.has_multiple_branches) return false;

    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    let cmp = 0;
    if (sortBy === "name") {
      cmp = a.institution_name.localeCompare(b.institution_name);
    } else if (sortBy === "code") {
      cmp = a.institution_code.localeCompare(b.institution_code);
    } else if (sortBy === "city") {
      cmp = a.city.localeCompare(b.city);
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

  // Attach branches and branch count
  const withBranches: InstitutionWithBranches[] = paged.map((ins) => {
    const branches = INITIAL_BRANCHES.filter((b) => b.institution_id === ins.id);
    return {
      ...ins,
      branches,
      branch_count: branches.length,
    };
  });

  return {
    institutions: withBranches,
    total,
    page: currentPage,
    limit,
    totalPages,
  };
}

// Single Institution lookup with branches
export function getInstitutionById(idOrCode: string): InstitutionWithBranches | null {
  const ins = INITIAL_INSTITUTIONS.find(
    (i) => i.id === idOrCode || i.institution_code === idOrCode
  );
  if (!ins) return null;

  const branches = INITIAL_BRANCHES.filter((b) => b.institution_id === ins.id);
  return {
    ...ins,
    branches,
    branch_count: branches.length,
  };
}

// Query helper for branches
export function queryBranches(params: BranchFilterParams): {
  branches: InstitutionBranch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const {
    query = "",
    institutionId = "ALL",
    city = "ALL",
    status = "ALL",
    page = 1,
    limit = 10,
  } = params;

  let filtered = INITIAL_BRANCHES.filter((b) => {
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      const matchName = b.branch_name.toLowerCase().includes(q);
      const matchCode = b.branch_code.toLowerCase().includes(q);
      const matchParent = (b.institution_name || "").toLowerCase().includes(q);
      const matchCity = b.city.toLowerCase().includes(q);
      const matchHead = (b.branch_head_name || "").toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchParent && !matchCity && !matchHead) {
        return false;
      }
    }

    if (institutionId !== "ALL" && b.institution_id !== institutionId) return false;
    if (city !== "ALL" && b.city.toLowerCase() !== city.toLowerCase()) return false;
    if (status !== "ALL" && b.branch_status !== status) return false;

    return true;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (currentPage - 1) * limit;
  const paged = filtered.slice(startIndex, startIndex + limit);

  return {
    branches: paged,
    total,
    page: currentPage,
    limit,
    totalPages,
  };
}

export function getInstitutionsSnapshot() {
  return {
    institutions: [...instStore.institutions],
    branches: [...instStore.branches],
    nextInsNumber: instStore.nextInsNumber,
    nextBrnNumber: instStore.nextBrnNumber,
  };
}

export function hydrateInstitutionsSnapshot(snap: {
  institutions?: Institution[];
  branches?: InstitutionBranch[];
  nextInsNumber?: number;
  nextBrnNumber?: number;
}) {
  if (Array.isArray(snap.institutions)) {
    instStore.institutions.splice(0, instStore.institutions.length, ...snap.institutions);
  }
  if (Array.isArray(snap.branches)) {
    instStore.branches.splice(0, instStore.branches.length, ...snap.branches);
  }
  if (typeof snap.nextInsNumber === "number") {
    instStore.nextInsNumber = snap.nextInsNumber;
  }
  if (typeof snap.nextBrnNumber === "number") {
    instStore.nextBrnNumber = snap.nextBrnNumber;
  }
}

export function resetInstitutionsStore() {
  instStore.institutions.splice(0, instStore.institutions.length);
  instStore.branches.splice(0, instStore.branches.length);
  instStore.nextInsNumber = 1;
  instStore.nextBrnNumber = 1;
}

export function findOrCreateInstitutionRecord(params: {
  name: string;
  type?: InstitutionType;
  city?: string;
  contactNumber?: string;
}): Institution {
  const cleanName = params.name.trim();
  const existing = INITIAL_INSTITUTIONS.find(
    (i) =>
      i.institution_name.trim().toLowerCase() === cleanName.toLowerCase() ||
      i.institution_code.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing;

  const inferredType: InstitutionType =
    params.type ||
    (/college|junior|degree|polytechnic|university|b\.tech|pg/i.test(cleanName)
      ? "COLLEGE"
      : "SCHOOL");

  const code = generateNextInstitutionCode();
  const now = new Date().toISOString();
  const newInst: Institution = {
    id: `ins-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    institution_code: code,
    institution_name: cleanName,
    institution_type: inferredType,
    address: params.city?.trim() || "Amalapuram",
    city: params.city?.trim() || "Amalapuram",
    district: "Dr. B. R. Ambedkar Konaseema",
    state: "Andhra Pradesh",
    pincode: "533201",
    contact_number: params.contactNumber?.trim() || "0000000000",
    email: null,
    principal_name: null,
    teacher_coordinator_name: null,
    teacher_coordinator_contact: null,
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: now,
    updated_at: now,
    created_by: "excel-import",
  };
  INITIAL_INSTITUTIONS.push(newInst);
  return newInst;
}

// Aggregate Statistics for Reports
export function getInstitutionStats(): InstitutionStats {
  const totalInstitutions = INITIAL_INSTITUTIONS.length;
  const totalSchools = INITIAL_INSTITUTIONS.filter(
    (i) => i.institution_type === "SCHOOL"
  ).length;
  const totalColleges = INITIAL_INSTITUTIONS.filter(
    (i) => i.institution_type === "COLLEGE"
  ).length;
  const activeInstitutions = INITIAL_INSTITUTIONS.filter(
    (i) => i.institution_status === "ACTIVE"
  ).length;
  const inactiveInstitutions = INITIAL_INSTITUTIONS.filter(
    (i) => i.institution_status === "INACTIVE"
  ).length;
  const institutionsWithBranches = INITIAL_INSTITUTIONS.filter(
    (i) => i.has_multiple_branches
  ).length;

  // City distribution
  const cityMap = new Map<string, number>();
  for (const ins of INITIAL_INSTITUTIONS) {
    cityMap.set(ins.city, (cityMap.get(ins.city) || 0) + 1);
  }
  const cityDistribution = Array.from(cityMap.entries())
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count);

  // District distribution
  const districtMap = new Map<string, number>();
  for (const ins of INITIAL_INSTITUTIONS) {
    districtMap.set(ins.district, (districtMap.get(ins.district) || 0) + 1);
  }
  const districtDistribution = Array.from(districtMap.entries())
    .map(([district, count]) => ({ district, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalInstitutions,
    totalSchools,
    totalColleges,
    activeInstitutions,
    inactiveInstitutions,
    institutionsWithBranches,
    cityDistribution,
    districtDistribution,
  };
}
