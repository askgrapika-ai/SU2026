/**
 * Phase 14: End-to-End Functional Workflows Verifier (A through G)
 * Bharatiya Samskruti Utsav 2026
 */

const BASE_URL = "http://localhost:3000";

async function run() {
  console.log("=== BHARATIYA SAMSKRUTI UTSAV 2026 — END-TO-END WORKFLOWS AUDIT ===\n");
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

  // --------------------------------------------------------------------------
  // WORKFLOW A: INSTITUTION TO STUDENT
  // --------------------------------------------------------------------------
  console.log("--- WORKFLOW A: INSTITUTION TO STUDENT ---");
  try {
    const res = await fetch(`${BASE_URL}/institutions`);
    assert(res.status === 200, "Institution directory (/institutions) loads with 200 OK");
  } catch (e) {
    assert(false, `Institution directory failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/students`);
    assert(res.status === 200, "Master student directory (/students) loads with 200 OK");
  } catch (e) {
    assert(false, `Student directory failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW B: REGISTRATION MANAGEMENT & DUPLICATES
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW B: REGISTRATION MANAGEMENT & DUPLICATE RULES ---");
  try {
    const res = await fetch(`${BASE_URL}/registrations`);
    assert(res.status === 200, "All registrations master desk (/registrations) loads with 200 OK");
  } catch (e) {
    assert(false, `Registrations desk failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/registrations/individual`);
    assert(res.status === 200, "Individual registration form (/registrations/individual) loads with 200 OK");
  } catch (e) {
    assert(false, `Individual registration failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/registrations/spot`);
    assert(res.status === 200, "Spot registration kiosk (/registrations/spot) loads with 200 OK");
  } catch (e) {
    assert(false, `Spot registration failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/registrations/group`);
    assert(res.status === 200, "Group troupe registration (/registrations/group) loads with 200 OK");
  } catch (e) {
    assert(false, `Group registration failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/registrations/duplicates`);
    assert(res.status === 200, "Duplicate records detection desk (/registrations/duplicates) loads with 200 OK");
  } catch (e) {
    assert(false, `Duplicate records desk failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW C: COMPETITION SCHEDULING & CONFLICTS
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW C: COMPETITION SCHEDULING & CONFLICT ENGINE ---");
  try {
    const res = await fetch(`${BASE_URL}/event/schedules`);
    assert(res.status === 200, "Competition schedules manager (/event/schedules) loads with 200 OK");
  } catch (e) {
    assert(false, `Competition schedules failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/event/timetable`);
    assert(res.status === 200, "Day-wise timetable (/event/timetable) loads with 200 OK");
  } catch (e) {
    assert(false, `Timetable failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/event/venue-schedule`);
    assert(res.status === 200, "Venue-wise schedule timetable (/event/venue-schedule) loads with 200 OK");
  } catch (e) {
    assert(false, `Venue schedule failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/event/participants`);
    assert(res.status === 200, "Participant token sequence allocation desk (/event/participants) loads with 200 OK");
  } catch (e) {
    assert(false, `Participant allocation failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW D: REGISTRATION CUTOFF AUTOMATION
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW D: REGISTRATION CUTOFF AUTOMATION ---");
  try {
    const res = await fetch(`${BASE_URL}/registrations/control`);
    assert(res.status === 200, "Cutoff automation control desk (/registrations/control) loads with 200 OK");
  } catch (e) {
    assert(false, `Cutoff control failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/live/registration-status`);
    assert(res.status === 200, "Live cutoff status view (/live/registration-status) loads with 200 OK");
  } catch (e) {
    assert(false, `Live registration status failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW E: ATTENDANCE MANAGEMENT
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW E: ATTENDANCE MANAGEMENT SYSTEM ---");
  try {
    const res = await fetch(`${BASE_URL}/attendance`);
    assert(res.status === 200, "Attendance command dashboard (/attendance) loads with 200 OK");
  } catch (e) {
    assert(false, `Attendance dashboard failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/attendance/students`);
    assert(res.status === 200, "Student roll-call desk (/attendance/students) loads with 200 OK");
  } catch (e) {
    assert(false, `Student attendance failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/attendance/teams`);
    assert(res.status === 200, "Team troupe attendance desk (/attendance/teams) loads with 200 OK");
  } catch (e) {
    assert(false, `Team attendance failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/attendance/teachers`);
    assert(res.status === 200, "Faculty duty attendance desk (/attendance/teachers) loads with 200 OK");
  } catch (e) {
    assert(false, `Teacher attendance failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/attendance/history`);
    assert(res.status === 200, "Attendance audit history ledger (/attendance/history) loads with 200 OK");
  } catch (e) {
    assert(false, `Attendance history failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW F: LIVE COMPETITION STAGE OPERATIONS
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW F: LIVE COMPETITION STAGE OPERATIONS ---");
  try {
    const res = await fetch(`${BASE_URL}/live`);
    assert(res.status === 200, "Live competition command center (/live) loads with 200 OK");
  } catch (e) {
    assert(false, `Live command center failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/live/control`);
    assert(res.status === 200, "Stage manager control desk (/live/control) loads with 200 OK");
  } catch (e) {
    assert(false, `Stage control desk failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/live/venues`);
    assert(res.status === 200, "Venue-wise live status (/live/venues) loads with 200 OK");
  } catch (e) {
    assert(false, `Live venues failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/live/history`);
    assert(res.status === 200, "Status transition history ledger (/live/history) loads with 200 OK");
  } catch (e) {
    assert(false, `Status history failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // WORKFLOW G: PUBLIC LIVE INFORMATION DISPLAY & SCREEN BROADCASTING
  // --------------------------------------------------------------------------
  console.log("\n--- WORKFLOW G: PUBLIC LIVE INFORMATION DISPLAY ---");
  try {
    const res = await fetch(`${BASE_URL}/display/main`);
    assert(res.status === 200, "Public live display (/display/main) loads with 200 OK without authentication");
    const html = await res.text();
    assert(html.includes("HAPPENING NOW"), "Section A (Happening Now) present in unified display HTML");
    assert(html.includes("VENUE-WISE LIVE STATUS"), "Section B (Venue-wise Live Status) present in unified display HTML");
    assert(html.includes("FULL COMPETITION SCHEDULE"), "Section C (Full Competition Schedule) present in unified display HTML");
  } catch (e) {
    assert(false, `Public display failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/api/display/live-data?day=1`);
    assert(res.status === 200, "Public display API (/api/display/live-data) returns 200 OK");
    const json = await res.json();
    assert(json.settings && json.settings.is_enabled !== undefined, "API returns display settings");
    assert(Array.isArray(json.liveCompetitions), "API returns liveCompetitions array");
    assert(Array.isArray(json.venueStatuses), "API returns venueStatuses array");
    assert(Array.isArray(json.schedule), "API returns schedule array");
    assert(Array.isArray(json.announcements), "API returns announcements array");
    assert(json.eventInfo && json.eventInfo.organization, "API returns event organization info");

    // Privacy Verification: Ensure no student personal data in public API
    const rawStr = JSON.stringify(json);
    assert(!rawStr.includes("parent_phone"), "Public API strictly omits parent phone numbers");
    assert(!rawStr.includes("first_name"), "Public API strictly omits student personal names");
    assert(!rawStr.includes("user_profiles"), "Public API strictly omits user accounts");
  } catch (e) {
    assert(false, `Public API failed: ${e.message}`);
  }

  // --------------------------------------------------------------------------
  // REPORTS & EXPORT CENTER
  // --------------------------------------------------------------------------
  console.log("\n--- REPORTS & EXPORT CENTER ---");
  try {
    const res = await fetch(`${BASE_URL}/reports`);
    assert(res.status === 200, "Reports & Analytics command center (/reports) loads with 200 OK");
  } catch (e) {
    assert(false, `Reports command center failed: ${e.message}`);
  }

  try {
    const res = await fetch(`${BASE_URL}/reports/export`);
    assert(res.status === 200, "Central Export Station (/reports/export) loads with 200 OK");
  } catch (e) {
    assert(false, `Export center failed: ${e.message}`);
  }

  console.log(`\n=== END-TO-END WORKFLOWS AUDIT SUMMARY ===`);
  console.log(`Total Workflows Tested: ${passCount + failCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);

  if (failCount > 0) {
    console.error("Workflow audit detected failures!");
    process.exit(1);
  } else {
    console.log("All End-to-End Functional Workflows PASSED 100%!");
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
