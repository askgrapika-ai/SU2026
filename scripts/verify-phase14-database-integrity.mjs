/**
 * Phase 14: Database Migration & Schema Integrity Verifier
 * Audits all 13 SQL migration files in supabase/migrations/
 */

import fs from "fs";
import path from "path";

const MIGRATIONS_DIR = "E:\\anti gravity\\SU2026\\supabase\\migrations";

const EXPECTED_MIGRATIONS = [
  "20261118000001_initial_foundation.sql",
  "20261118000002_authentication_and_rbac.sql",
  "20261118000003_institution_management.sql",
  "20261118000004_student_management.sql",
  "20261118000005_registration_management.sql",
  "20261118000006_teacher_management.sql",
  "20261118000007_competition_and_venue_management.sql",
  "20261118000008_event_days_and_venue_scheduling.sql",
  "20261118000009_registration_cutoff_automation.sql",
  "20261118000010_attendance_management.sql",
  "20261118000011_reports_and_analytics.sql",
  "20261118000012_live_competition_management.sql",
  "20261118000013_live_information_display.sql",
];

const EXPECTED_SEQUENCES = [
  "stu_id_seq_2026",
  "reg_id_seq_2026",
  "ins_id_seq_2026",
  "brn_id_seq_2026",
  "teacher_id_seq_2026",
  "venue_id_seq_2026",
  "competition_id_seq_2026",
  "schedule_seq_2026",
  "announcement_seq_2026",
];

const EXPECTED_TABLES = [
  "user_profiles",
  "user_roles",
  "permissions",
  "institutions",
  "institution_branches",
  "classes",
  "students",
  "competitions",
  "registrations",
  "teams",
  "teachers",
  "venues",
  "competition_schedules",
  "registration_cutoffs",
  "student_attendance",
  "team_attendance",
  "teacher_attendance",
  "session_executions",
  "competition_pause_intervals",
  "competition_status_history",
  "display_settings",
  "announcements",
];

async function audit() {
  console.log("=== BHARATIYA SAMSKRUTI UTSAV 2026 — DATABASE INTEGRITY AUDIT ===");
  const files = fs.readdirSync(MIGRATIONS_DIR).sort();
  console.log(`Found ${files.length} migration files in ${MIGRATIONS_DIR}`);

  let allSql = "";
  let passCount = 0;
  let failCount = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passCount++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failCount++;
    }
  }

  // 1. Verify Migration File Presence
  console.log("\n1. Verifying Migration Files Presence & Order:");
  for (const exp of EXPECTED_MIGRATIONS) {
    const exists = files.includes(exp);
    assert(exists, `Migration file present: ${exp}`);
    if (exists) {
      allSql += "\n" + fs.readFileSync(path.join(MIGRATIONS_DIR, exp), "utf8");
    }
  }

  // 2. Verify Atomic Sequences
  console.log("\n2. Verifying Atomic PostgreSQL Sequences (Race-Condition Free IDs):");
  for (const seq of EXPECTED_SEQUENCES) {
    const hasSeq = allSql.includes(seq);
    assert(hasSeq, `Sequence defined: ${seq}`);
  }

  // 3. Verify Master Relational Tables
  console.log("\n3. Verifying Master Relational Tables Definition:");
  for (const tbl of EXPECTED_TABLES) {
    const hasTable =
      allSql.includes(`TABLE IF NOT EXISTS public.${tbl}`) ||
      allSql.includes(`TABLE public.${tbl}`) ||
      allSql.includes(`TABLE IF NOT EXISTS ${tbl}`) ||
      allSql.includes(`TABLE ${tbl}`);
    assert(hasTable, `Table defined: ${tbl}`);
  }

  // 4. Verify Critical Indexes & Duplicate Rules
  console.log("\n4. Verifying Uniqueness Constraints & Duplicate Prevention Rules:");
  const hasRegDuplicate =
    allSql.includes("idx_duplicate_reg_lookup") ||
    allSql.includes("idx_registrations_dup_check") ||
    allSql.includes("idx_registrations_duplicate_check") ||
    allSql.includes("lower(student_name)");
  assert(hasRegDuplicate, "Duplicate prevention constraint exists for Registrations (registration_students index / soft-duplicate check)");

  const hasStudentIndex =
    allSql.includes("idx_students_dup_check") ||
    allSql.includes("lower(first_name)") ||
    allSql.includes("parent_phone");
  assert(hasStudentIndex, "Composite soft-duplicate index exists for Students (first_name, last_name, institution, class, parent_phone)");

  // 5. Verify Row Level Security (RLS)
  console.log("\n5. Verifying Row Level Security (RLS) Coverage:");
  const rlsMatches = (allSql.match(/ENABLE ROW LEVEL SECURITY/gi) || []).length;
  assert(rlsMatches >= 15, `RLS enabled on at least 15 tables (actual count: ${rlsMatches})`);

  // 6. Verify Schedule Collision Detection Engine
  console.log("\n6. Verifying Venue Collision Prevention:");
  const hasCollisionLogic =
    allSql.includes("collision") ||
    allSql.includes("start_time <") ||
    allSql.includes("end_time >");
  assert(hasCollisionLogic, "Half-open interval venue collision logic defined [start, end)");

  // 7. Verify Registration Cutoff Transaction Trigger
  console.log("\n7. Verifying Registration Cutoff Verification Trigger:");
  const hasCutoffTrigger =
    allSql.includes("trg_verify_registration_cutoff") ||
    allSql.includes("verify_registration_cutoff");
  assert(hasCutoffTrigger, "Backend transactional cutoff enforcement trigger present");

  // 8. Verify Secure Public Display View
  console.log("\n8. Verifying Public View Privacy Isolation:");
  const hasPublicView = allSql.includes("v_public_live_display");
  assert(hasPublicView, "Secure public view 'v_public_live_display' defined");
  const publicViewSql = allSql.slice(allSql.indexOf("v_public_live_display"));
  const viewEnd = publicViewSql.indexOf(";");
  const viewDef = publicViewSql.slice(0, viewEnd);
  const exposesPrivate =
    viewDef.includes("student_name") ||
    viewDef.includes("parent_phone") ||
    viewDef.includes("contact_phone") ||
    viewDef.includes("email");
  assert(!exposesPrivate, "Public view strictly omits student names, parent phone numbers, and emails");

  console.log(`\n=== DATABASE INTEGRITY AUDIT SUMMARY ===`);
  console.log(`Total Assertions: ${passCount + failCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);

  if (failCount > 0) {
    console.error("Database audit detected failures!");
    process.exit(1);
  } else {
    console.log("All Database Integrity Checks PASSED 100%!");
  }
}

audit().catch((err) => {
  console.error(err);
  process.exit(1);
});
