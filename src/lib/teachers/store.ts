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
let nextTeacherNumber = 13;

export function generateTeacherCode(): string {
  const code = `TCH-2026-${String(nextTeacherNumber).padStart(5, "0")}`;
  nextTeacherNumber += 1;
  return code;
}

// 12 Realistic Initial Teachers Seed Data
export const INITIAL_TEACHERS: Teacher[] = [
  {
    id: "tch-uuid-001",
    teacher_code: "TCH-2026-00001",
    teacher_name: "Dr. S. K. Sarma",
    institution_id: "ins-001",
    institution_code: "INS-2026-00001",
    institution_name: "Sri Chaitanya Techno School",
    institution_type: "SCHOOL",
    branch_id: "br-001",
    branch_name: "Gajuwaka Main Branch",
    designation: "Senior Sanskrit Faculty",
    department: "Languages & Heritage",
    contact_number: "9848012345",
    alternate_contact_number: "9848099881",
    email: "sk.sarma@srichaitanya.net",
    teacher_status: "ACTIVE",
    notes: "Coordinator for Bhagavad Gita and Vedic Recitation competitions. Lead festival mentor.",
    created_at: "2026-11-15T09:00:00Z",
    updated_at: "2026-11-15T09:00:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-002",
    teacher_code: "TCH-2026-00002",
    teacher_name: "Smt. V. Padmavathi",
    institution_id: "ins-001",
    institution_code: "INS-2026-00001",
    institution_name: "Sri Chaitanya Techno School",
    institution_type: "SCHOOL",
    branch_id: "br-002",
    branch_name: "MVP Colony Branch",
    designation: "Cultural Activity Coordinator",
    department: "Fine Arts & Dance",
    contact_number: "9848023456",
    alternate_contact_number: null,
    email: "padmavathi.v@srichaitanya.net",
    teacher_status: "ACTIVE",
    notes: "Supervising folk dance teams and classical group registrations.",
    created_at: "2026-11-15T10:15:00Z",
    updated_at: "2026-11-15T10:15:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-003",
    teacher_code: "TCH-2026-00003",
    teacher_name: "Sri K. R. N. Murthy",
    institution_id: "ins-002",
    institution_code: "INS-2026-00002",
    institution_name: "Kendriya Vidyalaya Steel Plant",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    designation: "Traditional Arts Teacher",
    department: "Art & Culture",
    contact_number: "9849134567",
    alternate_contact_number: "9440122334",
    email: "krnmurthy@kvssteelplant.edu.in",
    teacher_status: "ACTIVE",
    notes: "Guiding Junior and Sub-Junior participants in Bhagavata Padya Parayanam.",
    created_at: "2026-11-15T11:30:00Z",
    updated_at: "2026-11-15T11:30:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-004",
    teacher_code: "TCH-2026-00004",
    teacher_name: "Sri Lakshmi Narasimham",
    institution_id: "ins-003",
    institution_code: "INS-2026-00003",
    institution_name: "Narayana Junior College",
    institution_type: "COLLEGE",
    branch_id: "br-003",
    branch_name: "Dwaraka Nagar Campus",
    designation: "Lecturer in Telugu",
    department: "Telugu Literature",
    contact_number: "9849245678",
    alternate_contact_number: null,
    email: "lnarasimham@narayanacollege.ac.in",
    teacher_status: "ACTIVE",
    notes: "Senior literary judge coordinator and Ramayanam event mentor.",
    created_at: "2026-11-16T08:45:00Z",
    updated_at: "2026-11-16T08:45:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-005",
    teacher_code: "TCH-2026-00005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    institution_id: "ins-004",
    institution_code: "INS-2026-00004",
    institution_name: "Andhra University College of Arts & Commerce",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    designation: "Head of Telugu Studies",
    department: "Department of Telugu",
    contact_number: "9849356789",
    alternate_contact_number: "9849399882",
    email: "gvsubrahmanyam@andhrauniversity.edu.in",
    teacher_status: "ACTIVE",
    notes: "Chief Academic Advisor for University Level Competitions (Degree & PG).",
    created_at: "2026-11-16T10:00:00Z",
    updated_at: "2026-11-16T10:00:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-006",
    teacher_code: "TCH-2026-00006",
    teacher_name: "Mrs. Mary Ann Thomas",
    institution_id: "ins-005",
    institution_code: "INS-2026-00005",
    institution_name: "Timpany Senior Secondary School",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    designation: "Senior Music Coordinator",
    department: "Music & Performing Arts",
    contact_number: "9849467890",
    alternate_contact_number: null,
    email: "m.thomas@timpany.org",
    teacher_status: "ACTIVE",
    notes: "Supervising patriotic and devotional choral entries.",
    created_at: "2026-11-16T11:20:00Z",
    updated_at: "2026-11-16T11:20:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-007",
    teacher_code: "TCH-2026-00007",
    teacher_name: "Dr. B. Sudhakar Rao",
    institution_id: "ins-006",
    institution_code: "INS-2026-00006",
    institution_name: "Aditya Degree College",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    designation: "Dean of Student Affairs",
    department: "Student Affairs",
    contact_number: "9849578901",
    alternate_contact_number: "9849511223",
    email: "dean.students@aditya.ac.in",
    teacher_status: "ACTIVE",
    notes: "Coordinating Super Seniors participation across 4 college wings.",
    created_at: "2026-11-17T09:15:00Z",
    updated_at: "2026-11-17T09:15:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-008",
    teacher_code: "TCH-2026-00008",
    teacher_name: "Smt. P. Radhika Devi",
    institution_id: "ins-007",
    institution_code: "INS-2026-00007",
    institution_name: "Little Angels High School",
    institution_type: "SCHOOL",
    branch_id: "br-004",
    branch_name: "MVP Double Road Branch",
    designation: "Telugu Pandit",
    department: "Oriental Languages",
    contact_number: "9849689012",
    alternate_contact_number: null,
    email: "radhika.devi@littleangels.edu.in",
    teacher_status: "ACTIVE",
    notes: "Primary school coordinator for Katha Vachanam (Story Telling).",
    created_at: "2026-11-17T11:00:00Z",
    updated_at: "2026-11-17T11:00:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-009",
    teacher_code: "TCH-2026-00009",
    teacher_name: "Smt. S. V. Annapurna",
    institution_id: "ins-008",
    institution_code: "INS-2026-00008",
    institution_name: "Government Junior College for Girls",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    designation: "Cultural In-Charge & Lecturer",
    department: "Humanities",
    contact_number: "9849790123",
    alternate_contact_number: null,
    email: "annapurna.gjc@apgov.in",
    teacher_status: "ACTIVE",
    notes: "Organizing student transportation and coordination for Day 2 events.",
    created_at: "2026-11-17T14:30:00Z",
    updated_at: "2026-11-17T14:30:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-0010",
    teacher_code: "TCH-2026-00010",
    teacher_name: "Sri Rajesh Khanna",
    institution_id: "ins-009",
    institution_code: "INS-2026-00009",
    institution_name: "Delhi Public School",
    institution_type: "SCHOOL",
    branch_id: "br-005",
    branch_name: "Anandapuram Campus",
    designation: "Music and Drama Teacher",
    department: "Performing Arts",
    contact_number: "9849801234",
    alternate_contact_number: "9849855443",
    email: "rkhanna@dpsvizag.edu.in",
    teacher_status: "ACTIVE",
    notes: "Specializes in Burrakatha and Traditional Theater production.",
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-0011",
    teacher_code: "TCH-2026-00011",
    teacher_name: "Dr. K. Viswanadham",
    institution_id: "ins-010",
    institution_code: "INS-2026-00010",
    institution_name: "P. B. Siddhartha College of Arts & Science",
    institution_type: "COLLEGE",
    branch_id: null,
    branch_name: null,
    designation: "Professor of Sanskrit",
    department: "Sanskrit",
    contact_number: "9849912345",
    alternate_contact_number: null,
    email: "viswanadham@pbsiddhartha.ac.in",
    teacher_status: "ACTIVE",
    notes: "Member of festival advisory panel and Elocution coordinator.",
    created_at: "2026-11-18T11:45:00Z",
    updated_at: "2026-11-18T11:45:00Z",
    created_by: "system",
  },
  {
    id: "tch-uuid-0012",
    teacher_code: "TCH-2026-00012",
    teacher_name: "Sri T. Rama Rao",
    institution_id: "ins-011",
    institution_code: "INS-2026-00011",
    institution_name: "Pratibha Residential High School",
    institution_type: "SCHOOL",
    branch_id: null,
    branch_name: null,
    designation: "Former Activity Coordinator",
    department: "Administration",
    contact_number: "9849098765",
    alternate_contact_number: null,
    email: "ramarao.t@pratibha.edu.in",
    teacher_status: "INACTIVE",
    notes: "Deactivated profile: On medical sabbatical during festival dates. Record preserved for archival audit.",
    created_at: "2026-11-15T08:00:00Z",
    updated_at: "2026-11-18T12:00:00Z",
    created_by: "system",
  },
];

