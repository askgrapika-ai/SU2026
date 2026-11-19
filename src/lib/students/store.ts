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

let nextStudentNumber = 16;

export const INITIAL_CATEGORIES: StudentCategory[] = [
  {
    id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    eligible_classes_desc: "LKG, UKG, 1st Grade, 2nd Grade",
    sort_order: 1,
  },
  {
    id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    eligible_classes_desc: "3rd Grade, 4th Grade, 5th Grade",
    sort_order: 2,
  },
  {
    id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    eligible_classes_desc: "6th Grade, 7th Grade, 8th Grade",
    sort_order: 3,
  },
  {
    id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    eligible_classes_desc: "9th Grade, 10th Grade, Intermediate 1st & 2nd Year",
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
    class_name: "1st Grade",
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
    class_name: "2nd Grade",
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
    class_name: "3rd Grade",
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
    class_name: "4th Grade",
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
    class_name: "5th Grade",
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
    class_name: "6th Grade",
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
    class_name: "7th Grade",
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
    class_name: "8th Grade",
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
    class_name: "9th Grade",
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
    class_name: "10th Grade",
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

export const INITIAL_STUDENTS: Student[] = [
  // 1. Sub Juniors (CAT-01) - Sri Chaitanya School, Gajuwaka Branch
  {
    id: "stu-uuid-0001",
    student_code: "STU-2026-00001",
    student_name: "A. Sai Vasanth",
    institution_id: "ins-uuid-0001",
    institution_name: "Sri Chaitanya Techno School",
    institution_code: "INS-2026-00001",
    institution_type: "SCHOOL",
    branch_id: "brn-uuid-0001",
    branch_name: "Gajuwaka Branch",
    branch_code: "BRN-2026-00001",
    class_id: "cls-uuid-0003",
    class_name: "1st Grade",
    section: "A",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    parent_guardian_name: "A. Srinivasa Rao",
    parent_phone: "98481 22334",
    institution_contact_number: "0891-2517892",
    email: null,
    date_of_birth: "2019-06-15",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-12T09:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  // 2. Sub Juniors (CAT-01) - Sibling of Student 1 (Same parent phone!)
  {
    id: "stu-uuid-0002",
    student_code: "STU-2026-00002",
    student_name: "A. Sri Keerthi",
    institution_id: "ins-uuid-0001",
    institution_name: "Sri Chaitanya Techno School",
    institution_code: "INS-2026-00001",
    institution_type: "SCHOOL",
    branch_id: "brn-uuid-0001",
    branch_name: "Gajuwaka Branch",
    branch_code: "BRN-2026-00001",
    class_id: "cls-uuid-0001",
    class_name: "LKG",
    section: "Rose",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    parent_guardian_name: "A. Srinivasa Rao",
    parent_phone: "98481 22334", // Same parent phone to verify multi-sibling support
    institution_contact_number: "0891-2517892",
    email: null,
    date_of_birth: "2021-08-20",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-12T09:15:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  // 3. Juniors - 1 (CAT-02) - Kendriya Vidyalaya Steel Plant (Standalone)
  {
    id: "stu-uuid-0003",
    student_code: "STU-2026-00003",
    student_name: "B. Harshavardhan",
    institution_id: "ins-uuid-0002",
    institution_name: "Kendriya Vidyalaya Steel Plant",
    institution_code: "INS-2026-00002",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0006",
    class_name: "4th Grade",
    section: "B",
    category_id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    parent_guardian_name: "B. Venkata Ramana",
    parent_phone: "98660 44556",
    institution_contact_number: "0891-2510234",
    email: null,
    date_of_birth: "2016-04-10",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-13T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  // 4. Juniors - 1 (CAT-02) - Timpany Senior Secondary School
  {
    id: "stu-uuid-0004",
    student_code: "STU-2026-00004",
    student_name: "K. Deepthi",
    institution_id: "ins-uuid-0005",
    institution_name: "Timpany Senior Secondary School",
    institution_code: "INS-2026-00005",
    institution_type: "SCHOOL",
    branch_id: "brn-uuid-0005",
    branch_name: "Timpany Steel City School",
    branch_code: "BRN-2026-00005",
    class_id: "cls-uuid-0007",
    class_name: "5th Grade",
    section: "A",
    category_id: "cat-uuid-0002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    parent_guardian_name: "K. Satya Prasad",
    parent_phone: "98492 11335",
    institution_contact_number: "0891-2518811",
    email: "deepthi.k@gmail.com",
    date_of_birth: "2015-11-05",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-14T11:20:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  // 5. Juniors - 2 (CAT-03) - Little Angels High School
  {
    id: "stu-uuid-0005",
    student_code: "STU-2026-00005",
    student_name: "M. Rohit Kumar",
    institution_id: "ins-uuid-0007",
    institution_name: "Little Angels High School",
    institution_code: "INS-2026-00007",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0009",
    class_name: "7th Grade",
    section: "Lotus",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    parent_guardian_name: "M. V. Naidu",
    parent_phone: "99890 33441",
    institution_contact_number: "0891-2798888",
    email: null,
    date_of_birth: "2013-09-12",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-14T14:40:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  // 6. Juniors - 2 (CAT-03) - Pratibha Residential High School, Vizianagaram
  {
    id: "stu-uuid-0006",
    student_code: "STU-2026-00006",
    student_name: "G. Tejaswini",
    institution_id: "ins-uuid-00011",
    institution_name: "Pratibha Residential High School",
    institution_code: "INS-2026-00011",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0010",
    class_name: "8th Grade",
    section: "A",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    parent_guardian_name: "G. Jagannadham",
    parent_phone: "99491 88224",
    institution_contact_number: "08922-225678",
    email: null,
    date_of_birth: "2012-03-25",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-15T09:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  // 7. Seniors (CAT-04 School) - Delhi Public School
  {
    id: "stu-uuid-0007",
    student_code: "STU-2026-00007",
    student_name: "Ch. Karthikeya",
    institution_id: "ins-uuid-0009",
    institution_name: "Delhi Public School",
    institution_code: "INS-2026-00009",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0012",
    class_name: "10th Grade",
    section: "Einstein",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    parent_guardian_name: "Ch. Sambasiva Rao",
    parent_phone: "98661 22990",
    institution_contact_number: "0891-2856700",
    email: "karthik.ch@dpsvizag.org",
    date_of_birth: "2010-07-18",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-15T11:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  // 8. Seniors (CAT-04 College) - Narayana Junior College, Dwaraka Nagar
  {
    id: "stu-uuid-0008",
    student_code: "STU-2026-00008",
    student_name: "D. Sneha Latha",
    institution_id: "ins-uuid-0003",
    institution_name: "Narayana Junior College",
    institution_code: "INS-2026-00003",
    institution_type: "COLLEGE",
    branch_id: "brn-uuid-0004",
    branch_name: "Gajuwaka Girls Campus",
    branch_code: "BRN-2026-00004",
    class_id: "cls-uuid-0013",
    class_name: "Intermediate 1st Year",
    section: "BiPC",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    parent_guardian_name: "D. Narayana Murthy",
    parent_phone: "98480 55667",
    institution_contact_number: "0891-2516677",
    email: "sneha.d@gmail.com",
    date_of_birth: "2009-02-14",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-15T15:15:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  // 9. Seniors (CAT-04 College) - Government Junior College for Girls, Rajamahendravaram
  {
    id: "stu-uuid-0009",
    student_code: "STU-2026-00009",
    student_name: "P. Ananya Devi",
    institution_id: "ins-uuid-0008",
    institution_name: "Government Junior College for Girls",
    institution_code: "INS-2026-00008",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0014",
    class_name: "Intermediate 2nd Year",
    section: "MPC",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    parent_guardian_name: "P. Ramachandra Murthy",
    parent_phone: "94403 77889",
    institution_contact_number: "0883-2471234",
    email: null,
    date_of_birth: "2008-05-30",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-16T09:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  // 10. Super Seniors (CAT-05 College) - Aditya Degree College, Kakinada Main Campus
  {
    id: "stu-uuid-0010",
    student_code: "STU-2026-00010",
    student_name: "T. Aditya Varma",
    institution_id: "ins-uuid-0006",
    institution_name: "Aditya Degree College",
    institution_code: "INS-2026-00006",
    institution_type: "COLLEGE",
    branch_id: "brn-uuid-0006",
    branch_name: "Kakinada Main Campus",
    branch_code: "BRN-2026-00006",
    class_id: "cls-uuid-0015",
    class_name: "Degree",
    section: "B.Sc Final",
    category_id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    parent_guardian_name: "T. Surya Prakash",
    parent_phone: "98485 55667",
    institution_contact_number: "0884-2376666",
    email: "aditya.varma@aditya.ac.in",
    date_of_birth: "2005-08-11",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-16T11:45:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  // 11. Super Seniors (CAT-05 College) - Andhra University College of Arts & Commerce
  {
    id: "stu-uuid-0011",
    student_code: "STU-2026-00011",
    student_name: "S. Sowmya",
    institution_id: "ins-uuid-0004",
    institution_name: "Andhra University College of Arts & Commerce",
    institution_code: "INS-2026-00004",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0016",
    class_name: "Postgraduate (PG)",
    section: "MA Telugu",
    category_id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    parent_guardian_name: "S. Kameswara Sharma",
    parent_phone: "94401 88990",
    institution_contact_number: "0891-2844000",
    email: "sowmya.s@au.edu.in",
    date_of_birth: "2003-12-04",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-16T14:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  // 12. Super Seniors (CAT-05 College) - P. B. Siddhartha College, Vijayawada
  {
    id: "stu-uuid-0012",
    student_code: "STU-2026-00012",
    student_name: "V. Sai Krishna",
    institution_id: "ins-uuid-00010",
    institution_name: "P. B. Siddhartha College of Arts & Science",
    institution_code: "INS-2026-00010",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0015",
    class_name: "Degree",
    section: "B.Com General",
    category_id: "cat-uuid-0005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    parent_guardian_name: "V. Subba Rao",
    parent_phone: "98480 33112",
    institution_contact_number: "0866-2475966",
    email: null,
    date_of_birth: "2006-01-22",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-17T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0002",
  },
  // 13. Sub Juniors (CAT-01) - Timpany Steel City School
  {
    id: "stu-uuid-0013",
    student_code: "STU-2026-00013",
    student_name: "N. Tanmayi",
    institution_id: "ins-uuid-0005",
    institution_name: "Timpany Senior Secondary School",
    institution_code: "INS-2026-00005",
    institution_type: "SCHOOL",
    branch_id: "brn-uuid-0005",
    branch_name: "Timpany Steel City School",
    branch_code: "BRN-2026-00005",
    class_id: "cls-uuid-0004",
    class_name: "2nd Grade",
    section: "B",
    category_id: "cat-uuid-0001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    parent_guardian_name: "N. Mohan Rao",
    parent_phone: "98854 11223",
    institution_contact_number: "0891-2518811",
    email: null,
    date_of_birth: "2018-09-17",
    gender: "Female",
    student_status: "ACTIVE",
    created_at: "2026-11-17T11:15:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0003",
  },
  // 14. Juniors - 2 (CAT-03) - Sri Chaitanya School, Madhurawada Campus
  {
    id: "stu-uuid-0014",
    student_code: "STU-2026-00014",
    student_name: "Y. Pavan Kalyan",
    institution_id: "ins-uuid-0001",
    institution_name: "Sri Chaitanya Techno School",
    institution_code: "INS-2026-00001",
    institution_type: "SCHOOL",
    branch_id: "brn-uuid-0002",
    branch_name: "Madhurawada Campus",
    branch_code: "BRN-2026-00002",
    class_id: "cls-uuid-0008",
    class_name: "6th Grade",
    section: "Diamond",
    category_id: "cat-uuid-0003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    parent_guardian_name: "Y. Venkateswara Rao",
    parent_phone: "99499 88776",
    institution_contact_number: "0891-2712399",
    email: null,
    date_of_birth: "2014-05-19",
    gender: "Male",
    student_status: "ACTIVE",
    created_at: "2026-11-17T15:30:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "usr-2026-0001",
  },
  // 15. Inactive Record for Status Filtering and Deactivation Testing
  {
    id: "stu-uuid-0015",
    student_code: "STU-2026-00015",
    student_name: "R. Tarun Kumar (Transferred)",
    institution_id: "ins-uuid-00012",
    institution_name: "Vikas Vidyalaya (Archived Branch)",
    institution_code: "INS-2026-00012",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    branch_code: null,
    class_id: "cls-uuid-0011",
    class_name: "9th Grade",
    section: "A",
    category_id: "cat-uuid-0004",
    category_code: "CAT-04",
    category_name: "Seniors",
    parent_guardian_name: "R. Appa Rao",
    parent_phone: "98489 00112",
    institution_contact_number: "08924-221100",
    email: null,
    date_of_birth: "2011-04-08",
    gender: "Male",
    student_status: "INACTIVE",
    created_at: "2026-11-11T12:00:00Z",
    updated_at: "2026-11-17T11:00:00Z",
    created_by: "usr-2026-0001",
  },
];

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
      const matchContact = stu.institution_contact_number.includes(q);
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
