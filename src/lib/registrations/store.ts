/**
 * Registration Management In-Memory Store & Query Engine
 * Bharatiya Samskruti Utsav 2026
 *
 * Implements:
 * 1. Pre-Registration & Fast Spot Registration
 * 2. Individual & Group/Team Registration
 * 3. Atomic Sequence-driven IDs (REG-2026-XXXXX, TEAM-2026-XXXXX)
 * 4. Multi-Competition Participation (Same student in multiple different competitions)
 * 5. Strict 4-point Duplicate Registration Detection
 * 6. Multi-faceted Filtering, Sorting & Pagination
 * 7. Excel Import multi-stage validation
 */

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
import { STUDENT_CATEGORIES, INITIAL_COMPETITIONS } from "@/lib/constants";
import { INITIAL_STUDENTS, INITIAL_CLASSES, getStudentById } from "@/lib/students/store";
import { INITIAL_INSTITUTIONS } from "@/lib/institutions/store";

// =====================================================================
// CUTOFF VALIDATOR HOOK (Phase 9 Integration without circular import)
// =====================================================================
type CutoffValidator = (compId: string, schedId?: string) => { is_allowed: boolean; reason?: string };
let cutoffValidatorFn: CutoffValidator | null = null;

export function registerCutoffValidator(fn: CutoffValidator | null) {
  cutoffValidatorFn = fn;
}
// =====================================================================
export const COMPETITIONS_CATALOG: Competition[] = INITIAL_COMPETITIONS.map((c, idx) => {
  // Determine participation format based on festival guidelines
  let format: "INDIVIDUAL" | "GROUP" | "BOTH" = "INDIVIDUAL";
  if (["COMP-03", "COMP-08", "COMP-09", "COMP-14"].includes(c.code)) {
    format = "GROUP";
  }

  const dayNumber = c.day === "Day 1" ? 1 : c.day === "Day 2" ? 2 : 3;

  return {
    id: `comp-${String(idx + 1).padStart(3, "0")}`,
    competition_code: c.code,
    name_telugu: c.teluguName,
    name_english: c.englishName,
    event_day: dayNumber,
    participation_format: format,
    eligible_categories: [...c.eligibleCategories] as any,
    status: "SCHEDULED",
  };
});

export function getCompetitions(): Competition[] {
  return COMPETITIONS_CATALOG;
}

export { COMPETITIONS_CATALOG as INITIAL_COMPETITIONS };

export function getCompetitionById(idOrCode: string): Competition | undefined {
  return COMPETITIONS_CATALOG.find(
    (c) => c.id === idOrCode || c.competition_code === idOrCode
  );
}

// =====================================================================
// 2. ATOMIC SEQUENCE COUNTERS
// =====================================================================
let regSequence = 16;
let teamSequence = 5;

export function getNextRegistrationCode(): string {
  regSequence += 1;
  return `REG-2026-${String(regSequence).padStart(5, "0")}`;
}

export function getNextTeamCode(): string {
  teamSequence += 1;
  return `TEAM-2026-${String(teamSequence).padStart(5, "0")}`;
}

// =====================================================================
// 3. INITIAL SEED REGISTRATIONS
// =====================================================================
/**
 * Realistic seed data illustrating:
 * - Multi-competition participation (Student STU-2026-00001 Aarav Sharma registered in COMP-01, COMP-06, COMP-12)
 * - Team registrations (COMP-03 Burrakatha, COMP-08 Quiz, COMP-09 Folk Dance)
 * - Spot registrations on event days
 * - Cancelled registration with full audit trail
 */