// Seed Initial Teacher-Student Assignments
export const INITIAL_TEACHER_STUDENT_ASSIGNMENTS: TeacherStudentAssignment[] = [
  {
    id: "tsa-001",
    teacher_id: "tch-uuid-001",
    teacher_code: "TCH-2026-00001",
    teacher_name: "Dr. S. K. Sarma",
    student_id: "stu-001",
    student_code: "STU-2026-00001",
    student_name: "Aarav Sharma",
    class_name: "5th Grade",
    category_name: "Juniors - 1",
    institution_id: "ins-001",
    institution_name: "Sri Chaitanya Techno School",
    branch_name: "Gajuwaka Main Branch",
    assignment_type: "CLASS_COORDINATOR",
    status: "ACTIVE",
    notes: "Mentoring Aarav for Bhagavad Gita and Harikatha competitions.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T10:00:00Z",
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "tsa-002",
    teacher_id: "tch-uuid-001",
    teacher_code: "TCH-2026-00001",
    teacher_name: "Dr. S. K. Sarma",
    student_id: "stu-002",
    student_code: "STU-2026-00002",
    student_name: "Sai Priya Varma",
    class_name: "2nd Grade",
    category_name: "Sub Juniors",
    institution_id: "ins-001",
    institution_name: "Sri Chaitanya Techno School",
    branch_name: "Gajuwaka Main Branch",
    assignment_type: "STUDENT_COORDINATOR",
    status: "ACTIVE",
    notes: "Primary mentor for Sub Juniors shloka recitation.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T10:05:00Z",
    created_at: "2026-11-18T10:05:00Z",
    updated_at: "2026-11-18T10:05:00Z",
  },
  {
    id: "tsa-003",
    teacher_id: "tch-uuid-002",
    teacher_code: "TCH-2026-00002",
    teacher_name: "Smt. V. Padmavathi",
    student_id: "stu-003",
    student_code: "STU-2026-00003",
    student_name: "Rohan Varma",
    class_name: "8th Grade",
    category_name: "Juniors - 2",
    institution_id: "ins-001",
    institution_name: "Sri Chaitanya Techno School",
    branch_name: "MVP Colony Branch",
    assignment_type: "GENERAL_COORDINATOR",
    status: "ACTIVE",
    notes: "Folk dance troupe preparation.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T11:00:00Z",
    created_at: "2026-11-18T11:00:00Z",
    updated_at: "2026-11-18T11:00:00Z",
  },
  {
    id: "tsa-004",
    teacher_id: "tch-uuid-003",
    teacher_code: "TCH-2026-00003",
    teacher_name: "Sri K. R. N. Murthy",
    student_id: "stu-004",
    student_code: "STU-2026-00004",
    student_name: "Bhavya Sree",
    class_name: "10th Grade",
    category_name: "Seniors",
    institution_id: "ins-002",
    institution_name: "Kendriya Vidyalaya Steel Plant",
    branch_name: null,
    assignment_type: "STUDENT_COORDINATOR",
    status: "ACTIVE",
    notes: "Ramayana recitation mentorship.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T11:30:00Z",
    created_at: "2026-11-18T11:30:00Z",
    updated_at: "2026-11-18T11:30:00Z",
  },
  {
    id: "tsa-005",
    teacher_id: "tch-uuid-004",
    teacher_code: "TCH-2026-00004",
    teacher_name: "Sri Lakshmi Narasimham",
    student_id: "stu-005",
    student_code: "STU-2026-00005",
    student_name: "Kavya Reddy",
    class_name: "Intermediate 1st Year",
    category_name: "Seniors",
    institution_id: "ins-003",
    institution_name: "Narayana Junior College",
    branch_name: "Dwaraka Nagar Campus",
    assignment_type: "CLASS_COORDINATOR",
    status: "ACTIVE",
    notes: "Guiding Senior Quiz and Elocution participants.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T12:00:00Z",
    created_at: "2026-11-18T12:00:00Z",
    updated_at: "2026-11-18T12:00:00Z",
  },
  {
    id: "tsa-006",
    teacher_id: "tch-uuid-005",
    teacher_code: "TCH-2026-00005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    student_id: "stu-007",
    student_code: "STU-2026-00007",
    student_name: "K. Lakshmi Prasanna",
    class_name: "Degree",
    category_name: "Super Seniors",
    institution_id: "ins-004",
    institution_name: "Andhra University College of Arts & Commerce",
    branch_name: null,
    assignment_type: "STUDENT_COORDINATOR",
    status: "ACTIVE",
    notes: "University oratorical delegation advisor.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T13:00:00Z",
    created_at: "2026-11-18T13:00:00Z",
    updated_at: "2026-11-18T13:00:00Z",
  },
  {
    id: "tsa-007",
    teacher_id: "tch-uuid-005",
    teacher_code: "TCH-2026-00005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    student_id: "stu-008",
    student_code: "STU-2026-00008",
    student_name: "M. Venkat Ramana",
    class_name: "Postgraduate (PG)",
    category_name: "Super Seniors",
    institution_id: "ins-004",
    institution_name: "Andhra University College of Arts & Commerce",
    branch_name: null,
    assignment_type: "CLASS_COORDINATOR",
    status: "ACTIVE",
    notes: "Super Senior Research Paper & Elocution participant.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T13:05:00Z",
    created_at: "2026-11-18T13:05:00Z",
    updated_at: "2026-11-18T13:05:00Z",
  },
  {
    id: "tsa-008",
    teacher_id: "tch-uuid-0010",
    teacher_code: "TCH-2026-00010",
    teacher_name: "Sri Rajesh Khanna",
    student_id: "stu-009",
    student_code: "STU-2026-00009",
    student_name: "Tanvi Joshi",
    class_name: "3rd Grade",
    category_name: "Juniors - 1",
    institution_id: "ins-009",
    institution_name: "Delhi Public School",
    branch_name: "Anandapuram Campus",
    assignment_type: "STUDENT_COORDINATOR",
    status: "ACTIVE",
    notes: "Primary storytelling mentor.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T14:00:00Z",
    created_at: "2026-11-18T14:00:00Z",
    updated_at: "2026-11-18T14:00:00Z",
  },
];

