import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-4",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-4",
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
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // 1. All Students Dashboard
  console.log("Capturing 01-all-students.png...");
  await page.goto(`${BASE_URL}/students`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "01-all-students.png");

  // 2. Add Student Page Overview
  console.log("Capturing 02-add-student.png...");
  await page.goto(`${BASE_URL}/students/add`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "02-add-student.png");

  // 3. Institution Selection in Add Student
  console.log("Capturing 03-institution-selection.png...");
  await page.goto(`${BASE_URL}/students/add`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 500));
  // Scroll to Section B
  await page.evaluate(() => {
    window.scrollBy(0, 300);
  });
  await new Promise((r) => setTimeout(r, 400));
  await saveScreenshot(page, "03-institution-selection.png");

  // 4. Branch Selection with Branches Loaded
  console.log("Capturing 04-branch-selection.png...");
  // Select College to see college branches or select Sri Chaitanya School
  await page.evaluate(() => {
    window.scrollBy(0, 200);
  });
  await new Promise((r) => setTimeout(r, 400));
  await saveScreenshot(page, "04-branch-selection.png");

  // 5. Automatic Category Identification Banner
  console.log("Capturing 05-category-identification.png...");
  await page.evaluate(() => {
    window.scrollBy(0, 250);
  });
  await new Promise((r) => setTimeout(r, 400));
  await saveScreenshot(page, "05-category-identification.png");

  // 6. Student Profile Dossier
  console.log("Capturing 06-student-profile.png...");
  await page.goto(`${BASE_URL}/students/stu-uuid-0001`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "06-student-profile.png");

  // 7. Edit Student Page
  console.log("Capturing 07-edit-student.png...");
  await page.goto(`${BASE_URL}/students/stu-uuid-0001/edit`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "07-edit-student.png");

  // 8. Category Views Filter (e.g. Sub Juniors Tab)
  console.log("Capturing 08-category-views.png...");
  await page.goto(`${BASE_URL}/students`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 500));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const catBtn = buttons.find((b) => b.textContent && b.textContent.includes("Sub Juniors"));
    if (catBtn) catBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "08-category-views.png");

  // 9. Student Reports & Analytics
  console.log("Capturing 09-student-reports.png...");
  await page.goto(`${BASE_URL}/students/reports`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "09-student-reports.png");

  await browser.close();
  console.log("All 9 Phase 4 screenshots captured successfully!");
}

run().catch((err) => {
  console.error("Screenshot error:", err);
  process.exit(1);
});
