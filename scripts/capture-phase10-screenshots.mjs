import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-10",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-10",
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
  console.log("Launching Chrome via puppeteer-core for Phase 10...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  // 1. Attendance Dashboard
  console.log("1. Capturing Attendance Dashboard...");
  await page.goto(`${BASE_URL}/attendance`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "01-attendance-dashboard.png");

  // 2. Student Attendance List
  console.log("2. Capturing Student Attendance List...");
  await page.goto(`${BASE_URL}/attendance/students`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "02-student-attendance-list.png");

  // 3. Student Attendance Marking with Correction Modal
  console.log("3. Capturing Student Attendance Marking Dialog...");
  // Click edit button on the first marked student row
  const editButtons = await page.$$('button[title="Correct with Reason"]');
  if (editButtons.length > 0) {
    await editButtons[0].click();
    await new Promise((r) => setTimeout(r, 600));
  }
  await saveScreenshot(page, "03-student-attendance-marking.png");

  // 4. Team Attendance Overview
  console.log("4. Capturing Team Attendance Overview...");
  await page.goto(`${BASE_URL}/attendance/teams`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "04-team-attendance-overview.png");

  // 5. Individual Team Member Attendance
  console.log("5. Capturing Individual Team Member Attendance...");
  // Troupe 0 is already expanded by default, scroll slightly down to capture the roster clearly
  await page.evaluate(() => window.scrollBy(0, 180));
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "05-individual-team-member-attendance.png");

  // 6. Teacher Attendance
  console.log("6. Capturing Teacher Coordinator Attendance...");
  await page.goto(`${BASE_URL}/attendance/teachers`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "06-teacher-attendance.png");

  // 7. Attendance History & Audit Ledger
  console.log("7. Capturing Attendance Audit History...");
  await page.goto(`${BASE_URL}/attendance/history`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "07-attendance-history.png");

  // 8. Attendance Filters Active
  console.log("8. Capturing Attendance Filters...");
  await page.goto(`${BASE_URL}/attendance/students?event_day=1&competition_id=COMP-01`, {
    waitUntil: "networkidle2",
  });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "08-attendance-filters.png");

  // 9. Attendance Reports Overview
  console.log("9. Capturing Attendance Reports Overview...");
  await page.goto(`${BASE_URL}/attendance/reports?dimension=COMPETITION`, {
    waitUntil: "networkidle2",
  });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "09-attendance-reports.png");

  // 10. Exported / Institution-wise Report Preview
  console.log("10. Capturing Exported Report Preview...");
  await page.goto(`${BASE_URL}/attendance/reports?dimension=INSTITUTION`, {
    waitUntil: "networkidle2",
  });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "10-exported-report-preview.png");

  console.log("All 10 Phase 10 screenshots captured successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("Screenshot capture error:", err);
  process.exit(1);
});