const initialRegistrations: Registration[] = [
  // 1. Aarav Sharma - Bhagavad Gita (Pre-Registration, Individual)
  {
    id: "reg-001",
    registration_code: "REG-2026-00001",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-001",
    competition_code: "COMP-01",
    competition_name_english: "Bhagavad Gita",
    competition_name_telugu: "భగవద్గీత",
    institution_id: "ins-001",
    institution_name: "Sri Sathya Sai Vidya Vihar",
    institution_code: "INS-2026-00001",
    branch_id: "brn-001",
    branch_name: "MVP Colony Campus",
    category_id: "cat-004",
    category_code: "CAT-04",
    category_name: "Seniors",
    event_day: 1,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-10T10:30:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-10T10:30:00Z",
    students: [
      {
        student_id: "stu-001",
        student_code: "STU-2026-00001",
        student_name: "Aarav Sharma",
        institution_id: "ins-001",
        institution_name: "Sri Sathya Sai Vidya Vihar",
        branch_id: "brn-001",
        branch_name: "MVP Colony Campus",
        class_id: "cls-g10",
        class_name: "10th Grade",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 12345",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 2. Ananya Joshi - Bhagavata Padya Parayanam (Pre-Registration, Individual)
  {
    id: "reg-002",
    registration_code: "REG-2026-00002",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-002",
    competition_code: "COMP-02",
    competition_name_english: "Bhagavata Padya Parayanam",
    competition_name_telugu: "భాగవత పద్య పారాయణం",
    institution_id: "ins-001",
    institution_name: "Sri Sathya Sai Vidya Vihar",
    institution_code: "INS-2026-00001",
    branch_id: "brn-001",
    branch_name: "MVP Colony Campus",
    category_id: "cat-001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    event_day: 1,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-10T11:15:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-10T11:15:00Z",
    students: [
      {
        student_id: "stu-002",
        student_code: "STU-2026-00002",
        student_name: "Ananya Joshi",
        institution_id: "ins-001",
        institution_name: "Sri Sathya Sai Vidya Vihar",
        branch_id: "brn-001",
        branch_name: "MVP Colony Campus",
        class_id: "cls-g02",
        class_name: "2nd Grade",
        category_id: "cat-001",
        category_code: "CAT-01",
        category_name: "Sub Juniors",
        parent_phone: "98480 23456",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 3. Sri Krishna Bala Brundam - Burrakatha (Pre-Registration, Group / Team)
  {
    id: "reg-003",
    registration_code: "REG-2026-00003",
    registration_type: "PRE_REGISTRATION",
    participation_type: "GROUP",
    competition_id: "comp-003",
    competition_code: "COMP-03",
    competition_name_english: "Burrakatha",
    competition_name_telugu: "బుర్రకథ",
    institution_id: "ins-002",
    institution_name: "Timpany School",
    institution_code: "INS-2026-00002",
    branch_id: "brn-003",
    branch_name: "CBM Compound Main Campus",
    category_id: "cat-002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    event_day: 1,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-11T14:00:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-11T14:00:00Z",
    students: [
      {
        student_id: "stu-004",
        student_code: "STU-2026-00004",
        student_name: "Aanya Verma",
        institution_id: "ins-002",
        institution_name: "Timpany School",
        branch_id: "brn-003",
        branch_name: "CBM Compound Main Campus",
        class_id: "cls-g05",
        class_name: "5th Grade",
        category_id: "cat-002",
        category_code: "CAT-02",
        category_name: "Juniors - 1",
        parent_phone: "98480 45678",
        participation_role: "TEAM_LEADER",
      },
      {
        student_id: "stu-003",
        student_code: "STU-2026-00003",
        student_name: "Rohan Reddy",
        institution_id: "ins-002",
        institution_name: "Timpany School",
        branch_id: "brn-003",
        branch_name: "CBM Compound Main Campus",
        class_id: "cls-g04",
        class_name: "4th Grade",
        category_id: "cat-002",
        category_code: "CAT-02",
        category_name: "Juniors - 1",
        parent_phone: "98480 34567",
        participation_role: "TEAM_MEMBER",
      },
      {
        student_id: "stu-005",
        student_code: "STU-2026-00005",
        student_name: "Kavya Nambiar",
        institution_id: "ins-002",
        institution_name: "Timpany School",
        branch_id: "brn-003",
        branch_name: "CBM Compound Main Campus",
        class_id: "cls-g05",
        class_name: "5th Grade",
        category_id: "cat-002",
        category_code: "CAT-02",
        category_name: "Juniors - 1",
        parent_phone: "98480 56789",
        participation_role: "TEAM_MEMBER",
      },
    ],
    team: {
      id: "team-001",
      team_code: "TEAM-2026-00001",
      team_name: "Sri Krishna Bala Brundam",
      registration_id: "reg-003",
      competition_id: "comp-003",
      institution_id: "ins-002",
      branch_id: "brn-003",
      team_leader_student_id: "stu-004",
      team_leader_name: "Aanya Verma",
      member_count: 3,
      members: [
        {
          student_id: "stu-004",
          student_code: "STU-2026-00004",
          student_name: "Aanya Verma",
          class_name: "5th Grade",
          category_name: "Juniors - 1",
          parent_phone: "98480 45678",
          member_role: "LEADER",
        },
        {
          student_id: "stu-003",
          student_code: "STU-2026-00003",
          student_name: "Rohan Reddy",
          class_name: "4th Grade",
          category_name: "Juniors - 1",
          parent_phone: "98480 34567",
          member_role: "MEMBER",
        },
        {
          student_id: "stu-005",
          student_code: "STU-2026-00005",
          student_name: "Kavya Nambiar",
          class_name: "5th Grade",
          category_name: "Juniors - 1",
          parent_phone: "98480 56789",
          member_role: "MEMBER",
        },
      ],
    },
  },

  // 4. Aditya Iyer - Ramayanam (Spot Registration on Day 1, Individual)
  {
    id: "reg-004",
    registration_code: "REG-2026-00004",
    registration_type: "SPOT_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-004",
    competition_code: "COMP-04",
    competition_name_english: "Ramayanam",
    competition_name_telugu: "రామాయణం",
    institution_id: "ins-004",
    institution_name: "Delhi Public School",
    institution_code: "INS-2026-00004",
    branch_id: "brn-006",
    branch_name: "Steel Plant Campus",
    category_id: "cat-004",
    category_code: "CAT-04",
    category_name: "Seniors",
    event_day: 1,
    registration_status: "CONFIRMED",
    registered_at: "2026-12-17T08:45:00Z",
    registered_by: "usr-reg-01",
    registered_by_name: "Suresh Babu",
    updated_at: "2026-12-17T08:45:00Z",
    students: [
      {
        student_id: "stu-007",
        student_code: "STU-2026-00007",
        student_name: "Aditya Iyer",
        institution_id: "ins-004",
        institution_name: "Delhi Public School",
        branch_id: "brn-006",
        branch_name: "Steel Plant Campus",
        class_id: "cls-g09",
        class_name: "9th Grade",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 78901",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 5. Tanvi Kulkarni - Bharatiya Vignana Vaibhavam (Pre-Registration, Individual)
  {
    id: "reg-005",
    registration_code: "REG-2026-00005",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-005",
    competition_code: "COMP-05",
    competition_name_english: "Bharatiya Vignana Vaibhavam",
    competition_name_telugu: "భారతీయ విజ్ఞాన వైభవం",
    institution_id: "ins-003",
    institution_name: "Little Angels School",
    institution_code: "INS-2026-00003",
    branch_id: "brn-004",
    branch_name: "Sector 9 Campus",
    category_id: "cat-003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    event_day: 1,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-12T09:20:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-12T09:20:00Z",
    students: [
      {
        student_id: "stu-006",
        student_code: "STU-2026-00006",
        student_name: "Tanvi Kulkarni",
        institution_id: "ins-003",
        institution_name: "Little Angels School",
        branch_id: "brn-004",
        branch_name: "Sector 9 Campus",
        class_id: "cls-g07",
        class_name: "7th Grade",
        category_id: "cat-003",
        category_code: "CAT-03",
        category_name: "Juniors - 2",
        parent_phone: "98480 67890",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 6. Aarav Sharma - Harikatha Paatalu (Pre-Registration, MULTIPLE COMPETITION ENTRY #2)
  {
    id: "reg-006",
    registration_code: "REG-2026-00006",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-006",
    competition_code: "COMP-06",
    competition_name_english: "Harikatha Paatalu",
    competition_name_telugu: "హరికథ పాటలు",
    institution_id: "ins-001",
    institution_name: "Sri Sathya Sai Vidya Vihar",
    institution_code: "INS-2026-00001",
    branch_id: "brn-001",
    branch_name: "MVP Colony Campus",
    category_id: "cat-004",
    category_code: "CAT-04",
    category_name: "Seniors",
    event_day: 2,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-12T15:10:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-12T15:10:00Z",
    students: [
      {
        student_id: "stu-001", // SAME STUDENT REUSED
        student_code: "STU-2026-00001",
        student_name: "Aarav Sharma",
        institution_id: "ins-001",
        institution_name: "Sri Sathya Sai Vidya Vihar",
        branch_id: "brn-001",
        branch_name: "MVP Colony Campus",
        class_id: "cls-g10",
        class_name: "10th Grade",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 12345",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 7. Rahul Sen - Rama Katha Sudha (Spot Registration on Day 2, Individual)
  {
    id: "reg-007",
    registration_code: "REG-2026-00007",
    registration_type: "SPOT_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-007",
    competition_code: "COMP-07",
    competition_name_english: "Rama Katha Sudha",
    competition_name_telugu: "రామకథా సుధ",
    institution_id: "ins-006",
    institution_name: "Bhavans Public School",
    institution_code: "INS-2026-00006",
    branch_id: null,
    branch_name: null,
    category_id: "cat-003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    event_day: 2,
    registration_status: "CONFIRMED",
    registered_at: "2026-12-18T09:10:00Z",
    registered_by: "usr-reg-01",
    registered_by_name: "Suresh Babu",
    updated_at: "2026-12-18T09:10:00Z",
    students: [
      {
        student_id: "stu-010",
        student_code: "STU-2026-00010",
        student_name: "Rahul Sen",
        institution_id: "ins-006",
        institution_name: "Bhavans Public School",
        branch_id: null,
        branch_name: null,
        class_id: "cls-g07",
        class_name: "7th Grade",
        category_id: "cat-003",
        category_code: "CAT-03",
        category_name: "Juniors - 2",
        parent_phone: "98480 01234",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 8. Vivekananda Scholars - Quiz (Jnana Sangamam) (Pre-Registration, Group / Team)
  {
    id: "reg-008",
    registration_code: "REG-2026-00008",
    registration_type: "PRE_REGISTRATION",
    participation_type: "GROUP",
    competition_id: "comp-008",
    competition_code: "COMP-08",
    competition_name_english: "Quiz (Jnana Sangamam)",
    competition_name_telugu: "జ్ఞాన సంగమం",
    institution_id: "ins-005",
    institution_name: "Kendriya Vidyalaya",
    institution_code: "INS-2026-00005",
    branch_id: "brn-008",
    branch_name: "Waltair Main Campus",
    category_id: "cat-004",
    category_code: "CAT-04",
    category_name: "Seniors",
    event_day: 2,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-13T16:45:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-13T16:45:00Z",
    students: [
      {
        student_id: "stu-008",
        student_code: "STU-2026-00008",
        student_name: "Diya Pillai",
        institution_id: "ins-005",
        institution_name: "Kendriya Vidyalaya",
        branch_id: "brn-008",
        branch_name: "Waltair Main Campus",
        class_id: "cls-g09",
        class_name: "9th Grade",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 89012",
        participation_role: "TEAM_LEADER",
      },
      {
        student_id: "stu-009",
        student_code: "STU-2026-00009",
        student_name: "Kabir Mehta",
        institution_id: "ins-005",
        institution_name: "Kendriya Vidyalaya",
        branch_id: "brn-008",
        branch_name: "Waltair Main Campus",
        class_id: "cls-g08",
        class_name: "8th Grade",
        category_id: "cat-003",
        category_code: "CAT-03",
        category_name: "Juniors - 2",
        parent_phone: "98480 90123",
        participation_role: "TEAM_MEMBER",
      },
    ],
    team: {
      id: "team-002",
      team_code: "TEAM-2026-00002",
      team_name: "Vivekananda Scholars",
      registration_id: "reg-008",
      competition_id: "comp-008",
      institution_id: "ins-005",
      branch_id: "brn-008",
      team_leader_student_id: "stu-008",
      team_leader_name: "Diya Pillai",
      member_count: 2,
      members: [
        {
          student_id: "stu-008",
          student_code: "STU-2026-00008",
          student_name: "Diya Pillai",
          class_name: "9th Grade",
          category_name: "Seniors",
          parent_phone: "98480 89012",
          member_role: "LEADER",
        },
        {
          student_id: "stu-009",
          student_code: "STU-2026-00009",
          student_name: "Kabir Mehta",
          class_name: "8th Grade",
          category_name: "Juniors - 2",
          parent_phone: "98480 90123",
          member_role: "MEMBER",
        },
      ],
    },
  },

  // 9. Natya Tarangini - Janapada Nrutyalu (Pre-Registration, Group / Team)
  {
    id: "reg-009",
    registration_code: "REG-2026-00009",
    registration_type: "PRE_REGISTRATION",
    participation_type: "GROUP",
    competition_id: "comp-009",
    competition_code: "COMP-09",
    competition_name_english: "Janapada Nrutyalu",
    competition_name_telugu: "జానపద నృత్యాలు",
    institution_id: "ins-003",
    institution_name: "Little Angels School",
    institution_code: "INS-2026-00003",
    branch_id: "brn-004",
    branch_name: "Sector 9 Campus",
    category_id: "cat-002",
    category_code: "CAT-02",
    category_name: "Juniors - 1",
    event_day: 2,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-14T11:20:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-14T11:20:00Z",
    students: [
      {
        student_id: "stu-006",
        student_code: "STU-2026-00006",
        student_name: "Tanvi Kulkarni",
        institution_id: "ins-003",
        institution_name: "Little Angels School",
        branch_id: "brn-004",
        branch_name: "Sector 9 Campus",
        class_id: "cls-g07",
        class_name: "7th Grade",
        category_id: "cat-003",
        category_code: "CAT-03",
        category_name: "Juniors - 2",
        parent_phone: "98480 67890",
        participation_role: "TEAM_LEADER",
      },
    ],
    team: {
      id: "team-003",
      team_code: "TEAM-2026-00003",
      team_name: "Natya Tarangini",
      registration_id: "reg-009",
      competition_id: "comp-009",
      institution_id: "ins-003",
      branch_id: "brn-004",
      team_leader_student_id: "stu-006",
      team_leader_name: "Tanvi Kulkarni",
      member_count: 1,
      members: [
        {
          student_id: "stu-006",
          student_code: "STU-2026-00006",
          student_name: "Tanvi Kulkarni",
          class_name: "7th Grade",
          category_name: "Juniors - 2",
          parent_phone: "98480 67890",
          member_role: "LEADER",
        },
      ],
    },
  },

  // 10. Sneha Patel - Story Telling (Cancelled Registration, Audit Trail)
  {
    id: "reg-010",
    registration_code: "REG-2026-00010",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-010",
    competition_code: "COMP-10",
    competition_name_english: "Story Telling",
    competition_name_telugu: "కథా వాచనం",
    institution_id: "ins-001",
    institution_name: "Sri Sathya Sai Vidya Vihar",
    institution_code: "INS-2026-00001",
    branch_id: "brn-002",
    branch_name: "Gajuwaka Campus",
    category_id: "cat-001",
    category_code: "CAT-01",
    category_name: "Sub Juniors",
    event_day: 3,
    registration_status: "CANCELLED",
    cancellation_reason: "Parent requested withdrawal due to family medical travel",
    cancelled_at: "2026-11-15T10:00:00Z",
    cancelled_by: "usr-admin-01",
    cancelled_by_name: "Kameswara Rao",
    registered_at: "2026-11-14T12:00:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-15T10:00:00Z",
    students: [
      {
        student_id: "stu-015",
        student_code: "STU-2026-00015",
        student_name: "Sneha Patel",
        institution_id: "ins-001",
        institution_name: "Sri Sathya Sai Vidya Vihar",
        branch_id: "brn-002",
        branch_name: "Gajuwaka Campus",
        class_id: "cls-g01",
        class_name: "1st Grade",
        category_id: "cat-001",
        category_code: "CAT-01",
        category_name: "Sub Juniors",
        parent_phone: "98480 54321",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 11. Ishaan Nair - Craft Work (Pre-Registration, Individual)
  {
    id: "reg-011",
    registration_code: "REG-2026-00011",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-011",
    competition_code: "COMP-11",
    competition_name_english: "Craft Work",
    competition_name_telugu: "క్రాఫ్ట్ వర్క్",
    institution_id: "ins-002",
    institution_name: "Timpany School",
    institution_code: "INS-2026-00002",
    branch_id: "brn-003",
    branch_name: "CBM Compound Main Campus",
    category_id: "cat-003",
    category_code: "CAT-03",
    category_name: "Juniors - 2",
    event_day: 3,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-15T14:30:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-15T14:30:00Z",
    students: [
      {
        student_id: "stu-014",
        student_code: "STU-2026-00014",
        student_name: "Ishaan Nair",
        institution_id: "ins-002",
        institution_name: "Timpany School",
        branch_id: "brn-003",
        branch_name: "CBM Compound Main Campus",
        class_id: "cls-g06",
        class_name: "6th Grade",
        category_id: "cat-003",
        category_code: "CAT-03",
        category_name: "Juniors - 2",
        parent_phone: "98480 43210",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 12. Aarav Sharma - Retro Indian Dressing (Pre-Registration, MULTIPLE COMPETITION ENTRY #3)
  {
    id: "reg-012",
    registration_code: "REG-2026-00012",
    registration_type: "PRE_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-012",
    competition_code: "COMP-12",
    competition_name_english: "Retro Indian Dressing (80's)",
    competition_name_telugu: "రెట్రో ఇండియన్ డ్రెస్సింగ్ (80's)",
    institution_id: "ins-001",
    institution_name: "Sri Sathya Sai Vidya Vihar",
    institution_code: "INS-2026-00001",
    branch_id: "brn-001",
    branch_name: "MVP Colony Campus",
    category_id: "cat-004",
    category_code: "CAT-04",
    category_name: "Seniors",
    event_day: 3,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-15T16:00:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-15T16:00:00Z",
    students: [
      {
        student_id: "stu-001", // SAME STUDENT REUSED FOR 3RD COMPETITION
        student_code: "STU-2026-00001",
        student_name: "Aarav Sharma",
        institution_id: "ins-001",
        institution_name: "Sri Sathya Sai Vidya Vihar",
        branch_id: "brn-001",
        branch_name: "MVP Colony Campus",
        class_id: "cls-g10",
        class_name: "10th Grade",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 12345",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 13. Divya Teja - Elocution (Spot Registration on Day 3, College Student)
  {
    id: "reg-013",
    registration_code: "REG-2026-00013",
    registration_type: "SPOT_REGISTRATION",
    participation_type: "INDIVIDUAL",
    competition_id: "comp-013",
    competition_code: "COMP-13",
    competition_name_english: "Elocution",
    competition_name_telugu: "వక్తృత్వం",
    institution_id: "ins-007",
    institution_name: "Gayatri Vidya Parishad Degree College",
    institution_code: "INS-2026-00007",
    branch_id: "brn-009",
    branch_name: "Rushikonda Campus",
    category_id: "cat-005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    event_day: 3,
    registration_status: "CONFIRMED",
    registered_at: "2026-12-19T08:30:00Z",
    registered_by: "usr-reg-01",
    registered_by_name: "Suresh Babu",
    updated_at: "2026-12-19T08:30:00Z",
    students: [
      {
        student_id: "stu-011",
        student_code: "STU-2026-00011",
        student_name: "Divya Teja",
        institution_id: "ins-007",
        institution_name: "Gayatri Vidya Parishad Degree College",
        branch_id: "brn-009",
        branch_name: "Rushikonda Campus",
        class_id: "cls-deg",
        class_name: "Degree",
        category_id: "cat-005",
        category_code: "CAT-05",
        category_name: "Super Seniors",
        parent_phone: "98480 13579",
        participation_role: "PARTICIPANT",
      },
    ],
  },

  // 14. Prerana Narthaki - Inspirational Song Dances (Pre-Registration, Group / Team)
  {
    id: "reg-014",
    registration_code: "REG-2026-00014",
    registration_type: "PRE_REGISTRATION",
    participation_type: "GROUP",
    competition_id: "comp-014",
    competition_code: "COMP-14",
    competition_name_english: "Inspirational Song Dances",
    competition_name_telugu: "ప్రేరణ",
    institution_id: "ins-008",
    institution_name: "Bullayya College",
    institution_code: "INS-2026-00008",
    branch_id: null,
    branch_name: null,
    category_id: "cat-005",
    category_code: "CAT-05",
    category_name: "Super Seniors",
    event_day: 3,
    registration_status: "CONFIRMED",
    registered_at: "2026-11-16T11:00:00Z",
    registered_by: "usr-admin-01",
    registered_by_name: "Kameswara Rao",
    updated_at: "2026-11-16T11:00:00Z",
    students: [
      {
        student_id: "stu-012",
        student_code: "STU-2026-00012",
        student_name: "Sai Vignesh",
        institution_id: "ins-008",
        institution_name: "Bullayya College",
        branch_id: null,
        branch_name: null,
        class_id: "cls-int2",
        class_name: "Intermediate 2nd Year",
        category_id: "cat-004",
        category_code: "CAT-04",
        category_name: "Seniors",
        parent_phone: "98480 24680",
        participation_role: "TEAM_LEADER",
      },
    ],
    team: {
      id: "team-004",
      team_code: "TEAM-2026-00004",
      team_name: "Prerana Narthaki",
      registration_id: "reg-014",
      competition_id: "comp-014",
      institution_id: "ins-008",
      branch_id: null,
      team_leader_student_id: "stu-012",
      team_leader_name: "Sai Vignesh",
      member_count: 1,
      members: [
        {
          student_id: "stu-012",
          student_code: "STU-2026-00012",
          student_name: "Sai Vignesh",
          class_name: "Intermediate 2nd Year",
          category_name: "Seniors",
          parent_phone: "98480 24680",
          member_role: "LEADER",
        },
      ],
    },
  },
];

// Global in-memory list
const registrations: Registration[] = [...initialRegistrations];

export { initialRegistrations as INITIAL_REGISTRATIONS };

export const INITIAL_TEAMS = initialRegistrations
  .filter((r) => r.team)
  .map((r) => ({
    id: r.team!.id,
    team_code: r.team!.team_code,
    team_name: r.team!.team_name,
    competition_id: r.competition_id,
    competition_code: r.competition_code,
    institution_id: r.institution_id,
    institution_name: r.institution_name,
    category_name: r.category_name,
    member_count: r.team!.member_count || (r.team!.members ? r.team!.members.length : 1),
    members: r.team!.members || [],
    created_at: r.registered_at,
  }));

// =====================================================================
// 4. DUPLICATE REGISTRATION DETECTION
// =====================================================================
/**
 * CRITICAL BUSINESS RULE:
 * A duplicate registration warning occurs ONLY when ALL 4 CONDITIONS MATCH:
 * 1. Student Name (case-insensitive & trimmed)
 * 2. Institution ID
 * 3. Class Name (case-insensitive & trimmed)
 * 4. Competition ID
 *
 * DO NOT flag duplicate if:
 * - Student name matches but institution differs.
 * - Institution matches but class differs.
 * - Student name, institution, and class match BUT competition differs!
 * - Two students have identical names but belong to different parents/phone or different classes.
 */
export function checkDuplicateRegistration(
  params: DuplicateCheckParams
): DuplicateCheckResult {
  const normName = params.studentName.trim().toLowerCase();
  const normClass = params.className.trim().toLowerCase();

  // Search active/confirmed registrations
  const match = registrations.find((reg) => {
    // Only check active registrations (cancelled ones do not block new registrations)
    if (reg.registration_status !== "CONFIRMED") return false;

    // Condition 4: Competition must match
    if (reg.competition_id !== params.competitionId) return false;

    // Condition 2: Institution must match
    if (reg.institution_id !== params.institutionId) return false;

    // Check each student associated with this registration
    return reg.students.some((st) => {
      // Condition 1: Student Name must match
      const stNormName = st.student_name.trim().toLowerCase();
      const nameMatches = stNormName === normName;

      // Condition 3: Class Name must match
      const stNormClass = st.class_name.trim().toLowerCase();
      const classMatches = stNormClass === normClass;

      return nameMatches && classMatches;
    });
  });

  if (match) {
    return {
      isDuplicate: true,
      matchedRegistration: match,
      matchedOn: `Student Name: "${params.studentName}", Institution: "${match.institution_name}", Class: "${params.className}", Competition: "${match.competition_name_english}"`,
      message: `A confirmed registration (${match.registration_code}) already exists for ${params.studentName} from ${match.institution_name} in ${match.competition_name_english}.`,
    };
  }

  return {
    isDuplicate: false,
    matchedRegistration: null,
  };
}

// =====================================================================
// 5. QUERY & FILTER ENGINE
// =====================================================================
export function getRegistrations(params: RegistrationFilterParams = {}): {
  data: Registration[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
} {
  let filtered = [...registrations];

  // 1. Text Search (Registration Code, Student ID, Student Name, Team Name, Institution Name, Competition Name, Parent Phone)
  if (params.query && params.query.trim() !== "") {
    const q = params.query.trim().toLowerCase();
    filtered = filtered.filter((r) => {
      const matchCode = r.registration_code.toLowerCase().includes(q);
      const matchInst = r.institution_name.toLowerCase().includes(q);
      const matchComp =
        r.competition_name_english.toLowerCase().includes(q) ||
        r.competition_name_telugu.toLowerCase().includes(q) ||
        r.competition_code.toLowerCase().includes(q);
      const matchTeam = r.team ? r.team.team_name.toLowerCase().includes(q) : false;
      const matchStudents = r.students.some(
        (st) =>
          st.student_name.toLowerCase().includes(q) ||
          st.student_code.toLowerCase().includes(q) ||
          st.parent_phone.includes(q)
      );

      return matchCode || matchInst || matchComp || matchTeam || matchStudents;
    });
  }

  // 2. Registration Type Filter (PRE_REGISTRATION / SPOT_REGISTRATION)
  if (params.registrationType && params.registrationType !== "ALL") {
    filtered = filtered.filter((r) => r.registration_type === params.registrationType);
  }

  // 3. Participation Type Filter (INDIVIDUAL / GROUP)
  if (params.participationType && params.participationType !== "ALL") {
    filtered = filtered.filter((r) => r.participation_type === params.participationType);
  }

  // 4. Competition Filter
  if (params.competitionId && params.competitionId !== "ALL") {
    filtered = filtered.filter(
      (r) => r.competition_id === params.competitionId || r.competition_code === params.competitionId
    );
  }

  // 5. Institution Filter
  if (params.institutionId && params.institutionId !== "ALL") {
    filtered = filtered.filter((r) => r.institution_id === params.institutionId);
  }

  // 6. Branch Filter
  if (params.branchId && params.branchId !== "ALL") {
    filtered = filtered.filter((r) => r.branch_id === params.branchId);
  }

  // 7. Category Filter
  if (params.categoryId && params.categoryId !== "ALL") {
    filtered = filtered.filter(
      (r) => r.category_id === params.categoryId || r.category_code === params.categoryId
    );
  }

  // 8. Event Day Filter (1, 2, 3)
  if (params.eventDay && params.eventDay !== "ALL") {
    filtered = filtered.filter((r) => r.event_day === Number(params.eventDay));
  }

  // 9. Status Filter (CONFIRMED / CANCELLED)
  if (params.status && params.status !== "ALL") {
    filtered = filtered.filter((r) => r.registration_status === params.status);
  }

  // Sorting
  const sortBy = params.sortBy || "registered_at";
  const sortOrder = params.sortOrder || "desc";

  filtered.sort((a, b) => {
    let compA: any = a.registered_at;
    let compB: any = b.registered_at;

    if (sortBy === "registration_code") {
      compA = a.registration_code;
      compB = b.registration_code;
    } else if (sortBy === "competition") {
      compA = a.competition_name_english;
      compB = b.competition_name_english;
    } else if (sortBy === "institution") {
      compA = a.institution_name;
      compB = b.institution_name;
    } else if (sortBy === "status") {
      compA = a.registration_status;
      compB = b.registration_status;
    }

    if (compA < compB) return sortOrder === "asc" ? -1 : 1;
    if (compA > compB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const page = params.page || 1;
  const pageSize = params.pageSize || 10;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const startIndex = (page - 1) * pageSize;
  const paginatedData = filtered.slice(startIndex, startIndex + pageSize);

  return {
    data: paginatedData,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export function getRegistrationById(idOrCode: string): Registration | undefined {
  return registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );
}

// =====================================================================
// 6. CREATE INDIVIDUAL REGISTRATION
// =====================================================================
export function createIndividualRegistration(
  input: IndividualRegistrationInput,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  // 1. Verify Student exists
  const student = getStudentById(input.studentId);
  if (!student) {
    return { success: false, error: "Selected student record not found in the master database." };
  }

  // 2. Verify Competition exists
  const competition = getCompetitionById(input.competitionId);
  if (!competition) {
    return { success: false, error: "Selected competition not found." };
  }

  // 3. Verify Competition Category Eligibility
  const isEligible = competition.eligible_categories.includes(student.category_name);
  if (!isEligible) {
    return {
      success: false,
      error: `Student category "${student.category_name}" is not eligible for ${competition.name_english}. Eligible categories: ${competition.eligible_categories.join(", ")}.`,
    };
  }

  // 4. Duplicate Check (Critical 4-point rule)
  const dupCheck = checkDuplicateRegistration({
    studentName: student.student_name,
    institutionId: student.institution_id,
    className: student.class_name,
    competitionId: competition.id,
    studentId: student.id,
  });

  if (dupCheck.isDuplicate) {
    return {
      success: false,
      error: dupCheck.message || "Duplicate registration detected for this student and competition.",
    };
  }

  // 4b. Phase 9 Backend Cutoff Enforcement (Authoritative Server Deadline Check)
  if (cutoffValidatorFn) {
    const cutoffCheck = cutoffValidatorFn(competition.id, (input as any).scheduleId);
    if (!cutoffCheck.is_allowed) {
      return {
        success: false,
        error: cutoffCheck.reason || `Registration Closed: The registration deadline for ${competition.name_english} has passed.`,
      };
    }
  }

  // 5. Generate Atomic Registration ID
  const newRegistrationCode = getNextRegistrationCode();

  const newReg: Registration = {
    id: `reg-${Date.now()}`,
    registration_code: newRegistrationCode,
    registration_type: input.registrationType,
    participation_type: "INDIVIDUAL",
    competition_id: competition.id,
    competition_code: competition.competition_code,
    competition_name_english: competition.name_english,
    competition_name_telugu: competition.name_telugu,
    institution_id: student.institution_id,
    institution_name: student.institution_name,
    institution_code: student.institution_code,
    branch_id: student.branch_id,
    branch_name: student.branch_name,
    category_id: student.category_id,
    category_code: student.category_code,
    category_name: student.category_name,
    event_day: input.eventDay || competition.event_day,
    registration_status: "CONFIRMED",
    registered_at: new Date().toISOString(),
    registered_by: "usr-admin",
    registered_by_name: actorName,
    updated_at: new Date().toISOString(),
    students: [
      {
        student_id: student.id,
        student_code: student.student_code,
        student_name: student.student_name,
        institution_id: student.institution_id,
        institution_name: student.institution_name,
        branch_id: student.branch_id,
        branch_name: student.branch_name,
        class_id: student.class_id,
        class_name: student.class_name,
        category_id: student.category_id,
        category_code: student.category_code,
        category_name: student.category_name,
        parent_phone: student.parent_phone,
        participation_role: "PARTICIPANT",
      },
    ],
  };

  registrations.unshift(newReg);
  return { success: true, data: newReg };
}

// =====================================================================
// 7. CREATE GROUP / TEAM REGISTRATION
// =====================================================================
export function createGroupRegistration(
  input: GroupRegistrationInput,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  // 1. Validate team members count
  if (!input.memberStudentIds || input.memberStudentIds.length === 0) {
    return { success: false, error: "At least one team member must be selected." };
  }

  // 2. Prevent duplicate members in the same team
  const uniqueMemberIds = Array.from(new Set(input.memberStudentIds));
  if (uniqueMemberIds.length !== input.memberStudentIds.length) {
    return { success: false, error: "The same student cannot be added twice to the same team." };
  }

  // 3. Verify Competition exists
  const competition = getCompetitionById(input.competitionId);
  if (!competition) {
    return { success: false, error: "Selected competition not found." };
  }

  // 4. Retrieve member student records
  const memberStudents = uniqueMemberIds
    .map((id) => getStudentById(id))
    .filter(Boolean) as ReturnType<typeof getStudentById>[];

  if (memberStudents.length !== uniqueMemberIds.length) {
    return { success: false, error: "One or more selected students could not be found." };
  }

  // 5. Verify all members belong to the selected institution
  const invalidInstitutionMember = memberStudents.find(
    (s) => s?.institution_id !== input.institutionId
  );
  if (invalidInstitutionMember) {
    return {
      success: false,
      error: `Member "${invalidInstitutionMember.student_name}" does not belong to the selected institution. All team members must belong to the same institution.`,
    };
  }

  // 6. Verify all members satisfy competition category eligibility
  for (const s of memberStudents) {
    if (s && !competition.eligible_categories.includes(s.category_name)) {
      return {
        success: false,
        error: `Team member "${s.student_name}" (${s.category_name}) is not eligible for ${competition.name_english}. Eligible: ${competition.eligible_categories.join(", ")}.`,
      };
    }
  }

  // 7. Check duplicates for all members in this competition
  for (const s of memberStudents) {
    if (s) {
      const dup = checkDuplicateRegistration({
        studentName: s.student_name,
        institutionId: s.institution_id,
        className: s.class_name,
        competitionId: competition.id,
        studentId: s.id,
      });
      if (dup.isDuplicate) {
        return {
          success: false,
          error: `Team member "${s.student_name}" is already registered for this competition (${dup.matchedRegistration?.registration_code}).`,
        };
      }
    }
  }

  // 7b. Phase 9 Backend Cutoff Enforcement (Authoritative Server Deadline Check)
  if (cutoffValidatorFn) {
    const cutoffCheck = cutoffValidatorFn(competition.id, (input as any).scheduleId);
    if (!cutoffCheck.is_allowed) {
      return {
        success: false,
        error: cutoffCheck.reason || `Registration Closed: The registration deadline for ${competition.name_english} has passed.`,
      };
    }
  }

  // 8. Generate atomic identifiers
  const newRegistrationCode = getNextRegistrationCode();
  const newTeamCode = getNextTeamCode();

  const primaryStudent = memberStudents[0]!;
  const leaderId = input.teamLeaderStudentId || primaryStudent.id;
  const leader = memberStudents.find((s) => s?.id === leaderId) || primaryStudent;

  const regStudents = memberStudents.map((s) => ({
    student_id: s!.id,
    student_code: s!.student_code,
    student_name: s!.student_name,
    institution_id: s!.institution_id,
    institution_name: s!.institution_name,
    branch_id: s!.branch_id,
    branch_name: s!.branch_name,
    class_id: s!.class_id,
    class_name: s!.class_name,
    category_id: s!.category_id,
    category_code: s!.category_code,
    category_name: s!.category_name,
    parent_phone: s!.parent_phone,
    participation_role: (s!.id === leaderId ? "TEAM_LEADER" : "TEAM_MEMBER") as any,
  }));

  const teamMembers = memberStudents.map((s) => ({
    student_id: s!.id,
    student_code: s!.student_code,
    student_name: s!.student_name,
    class_name: s!.class_name,
    category_name: s!.category_name,
    parent_phone: s!.parent_phone,
    member_role: (s!.id === leaderId ? "LEADER" : "MEMBER") as any,
  }));

  const newRegId = `reg-${Date.now()}`;

  const newReg: Registration = {
    id: newRegId,
    registration_code: newRegistrationCode,
    registration_type: input.registrationType,
    participation_type: "GROUP",
    competition_id: competition.id,
    competition_code: competition.competition_code,
    competition_name_english: competition.name_english,
    competition_name_telugu: competition.name_telugu,
    institution_id: primaryStudent.institution_id,
    institution_name: primaryStudent.institution_name,
    institution_code: primaryStudent.institution_code,
    branch_id: input.branchId || primaryStudent.branch_id,
    branch_name: primaryStudent.branch_name,
    category_id: leader.category_id,
    category_code: leader.category_code,
    category_name: leader.category_name,
    event_day: input.eventDay || competition.event_day,
    registration_status: "CONFIRMED",
    registered_at: new Date().toISOString(),
    registered_by: "usr-admin",
    registered_by_name: actorName,
    updated_at: new Date().toISOString(),
    students: regStudents,
    team: {
      id: `team-${Date.now()}`,
      team_code: newTeamCode,
      team_name: input.teamName,
      registration_id: newRegId,
      competition_id: competition.id,
      institution_id: primaryStudent.institution_id,
      branch_id: input.branchId || primaryStudent.branch_id,
      team_leader_student_id: leaderId,
      team_leader_name: leader.student_name,
      member_count: memberStudents.length,
      members: teamMembers,
    },
  };

  registrations.unshift(newReg);
  return { success: true, data: newReg };
}

// =====================================================================
// 8. CANCEL REGISTRATION (Soft Deactivation with Audit Trail)
// =====================================================================
export function cancelRegistration(
  idOrCode: string,
  reason: string,
  actorName: string = "Admin User"
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );

  if (!reg) {
    return { success: false, error: "Registration not found." };
  }

  if (reg.registration_status === "CANCELLED") {
    return { success: false, error: "Registration is already cancelled." };
  }

  if (!reason || reason.trim().length < 5) {
    return { success: false, error: "Please provide a valid cancellation reason (minimum 5 characters)." };
  }

  reg.registration_status = "CANCELLED";
  reg.cancellation_reason = reason.trim();
  reg.cancelled_at = new Date().toISOString();
  reg.cancelled_by = "usr-admin";
  reg.cancelled_by_name = actorName;
  reg.updated_at = new Date().toISOString();

  return { success: true, data: reg };
}

// =====================================================================
// 9. UPDATE REGISTRATION
// =====================================================================
export function updateRegistration(
  idOrCode: string,
  data: Partial<Registration>
): { success: boolean; data?: Registration; error?: string } {
  const reg = registrations.find(
    (r) => r.id === idOrCode || r.registration_code === idOrCode
  );

  if (!reg) {
    return { success: false, error: "Registration not found." };
  }

  // Preserve permanent Registration Code and Registration ID
  if (data.team && reg.team) {
    reg.team.team_name = data.team.team_name || reg.team.team_name;
  }

  reg.updated_at = new Date().toISOString();
  return { success: true, data: reg };
}

// =====================================================================
// 10. REGISTRATION STATS & ANALYTICS
// =====================================================================
export function getRegistrationStats(): RegistrationStats {
  const totalRegistrations = registrations.length;
  const preRegistrations = registrations.filter(
    (r) => r.registration_type === "PRE_REGISTRATION"
  ).length;
  const spotRegistrations = registrations.filter(
    (r) => r.registration_type === "SPOT_REGISTRATION"
  ).length;
  const individualRegistrations = registrations.filter(
    (r) => r.participation_type === "INDIVIDUAL"
  ).length;
  const groupRegistrations = registrations.filter(
    (r) => r.participation_type === "GROUP"
  ).length;
  const confirmedRegistrations = registrations.filter(
    (r) => r.registration_status === "CONFIRMED"
  ).length;
  const cancelledRegistrations = registrations.filter(
    (r) => r.registration_status === "CANCELLED"
  ).length;

  // Breakdown by competition
  const byCompetition = COMPETITIONS_CATALOG.map((c) => {
    const count = registrations.filter(
      (r) => r.competition_id === c.id && r.registration_status === "CONFIRMED"
    ).length;
    return {
      competitionCode: c.competition_code,
      nameEnglish: c.name_english,
      nameTelugu: c.name_telugu,
      count,
      eventDay: c.event_day,
    };
  });

  // Breakdown by institution
  const instMap: Record<string, number> = {};
  registrations.forEach((r) => {
    if (r.registration_status === "CONFIRMED") {
      instMap[r.institution_name] = (instMap[r.institution_name] || 0) + 1;
    }
  });
  const byInstitution = Object.entries(instMap)
    .map(([institutionName, count]) => ({ institutionName, count }))
    .sort((a, b) => b.count - a.count);

  // Breakdown by category
  const byCategory = STUDENT_CATEGORIES.map((cat) => {
    const count = registrations.filter(
      (r) => r.category_name === cat.name && r.registration_status === "CONFIRMED"
    ).length;
    return {
      categoryName: cat.name as any,
      count,
    };
  });

  // Breakdown by day
  const byDay = [1, 2, 3].map((d) => {
    const count = registrations.filter(
      (r) => r.event_day === d && r.registration_status === "CONFIRMED"
    ).length;
    return {
      dayNumber: d,
      count,
    };
  });

  return {
    totalRegistrations,
    preRegistrations,
    spotRegistrations,
    individualRegistrations,
    groupRegistrations,
    confirmedRegistrations,
    cancelledRegistrations,
    byCompetition,
    byInstitution,
    byCategory,
    byDay,
  };
}

// =====================================================================
// 11. EXCEL IMPORT MULTI-STAGE VALIDATION ENGINE
// =====================================================================
export function validateExcelImportData(
  rawRows: Array<Record<string, any>>
): ExcelImportValidationResult {
  const allInstitutions = INITIAL_INSTITUTIONS;
  const allStudents = INITIAL_STUDENTS;
  const allCompetitions = COMPETITIONS_CATALOG;
  const allClasses = INITIAL_CLASSES;

  const validatedRows: ExcelImportRow[] = [];
  let validCount = 0;
  let existingStudentsCount = 0;
  let potentialDuplicateStudentsCount = 0;
  let duplicateRegistrationsCount = 0;
  let invalidCount = 0;

  rawRows.forEach((row, index) => {
    const rowNumber = index + 2; // assuming 1-based index with header at row 1
    const errors: string[] = [];

    // Extract fields with normalization
    const studentName = String(row["Student Name"] || row["student_name"] || "").trim();
    const institutionName = String(row["Institution Name"] || row["institution_name"] || "").trim();
    const branchName = String(row["Branch Name"] || row["branch_name"] || "").trim();
    const institutionType = String(row["Institution Type"] || row["institution_type"] || "SCHOOL").toUpperCase().trim();
    const className = String(row["Class"] || row["class"] || "").trim();
    const section = String(row["Section"] || row["section"] || "").trim();
    const parentGuardianName = String(row["Parent / Guardian Name"] || row["parent_name"] || "").trim();
    const parentPhone = String(row["Parent Phone"] || row["parent_phone"] || "").trim();
    const institutionContactNumber = String(row["Institution Contact Number"] || row["contact_number"] || "").trim();
    const competitionName = String(row["Competition Name"] || row["competition_name"] || "").trim();
    const registrationType = String(row["Registration Type"] || row["registration_type"] || "PRE_REGISTRATION").toUpperCase().trim();

    // 1. Mandatory field validations
    if (!studentName) errors.push("Student Name is required");
    if (!institutionName) errors.push("Institution Name is required");
    if (!className) errors.push("Class is required");
    if (!parentPhone) errors.push("Parent Phone is required");
    if (!competitionName) errors.push("Competition Name is required");

    // 2. Institution matching
    const matchedInst = allInstitutions.find(
      (inst: any) =>
        inst.institution_name.toLowerCase() === institutionName.toLowerCase() ||
        inst.institution_code.toLowerCase() === institutionName.toLowerCase()
    );
    if (!matchedInst) {
      errors.push(`Institution "${institutionName}" not found in database`);
    }

    // 3. Class matching & category resolution
    const matchedClass = allClasses.find(
      (c: any) => c.class_name.toLowerCase() === className.toLowerCase() || c.class_code.toLowerCase() === className.toLowerCase()
    );
    if (!matchedClass) {
      errors.push(`Class "${className}" is not a recognized grade`);
    }

    // 4. Competition matching
    const matchedComp = allCompetitions.find(
      (comp: any) =>
        comp.name_english.toLowerCase() === competitionName.toLowerCase() ||
        comp.competition_code.toLowerCase() === competitionName.toLowerCase()
    );
    if (!matchedComp) {
      errors.push(`Competition "${competitionName}" not found`);
    } else if (matchedClass) {
      // Validate category eligibility
      if (!matchedComp.eligible_categories.includes(matchedClass.category_name)) {
        errors.push(
          `Category "${matchedClass.category_name}" is not eligible for ${matchedComp.name_english}`
        );
      }
    }

    // 5. Existing student identification
    let status: ExcelImportRow["status"] = "VALID";
    let matchedStudentId: string | undefined;

    if (matchedInst && matchedClass && studentName) {
      const existingStudent = allStudents.find(
        (st: any) =>
          st.institution_id === matchedInst.id &&
          st.student_name.toLowerCase() === studentName.toLowerCase() &&
          st.class_id === matchedClass.id
      );

      if (existingStudent) {
        status = "EXISTING_STUDENT";
        matchedStudentId = existingStudent.id;
        existingStudentsCount += 1;
      }
    }

    // 6. Duplicate Registration check (4-point rule)
    if (matchedInst && matchedClass && matchedComp && studentName) {
      const dup = checkDuplicateRegistration({
        studentName,
        institutionId: matchedInst.id,
        className: matchedClass.class_name,
        competitionId: matchedComp.id,
      });

      if (dup.isDuplicate) {
        status = "DUPLICATE_REGISTRATION";
        errors.push(
          `Duplicate registration: Already registered for ${matchedComp.name_english} (${dup.matchedRegistration?.registration_code})`
        );
        duplicateRegistrationsCount += 1;
      }
    }

    if (errors.length > 0 && status !== "DUPLICATE_REGISTRATION") {
      status = "INVALID";
      invalidCount += 1;
    } else if (status === "VALID") {
      validCount += 1;
    }

    validatedRows.push({
      rowNumber,
      studentName,
      institutionName,
      branchName: branchName || undefined,
      institutionType,
      className,
      section: section || undefined,
      parentGuardianName: parentGuardianName || undefined,
      parentPhone,
      institutionContactNumber: institutionContactNumber || undefined,
      competitionName,
      registrationType: registrationType.includes("SPOT") ? "SPOT_REGISTRATION" : "PRE_REGISTRATION",
      status,
      errors,
      matchedStudentId,
      matchedInstitutionId: matchedInst?.id,
      matchedCompetitionId: matchedComp?.id,
    });
  });

  return {
    totalRows: rawRows.length,
    validCount,
    existingStudentsCount,
    potentialDuplicateStudentsCount,
    duplicateRegistrationsCount,
    invalidCount,
    rows: validatedRows,
  };
}
