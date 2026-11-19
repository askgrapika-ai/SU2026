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

// Atomic counters for ID generation
let nextInsNumber = 13;
let nextBrnNumber = 9;

export const INITIAL_INSTITUTIONS: Institution[] = [
  {
    id: "ins-uuid-0001",
    institution_code: "INS-2026-00001",
    institution_name: "Sri Chaitanya Techno School",
    institution_type: "SCHOOL",
    address: "Sector 4, MVP Colony",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530017",
    contact_number: "0891-2784561",
    email: "mvp.techno@srichaitanya.net",
    principal_name: "K. Satyanarayana Sharma",
    teacher_coordinator_name: "P. V. Rama Rao",
    teacher_coordinator_contact: "98481 22334",
    has_multiple_branches: true,
    institution_status: "ACTIVE",
    created_at: "2026-11-10T09:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "ins-uuid-0002",
    institution_code: "INS-2026-00002",
    institution_name: "Kendriya Vidyalaya Steel Plant",
    institution_type: "SCHOOL",
    address: "Ukkunagaram, Sector 6",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530032",
    contact_number: "0891-2510234",
    email: "kvsteelplant@kvs.ac.in",
    principal_name: "M. Subrahmanyam",
    teacher_coordinator_name: "S. Anuradha",
    teacher_coordinator_contact: "98660 44556",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-11T10:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "ins-uuid-0003",
    institution_code: "INS-2026-00003",
    institution_name: "Narayana Junior College",
    institution_type: "COLLEGE",
    address: "Main Road, Dwaraka Nagar",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530016",
    contact_number: "0891-2754321",
    email: "dwarakanagar@narayanagroup.com",
    principal_name: "Dr. B. R. K. Varma",
    teacher_coordinator_name: "C. H. Mallikarjun",
    teacher_coordinator_contact: "99490 66778",
    has_multiple_branches: true,
    institution_status: "ACTIVE",
    created_at: "2026-11-12T11:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "ins-uuid-0004",
    institution_code: "INS-2026-00004",
    institution_name: "Andhra University College of Arts & Commerce",
    institution_type: "COLLEGE",
    address: "AU Campus, Siripuram",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530003",
    contact_number: "0891-2844000",
    email: "principal_arts@andhrauniversity.edu.in",
    principal_name: "Prof. P. Rajasekhar",
    teacher_coordinator_name: "Dr. V. Krishna Mohan",
    teacher_coordinator_contact: "94401 88990",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-13T09:15:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "ins-uuid-0005",
    institution_code: "INS-2026-00005",
    institution_name: "Timpany Senior Secondary School",
    institution_type: "SCHOOL",
    address: "Asilmetta Junction",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530003",
    contact_number: "0891-2567890",
    email: "office@timpanyschool.in",
    principal_name: "Mrs. Vandana Jacob",
    teacher_coordinator_name: "K. Sunitha",
    teacher_coordinator_contact: "98492 11335",
    has_multiple_branches: true,
    institution_status: "ACTIVE",
    created_at: "2026-11-14T14:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  {
    id: "ins-uuid-0006",
    institution_code: "INS-2026-00006",
    institution_name: "Aditya Degree College",
    institution_type: "COLLEGE",
    address: "Srinagar, Kakinada Road",
    city: "Kakinada",
    district: "Kakinada",
    state: "Andhra Pradesh",
    pincode: "533003",
    contact_number: "0884-2376665",
    email: "info@aditya.ac.in",
    principal_name: "Dr. B. E. V. L. Naidu",
    teacher_coordinator_name: "N. Murthy",
    teacher_coordinator_contact: "98485 55667",
    has_multiple_branches: true,
    institution_status: "ACTIVE",
    created_at: "2026-11-14T15:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "ins-uuid-0007",
    institution_code: "INS-2026-00007",
    institution_name: "Little Angels High School",
    institution_type: "SCHOOL",
    address: "MVP Double Road",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530017",
    contact_number: "0891-2798888",
    email: "contact@littleangelsvsp.edu",
    principal_name: "T. Padmaja Rani",
    teacher_coordinator_name: "G. V. Ramana",
    teacher_coordinator_contact: "99890 33441",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-15T11:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  {
    id: "ins-uuid-0008",
    institution_code: "INS-2026-00008",
    institution_name: "Government Junior College for Girls",
    institution_type: "COLLEGE",
    address: "Danavaipeta",
    city: "Rajamahendravaram",
    district: "East Godavari",
    state: "Andhra Pradesh",
    pincode: "533103",
    contact_number: "0883-2471234",
    email: "gjc_girls_rjyd@ap.gov.in",
    principal_name: "Smt. K. Vijayalakshmi",
    teacher_coordinator_name: "R. Bhavani",
    teacher_coordinator_contact: "94403 77889",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-15T12:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "ins-uuid-0009",
    institution_code: "INS-2026-00009",
    institution_name: "Delhi Public School",
    institution_type: "SCHOOL",
    address: "NH-16, Anandapuram",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530052",
    contact_number: "0891-2856700",
    email: "info@dpsvizag.org",
    principal_name: "E. S. S. Prasad",
    teacher_coordinator_name: "M. Kavitha",
    teacher_coordinator_contact: "98661 22990",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-16T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "ins-uuid-00010",
    institution_code: "INS-2026-00010",
    institution_name: "P. B. Siddhartha College of Arts & Science",
    institution_type: "COLLEGE",
    address: "Siddhartha Nagar, Moghalrajpuram",
    city: "Vijayawada",
    district: "NTR District",
    state: "Andhra Pradesh",
    pincode: "520010",
    contact_number: "0866-2475966",
    email: "pbs_college@hotmail.com",
    principal_name: "Dr. M. Ramesh",
    teacher_coordinator_name: "Dr. K. Bhargav",
    teacher_coordinator_contact: "98480 33112",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-16T14:20:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "ins-uuid-00011",
    institution_code: "INS-2026-00011",
    institution_name: "Pratibha Residential High School",
    institution_type: "SCHOOL",
    address: "Fort Road, Contonment",
    city: "Vizianagaram",
    district: "Vizianagaram",
    state: "Andhra Pradesh",
    pincode: "535003",
    contact_number: "08922-225678",
    email: "pratibha_vzm@yahoo.co.in",
    principal_name: "G. Appala Naidu",
    teacher_coordinator_name: "P. Satish Kumar",
    teacher_coordinator_contact: "99491 88224",
    has_multiple_branches: false,
    institution_status: "ACTIVE",
    created_at: "2026-11-17T09:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  {
    id: "ins-uuid-00012",
    institution_code: "INS-2026-00012",
    institution_name: "Vikas Vidyalaya (Archived Branch)",
    institution_type: "SCHOOL",
    address: "Old Town, Near Gavarapalem",
    city: "Anakapalli",
    district: "Anakapalli",
    state: "Andhra Pradesh",
    pincode: "531001",
    contact_number: "08924-221100",
    email: "vikas_old@gmail.com",
    principal_name: "V. Somayajulu",
    teacher_coordinator_name: "K. Apparao",
    teacher_coordinator_contact: "98489 00112",
    has_multiple_branches: false,
    institution_status: "INACTIVE",
    created_at: "2026-11-10T16:00:00Z",
    updated_at: "2026-11-17T11:00:00Z",
    created_by: "usr-2026-0001",
  },
];

export const INITIAL_BRANCHES: InstitutionBranch[] = [
  {
    id: "brn-uuid-0001",
    branch_code: "BRN-2026-00001",
    institution_id: "ins-uuid-0001",
    institution_name: "Sri Chaitanya Techno School",
    branch_name: "Gajuwaka Branch",
    branch_address: "Old Gajuwaka Junction, Main Road",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530026",
    contact_number: "0891-2517892",
    email: "gajuwaka@srichaitanya.net",
    branch_head_name: "V. Narasimha Murthy",
    branch_status: "ACTIVE",
    created_at: "2026-11-10T09:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "brn-uuid-0002",
    branch_code: "BRN-2026-00002",
    institution_id: "ins-uuid-0001",
    institution_name: "Sri Chaitanya Techno School",
    branch_name: "Madhurawada Campus",
    branch_address: "Mithilapuri VUDA Colony",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530041",
    contact_number: "0891-2712399",
    email: "madhurawada@srichaitanya.net",
    branch_head_name: "S. Hemalatha",
    branch_status: "ACTIVE",
    created_at: "2026-11-10T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  {
    id: "brn-uuid-0003",
    branch_code: "BRN-2026-00003",
    institution_id: "ins-uuid-0003",
    institution_name: "Narayana Junior College",
    branch_name: "Asilmetta Boys Campus",
    branch_address: "Opposite RTC Complex",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530003",
    contact_number: "0891-2554433",
    email: "asilmetta.boys@narayanagroup.com",
    branch_head_name: "P. Trinadha Rao",
    branch_status: "ACTIVE",
    created_at: "2026-11-12T11:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "brn-uuid-0004",
    branch_code: "BRN-2026-00004",
    institution_id: "ins-uuid-0003",
    institution_name: "Narayana Junior College",
    branch_name: "Gajuwaka Girls Campus",
    branch_address: "BC Road, New Gajuwaka",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530026",
    contact_number: "0891-2516677",
    email: "gjwk.girls@narayanagroup.com",
    branch_head_name: "K. Annapurna",
    branch_status: "ACTIVE",
    created_at: "2026-11-12T12:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "brn-uuid-0005",
    branch_code: "BRN-2026-00005",
    institution_id: "ins-uuid-0005",
    institution_name: "Timpany Senior Secondary School",
    branch_name: "Timpany Steel City School",
    branch_address: "Sector 11, Ukkunagaram",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530032",
    contact_number: "0891-2518811",
    email: "steelcity@timpanyschool.in",
    branch_head_name: "Mrs. Jennifer Luke",
    branch_status: "ACTIVE",
    created_at: "2026-11-14T14:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  {
    id: "brn-uuid-0006",
    branch_code: "BRN-2026-00006",
    institution_id: "ins-uuid-0006",
    institution_name: "Aditya Degree College",
    branch_name: "Kakinada Main Campus",
    branch_address: "Lakshminarayana Nagar",
    city: "Kakinada",
    district: "Kakinada",
    state: "Andhra Pradesh",
    pincode: "533003",
    contact_number: "0884-2376666",
    email: "aditya_kkd@aditya.ac.in",
    branch_head_name: "Ch. S. R. V. Prasad",
    branch_status: "ACTIVE",
    created_at: "2026-11-14T16:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "brn-uuid-0007",
    branch_code: "BRN-2026-00007",
    institution_id: "ins-uuid-0006",
    institution_name: "Aditya Degree College",
    branch_name: "Rajahmundry Campus",
    branch_address: "Near RTC Complex, Tadithota",
    city: "Rajamahendravaram",
    district: "East Godavari",
    state: "Andhra Pradesh",
    pincode: "533103",
    contact_number: "0883-2467788",
    email: "aditya_rjy@aditya.ac.in",
    branch_head_name: "K. Ravindra",
    branch_status: "ACTIVE",
    created_at: "2026-11-14T16:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  {
    id: "brn-uuid-0008",
    branch_code: "BRN-2026-00008",
    institution_id: "ins-uuid-0003",
    institution_name: "Narayana Junior College",
    branch_name: "MVP Colony Vocational Campus (Inactive)",
    branch_address: "Sector 9, MVP Colony",
    city: "Visakhapatnam",
    district: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530017",
    contact_number: "0891-2790011",
    email: "mvp.vocational@narayanagroup.com",
    branch_head_name: "B. S. R. Murthy",
    branch_status: "INACTIVE",
    created_at: "2026-11-12T13:00:00Z",
    updated_at: "2026-11-17T15:00:00Z",
    created_by: "usr-2026-0002",
  },
];

// Helper: generate next Institution ID
export function generateNextInstitutionCode(): string {
  const code = `INS-2026-${String(nextInsNumber).padStart(5, "0")}`;
  nextInsNumber += 1;
  return code;
}

// Helper: generate next Branch ID
export function generateNextBranchCode(): string {
  const code = `BRN-2026-${String(nextBrnNumber).padStart(5, "0")}`;
  nextBrnNumber += 1;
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
    sortBy = "created_at",
    sortOrder = "desc",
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