// Seed Initial Teacher-Competition Assignments
export const INITIAL_TEACHER_COMPETITION_ASSIGNMENTS: TeacherCompetitionAssignment[] = [
  {
    id: "tca-001",
    teacher_id: "tch-uuid-001",
    teacher_code: "TCH-2026-00001",
    teacher_name: "Dr. S. K. Sarma",
    competition_id: "comp-01",
    competition_code: "COMP-01",
    competition_name: "Bhagavad Gita",
    competition_name_telugu: "భగవద్గీత",
    event_day: 1,
    participation_format: "INDIVIDUAL",
    assignment_type: "COMPETITION_COORDINATOR",
    status: "ACTIVE",
    notes: "Presiding coordinator for Bhagavad Gita Day 1 recitation hall.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T10:00:00Z",
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "tca-002",
    teacher_id: "tch-uuid-002",
    teacher_code: "TCH-2026-00002",
    teacher_name: "Smt. V. Padmavathi",
    competition_id: "comp-03",
    competition_code: "COMP-03",
    competition_name: "Burrakatha",
    competition_name_telugu: "బుర్రకథ",
    event_day: 1,
    participation_format: "GROUP",
    assignment_type: "TEAM_COORDINATOR",
    status: "ACTIVE",
    notes: "Assisting traditional theater squads backstage.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T10:30:00Z",
    created_at: "2026-11-18T10:30:00Z",
    updated_at: "2026-11-18T10:30:00Z",
  },
  {
    id: "tca-003",
    teacher_id: "tch-uuid-002",
    teacher_code: "TCH-2026-00002",
    teacher_name: "Smt. V. Padmavathi",
    competition_id: "comp-09",
    competition_code: "COMP-09",
    competition_name: "Janapada Nrutyalu",
    competition_name_telugu: "జానపద నృత్యాలు",
    event_day: 2,
    participation_format: "GROUP",
    assignment_type: "INSTITUTION_COORDINATOR",
    status: "ACTIVE",
    notes: "Folk dance staging coordinator.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T10:35:00Z",
    created_at: "2026-11-18T10:35:00Z",
    updated_at: "2026-11-18T10:35:00Z",
  },
  {
    id: "tca-004",
    teacher_id: "tch-uuid-003",
    teacher_code: "TCH-2026-00003",
    teacher_name: "Sri K. R. N. Murthy",
    competition_id: "comp-02",
    competition_code: "COMP-02",
    competition_name: "Bhagavata Padya Parayanam",
    competition_name_telugu: "భాగవత పద్య పారాయణం",
    event_day: 1,
    participation_format: "INDIVIDUAL",
    assignment_type: "COMPETITION_COORDINATOR",
    status: "ACTIVE",
    notes: "Coordinating poetry recitals and meter assessments.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T11:00:00Z",
    created_at: "2026-11-18T11:00:00Z",
    updated_at: "2026-11-18T11:00:00Z",
  },
  {
    id: "tca-005",
    teacher_id: "tch-uuid-004",
    teacher_code: "TCH-2026-00004",
    teacher_name: "Sri Lakshmi Narasimham",
    competition_id: "comp-04",
    competition_code: "COMP-04",
    competition_name: "Ramayanam",
    competition_name_telugu: "రామాయణం",
    event_day: 1,
    participation_format: "INDIVIDUAL",
    assignment_type: "GENERAL_COORDINATOR",
    status: "ACTIVE",
    notes: "Ramayana discourse evaluation coordinator.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T11:30:00Z",
    created_at: "2026-11-18T11:30:00Z",
    updated_at: "2026-11-18T11:30:00Z",
  },
  {
    id: "tca-006",
    teacher_id: "tch-uuid-005",
    teacher_code: "TCH-2026-00005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    competition_id: "comp-08",
    competition_code: "COMP-08",
    competition_name: "Quiz (Jnana Sangamam)",
    competition_name_telugu: "జ్ఞాన సంగమం",
    event_day: 2,
    participation_format: "INDIVIDUAL",
    assignment_type: "COMPETITION_COORDINATOR",
    status: "ACTIVE",
    notes: "Quiz Master coordinator for Senior cultural knowledge round.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T12:00:00Z",
    created_at: "2026-11-18T12:00:00Z",
    updated_at: "2026-11-18T12:00:00Z",
  },
  {
    id: "tca-007",
    teacher_id: "tch-uuid-005",
    teacher_code: "TCH-2026-00005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    competition_id: "comp-13",
    competition_code: "COMP-13",
    competition_name: "Elocution",
    competition_name_telugu: "వక్తృత్వం",
    event_day: 3,
    participation_format: "INDIVIDUAL",
    assignment_type: "COMPETITION_COORDINATOR",
    status: "ACTIVE",
    notes: "Lead coordinator for Day 3 University Elocution.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T12:15:00Z",
    created_at: "2026-11-18T12:15:00Z",
    updated_at: "2026-11-18T12:15:00Z",
  },
  {
    id: "tca-008",
    teacher_id: "tch-uuid-006",
    teacher_code: "TCH-2026-00006",
    teacher_name: "Mrs. Mary Ann Thomas",
    competition_id: "comp-06",
    competition_code: "COMP-06",
    competition_name: "Harikatha Paatalu",
    competition_name_telugu: "హరికథ పాటలు",
    event_day: 2,
    participation_format: "INDIVIDUAL",
    assignment_type: "GENERAL_COORDINATOR",
    status: "ACTIVE",
    notes: "Music vocal arrangement supervisor.",
    assigned_by: "user-admin-01",
    assigned_by_name: "Venkat Raman",
    assigned_at: "2026-11-18T13:00:00Z",
    created_at: "2026-11-18T13:00:00Z",
    updated_at: "2026-11-18T13:00:00Z",
  },
  {
    id: "tca-009",
    teacher_id: "tch-uuid-0010",
    teacher_code: "TCH-2026-00010",
    teacher_name: "Sri Rajesh Khanna",
    competition_id: "comp-10",
    competition_code: "COMP-10",
    competition_name: "Story Telling",
    competition_name_telugu: "కథా వాచనం",
    event_day: 3,
    participation_format: "INDIVIDUAL",
    assignment_type: "COMPETITION_COORDINATOR",
    status: "ACTIVE",
    notes: "Junior storytelling theater setup.",
    assigned_by: "user-super-admin-01",
    assigned_by_name: "Super Administrator",
    assigned_at: "2026-11-18T14:00:00Z",
    created_at: "2026-11-18T14:00:00Z",
    updated_at: "2026-11-18T14:00:00Z",
  },
];

