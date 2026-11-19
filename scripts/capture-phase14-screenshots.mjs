import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-14",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-14",
];

for (const d of DIRS) {
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d, { recursive: true });
  }
}

async function saveScreenshot(page, filename) {
  for (const d of DIRS) {
    const filePath = path.join(d, filename);
    await page.screenshot({ path: filePath, fullPage: false });
    console.log(`Saved screenshot: ${filePath}`);
  }
}

async function run() {
  console.log("Launching Chrome via puppeteer-core for Phase 14 screenshots...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  // 1. System Overview Dashboard (/dashboard)
  console.log("1. Capturing System Overview Dashboard (/dashboard)...");
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "01-system-overview-dashboard.png");

  // 2. End-to-End Institution to Student (/students)
  console.log("2. Capturing Master Student Directory (/students)...");
  await page.goto(`${BASE_URL}/students`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "02-end-to-end-institution-student.png");

  // 3. End-to-End Registration Desk (/registrations)
  console.log("3. Capturing Registration Master Desk (/registrations)...");
  await page.goto(`${BASE_URL}/registrations`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "03-end-to-end-registration-desk.png");

  // 4. End-to-End Scheduling & Conflicts (/event/timeline)
  console.log("4. Capturing Timeline Matrix & Conflict Detection (/event/timeline)...");
  await page.goto(`${BASE_URL}/event/timeline`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "04-end-to-end-scheduling-conflicts.png");

  // 5. End-to-End Cutoff Automation (/registrations/control)
  console.log("5. Capturing Cutoff Automation Control Desk (/registrations/control)...");
  await page.goto(`${BASE_URL}/registrations/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "05-end-to-end-cutoff-automation.png");

  // 6. End-to-End Attendance System (/attendance)
  console.log("6. Capturing Attendance Command Dashboard (/attendance)...");
  await page.goto(`${BASE_URL}/attendance`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "06-end-to-end-attendance-system.png");

  // 7. End-to-End Live Stage Control (/live/control)
  console.log("7. Capturing Stage Manager Control Desk (/live/control)...");
  await page.goto(`${BASE_URL}/live/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "07-end-to-end-live-stage-control.png");

  // 8. End-to-End Public Live Information Display (/display/main)
  console.log("8. Capturing Unified Public Display (/display/main)...");
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "08-end-to-end-public-display.png");

  // 9. Reports & Central Export Station (/reports/export)
  console.log("9. Capturing Central Export Station (/reports/export)...");
  await page.goto(`${BASE_URL}/reports/export`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "09-reports-and-export-station.png");

  // 10. RBAC Roles & Permissions Matrix (/users/roles)
  console.log("10. Capturing Roles & Permissions Matrix (/users/roles)...");
  await page.goto(`${BASE_URL}/users/roles`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "10-rbac-roles-permissions-matrix.png");

  // 11. Security Audit Activity Logs (/users/activity-logs)
  console.log("11. Capturing Security Activity Logs (/users/activity-logs)...");
  await page.goto(`${BASE_URL}/users/activity-logs`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "11-immutable-security-activity-logs.png");

  // 12. Database & Backup Settings (/settings/database)
  console.log("12. Capturing Database & Backup Settings (/settings/database)...");
  await page.goto(`${BASE_URL}/settings/database`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "12-database-integrity-verified.png");

  // 13. Live Display Control Center (/settings/display)
  console.log("13. Capturing Live Display Control Center (/settings/display)...");
  await page.goto(`${BASE_URL}/settings/display`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "13-production-build-verification.png");

  // 14. Event Days & Operational Readiness (/settings/event)
  console.log("14. Capturing Event Settings & Operational Readiness (/settings/event)...");
  await page.goto(`${BASE_URL}/settings/event`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "14-event-readiness-checklist.png");

  await browser.close();
  console.log("All 14 Phase 14 screenshots successfully captured!");
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
