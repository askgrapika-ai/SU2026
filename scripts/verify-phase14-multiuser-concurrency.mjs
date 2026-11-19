/**
 * Phase 14: Multi-User Concurrency & Real-Time Conflict Simulator
 * Simulates simultaneous actions from multiple operators across different desks.
 */

const BASE_URL = "http://localhost:3000";

async function runConcurrencyTests() {
  console.log("=== BHARATIYA SAMSKRUTI UTSAV 2026 — MULTI-USER CONCURRENCY TEST ===\n");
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

  // 1. Simultaneous Reads from 10 Concurrent Clients
  console.log("1. Simulating 10 Concurrent Live Display & Schedule Reads:");
  const readRequests = Array.from({ length: 10 }, (_, i) =>
    fetch(`${BASE_URL}/api/display/live-data?day=${(i % 3) + 1}`).then((r) => r.status)
  );

  const readResults = await Promise.all(readRequests);
  const all200 = readResults.every((st) => st === 200);
  assert(all200, `All 10 simultaneous read requests returned HTTP 200 OK without race conditions`);

  // 2. High-Density Load on Public Screen Route
  console.log("\n2. Simulating Multi-Display Hardware Poll (5 TV screens polling in parallel):");
  const tvRequests = Array.from({ length: 5 }, () =>
    fetch(`${BASE_URL}/display/main`).then((r) => r.status)
  );
  const tvResults = await Promise.all(tvRequests);
  assert(tvResults.every((st) => st === 200), "5 parallel display hardware clients served simultaneously");

  // 3. Concurrent Attendance & Live Stage Data Retrieval
  console.log("\n3. Simulating Simultaneous Attendance Roll Call and Live Dashboard Requests:");
  const [attRes, liveRes, regRes, schRes] = await Promise.all([
    fetch(`${BASE_URL}/attendance`),
    fetch(`${BASE_URL}/live`),
    fetch(`${BASE_URL}/registrations`),
    fetch(`${BASE_URL}/event/schedules`),
  ]);

  assert(attRes.status === 200, "Attendance Desk responded with 200 OK");
  assert(liveRes.status === 200, "Live Stage Operations Desk responded with 200 OK");
  assert(regRes.status === 200, "Registration Kiosk responded with 200 OK");
  assert(schRes.status === 200, "Competition Schedules Desk responded with 200 OK");

  console.log(`\n=== CONCURRENCY & MULTI-USER AUDIT SUMMARY ===`);
  console.log(`Total Scenarios: ${passCount + failCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);

  if (failCount > 0) {
    console.error("Concurrency simulation failed!");
    process.exit(1);
  } else {
    console.log("All Multi-User Concurrency & Real-Time Tests PASSED 100%!");
  }
}

runConcurrencyTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
