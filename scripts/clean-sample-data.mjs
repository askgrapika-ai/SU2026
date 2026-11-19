import fs from 'fs';

// 1. Clean registrations/store.ts
const regPath = 'E:/anti gravity/SU2026/src/lib/registrations/store.ts';
let regContent = fs.readFileSync(regPath, 'utf8');

const regRegex = /let regSequence = 16;[\s\S]*?const registrations: Registration\[\] = \[\.\.\.initialRegistrations\];/;
const cleanRegReplacement = `let regSequence = 0;
let teamSequence = 0;

export function getNextRegistrationCode(): string {
  regSequence += 1;
  return "REG-2026-" + String(regSequence).padStart(5, "0");
}

export function getNextTeamCode(): string {
  teamSequence += 1;
  return "TEAM-2026-" + String(teamSequence).padStart(5, "0");
}

// =====================================================================
// 3. INITIAL SEED REGISTRATIONS
// =====================================================================
/**
 * Clean registration store ready for live event participant registrations.
 */
const initialRegistrations: Registration[] = [];

// Global in-memory list
const registrations: Registration[] = [...initialRegistrations];`;

if (regRegex.test(regContent)) {
  regContent = regContent.replace(regRegex, cleanRegReplacement);
  fs.writeFileSync(regPath, regContent, 'utf8');
  console.log('✓ registrations/store.ts cleaned successfully');
} else {
  console.error('✗ registrations/store.ts regex did not match');
}

// 2. Clean students/store.ts
const stuPath = 'E:/anti gravity/SU2026/src/lib/students/store.ts';
let stuContent = fs.readFileSync(stuPath, 'utf8');

stuContent = stuContent.replace(/let nextStudentNumber = \d+;/, 'let nextStudentNumber = 1;');
const stuRegex = /export const INITIAL_STUDENTS: Student\[\] = \[[\s\S]*?\];\r?\n\r?\nexport function generateNextStudentCode/;
const cleanStuReplacement = `export const INITIAL_STUDENTS: Student[] = [];\n\nexport function generateNextStudentCode`;

if (stuRegex.test(stuContent)) {
  stuContent = stuContent.replace(stuRegex, cleanStuReplacement);
  fs.writeFileSync(stuPath, stuContent, 'utf8');
  console.log('✓ students/store.ts cleaned successfully');
} else {
  console.error('✗ students/store.ts regex did not match');
}

// 3. Clean teachers/store.ts
const tchPath = 'E:/anti gravity/SU2026/src/lib/teachers/store.ts';
let tchContent = fs.readFileSync(tchPath, 'utf8');

tchContent = tchContent.replace(/let nextTeacherNumber = \d+;/, 'let nextTeacherNumber = 1;');
const tchRegex = /export const INITIAL_TEACHERS: Teacher\[\] = \[[\s\S]*?const teachers: Teacher\[\] = \[\.\.\.INITIAL_TEACHERS\];/;
const cleanTchReplacement = `export const INITIAL_TEACHERS: Teacher[] = [];
export const INITIAL_TEACHER_STUDENT_ASSIGNMENTS: TeacherStudentAssignment[] = [];
export const INITIAL_TEACHER_COMPETITION_ASSIGNMENTS: TeacherCompetitionAssignment[] = [];
export const INITIAL_TEACHER_VENUE_ASSIGNMENTS: TeacherVenueAssignment[] = [];

// In-Memory Mutables
const teachers: Teacher[] = [...INITIAL_TEACHERS];`;

if (tchRegex.test(tchContent)) {
  tchContent = tchContent.replace(tchRegex, cleanTchReplacement);
  fs.writeFileSync(tchPath, tchContent, 'utf8');
  console.log('✓ teachers/store.ts cleaned successfully');
} else {
  console.error('✗ teachers/store.ts regex did not match');
}

// 4. Clean live/store.ts initial states
const livePath = 'E:/anti gravity/SU2026/src/lib/live/store.ts';
let liveContent = fs.readFileSync(livePath, 'utf8');

const liveBlockRegex = /if \(index === 0\) \{[\s\S]*?\} else \{\s*initStatus = "SCHEDULED";\s*\}/;
const cleanLiveReplacement = `// All sessions start in fresh SCHEDULED state for event execution
    initStatus = "SCHEDULED";`;

if (liveBlockRegex.test(liveContent)) {
  liveContent = liveContent.replace(liveBlockRegex, cleanLiveReplacement);
  fs.writeFileSync(livePath, liveContent, 'utf8');
  console.log('✓ live/store.ts cleaned successfully to clean SCHEDULED state');
} else {
  console.error('✗ live/store.ts regex did not match');
}