// Seed Initial Teacher-Venue Assignments (Prepared Architecture for Phase 8)
export const INITIAL_TEACHER_VENUE_ASSIGNMENTS: TeacherVenueAssignment[] = [
  {
    id: "tva-001",
    teacher_id: "tch-uuid-001",
    teacher_name: "Dr. S. K. Sarma",
    venue_name: "Main Stage — Sri Krishna Auditorium",
    assignment_type: "STAGE_MANAGER",
    status: "ACTIVE",
    notes: "Main Stage Sanskrit Recitation session manager.",
    assigned_by: "user-super-admin-01",
    assigned_at: "2026-11-18T10:00:00Z",
    created_at: "2026-11-18T10:00:00Z",
    updated_at: "2026-11-18T10:00:00Z",
  },
  {
    id: "tva-002",
    teacher_id: "tch-uuid-005",
    teacher_name: "Prof. G. V. Subrahmanyam",
    venue_name: "Hall 01 — Saraswati Nilayam",
    assignment_type: "VENUE_INCHARGE",
    status: "ACTIVE",
    notes: "Literary seminar hall lead.",
    assigned_by: "user-super-admin-01",
    assigned_at: "2026-11-18T12:00:00Z",
    created_at: "2026-11-18T12:00:00Z",
    updated_at: "2026-11-18T12:00:00Z",
  },
];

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
