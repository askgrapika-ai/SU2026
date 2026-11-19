import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-6",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-6",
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
  console.log("Launching Chrome via puppeteer-core...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  // 1. All Teachers
  console.log("Capturing 01-all-teachers.png...");
  await page.goto(`${BASE_URL}/teachers`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "01-all-teachers.png");

  // 2. Add Teacher
  console.log("Capturing 02-add-teacher.png...");
  await page.goto(`${BASE_URL}/teachers/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "02-add-teacher.png");

  // 3. Teacher Profile
  console.log("Capturing 03-teacher-profile.png...");
  await page.goto(`${BASE_URL}/teachers/tch-uuid-001`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "03-teacher-profile.png");

  // 4. Edit Teacher
  console.log("Capturing 04-edit-teacher.png...");
  await page.goto(`${BASE_URL}/teachers/tch-uuid-001/edit`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "04-edit-teacher.png");

  // 5. Student Assignments
  console.log("Capturing 05-student-assignments.png...");
  await page.goto(`${BASE_URL}/teachers/tch-uuid-001/students`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "05-student-assignments.png");

  // 6. Competition Assignments
  console.log("Capturing 06-competition-assignments.png...");
  await page.goto(`${BASE_URL}/teachers/tch-uuid-001/competitions`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "06-competition-assignments.png");

  // 7. Venue Assignment Preparation
  console.log("Capturing 07-venue-assignment-preparation.png...");
  await page.goto(`${BASE_URL}/teachers/tch-uuid-001/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "07-venue-assignment-preparation.png");

  // 8. Teacher Reports
  console.log("Capturing 08-teacher-reports.png...");
  await page.goto(`${BASE_URL}/teachers/reports`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "08-teacher-reports.png");

  await browser.close();
  console.log("All 8 Phase 6 screenshots successfully captured!");
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
