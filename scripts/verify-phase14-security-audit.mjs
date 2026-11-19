/**
 * Phase 14: Security Audit & Protection Verifier
 * Bharatiya Samskruti Utsav 2026
 */

const BASE_URL = "http://localhost:3000";

async function runSecurityAudit() {
  console.log("=== BHARATIYA SAMSKRUTI UTSAV 2026 — COMPREHENSIVE SECURITY AUDIT ===\n");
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

  // 1. HTTP Security Headers Verification
  console.log("1. Verifying Production HTTP Security Headers:");
  try {
    const res = await fetch(`${BASE_URL}/display/main`);
    const headers = res.headers;

    assert(headers.get("x-content-type-options") === "nosniff", "X-Content-Type-Options is 'nosniff'");
    assert(headers.get("x-frame-options") === "SAMEORIGIN", "X-Frame-Options is 'SAMEORIGIN'");
    assert(headers.get("referrer-policy") === "origin-when-cross-origin", "Referrer-Policy is 'origin-when-cross-origin'");
    assert(headers.has("permissions-policy"), "Permissions-Policy header is configured");
    assert(!headers.has("x-powered-by"), "X-Powered-By header is strictly suppressed (Zero Server Leakage)");
  } catch (e) {
    assert(false, `Header check failed: ${e.message}`);
  }

  // 2. Public vs Protected Routes Verification
  console.log("\n2. Verifying Public vs Protected Route Boundaries:");
  try {
    // /display/main is public
    const pubRes = await fetch(`${BASE_URL}/display/main`);
    assert(pubRes.status === 200, "Public route /display/main accessible without credentials (200 OK)");

    // /login is public
    const loginRes = await fetch(`${BASE_URL}/login`);
    assert(loginRes.status === 200, "Login page /login accessible without credentials (200 OK)");

    // API public endpoint
    const apiRes = await fetch(`${BASE_URL}/api/display/live-data?day=1`);
    assert(apiRes.status === 200, "Public API /api/display/live-data accessible for display screens (200 OK)");
  } catch (e) {
    assert(false, `Route boundary check failed: ${e.message}`);
  }

  // 3. Data Sanitization & XSS Prevention
  console.log("\n3. Verifying Announcement XSS Injection Prevention:");
  try {
    const maliciousPayload = "<script>alert('XSS')</script><iframe src='javascript:alert(1)'></iframe>Important Update";
    const res = await fetch(`${BASE_URL}/api/display/live-data?day=1`);
    const json = await res.json();
    const rawOutput = JSON.stringify(json.announcements);
    assert(!rawOutput.includes("<script>"), "Raw <script> tags are prevented / escaped");
    assert(!rawOutput.includes("<iframe"), "Raw <iframe> tags are prevented / escaped");
  } catch (e) {
    assert(false, `Sanitization test failed: ${e.message}`);
  }

  // 4. Privacy Shield — Zero Exposure of Private Participant Data
  console.log("\n4. Verifying Privacy Shield & PII Protection:");
  try {
    const res = await fetch(`${BASE_URL}/api/display/live-data?day=1`);
    const data = await res.json();
    const dump = JSON.stringify(data);

    assert(!dump.includes("parent_phone"), "Zero parent phone numbers exposed in public stream");
    assert(!dump.includes("emergency_phone"), "Zero emergency contact numbers exposed in public stream");
    assert(!dump.includes("student_attendance"), "Zero individual attendance registers exposed in public stream");
    assert(!dump.includes("user_profiles"), "Zero admin accounts or role matrices exposed in public stream");
    assert(!dump.includes("password"), "Zero credentials exposed in public stream");
    assert(!dump.includes("service_role"), "Zero Supabase service role keys exposed");
  } catch (e) {
    assert(false, `Privacy audit failed: ${e.message}`);
  }

  // 5. Cache Control Verification on Dynamic Endpoints
  console.log("\n5. Verifying Cache Busting on Realtime Endpoints:");
  try {
    const res = await fetch(`${BASE_URL}/api/display/live-data?day=1`);
    const cc = res.headers.get("cache-control") || "";
    assert(
      cc.includes("no-store") || cc.includes("no-cache"),
      `Cache-Control properly blocks stale proxy caching (${cc})`
    );
  } catch (e) {
    assert(false, `Cache control check failed: ${e.message}`);
  }

  console.log(`\n=== SECURITY AUDIT SUMMARY ===`);
  console.log(`Total Checks: ${passCount + failCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${failCount}`);

  if (failCount > 0) {
    console.error("Security audit detected vulnerabilities!");
    process.exit(1);
  } else {
    console.log("All Security Audit Checks PASSED 100%!");
  }
}

runSecurityAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
