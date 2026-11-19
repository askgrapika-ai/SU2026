import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-11",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-11",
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
  console.log("Launching Chrome via puppeteer-core for Phase 11...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  // 1. Analytics Dashboard
  console.log("1. Capturing Analytics Dashboard (/reports)...");
  await page.goto(`${BASE_URL}/reports`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "01-analytics-dashboard.png");

  // 2. Institution Analytics
  console.log("2. Capturing Institution Analytics (/reports/institutions)...");
  await page.goto(`${BASE_URL}/reports/institutions`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "02-institution-analytics.png");

  // 3. Student Analytics
  console.log("3. Capturing Student Analytics (/reports/students)...");
  await page.goto(`${BASE_URL}/reports/students`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "03-student-analytics.png");

  // 4. Registration Analytics
  console.log("4. Capturing Registration Analytics (/reports/registrations)...");
  await page.goto(`${BASE_URL}/reports/registrations`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "04-registration-analytics.png");

  // 5. Competition Analytics
  console.log("5. Capturing Competition Analytics (/reports/competitions)...");
  await page.goto(`${BASE_URL}/reports/competitions`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "05-competition-analytics.png");

  // 6. Day-wise Analytics
  console.log("6. Capturing Day-wise Analytics (/reports/day-wise)...");
  await page.goto(`${BASE_URL}/reports/day-wise`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "06-day-wise-analytics.png");

  // 7. Category-wise Analytics
  console.log("7. Capturing Category-wise Analytics (/reports/categories)...");
  await page.goto(`${BASE_URL}/reports/categories`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "07-category-wise-analytics.png");

  // 8. Teacher Analytics
  console.log("8. Capturing Teacher Analytics (/reports/teachers)...");
  await page.goto(`${BASE_URL}/reports/teachers`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "08-teacher-analytics.png");

  // 9. Team Analytics
  console.log("9. Capturing Team Analytics (/reports/teams)...");
  await page.goto(`${BASE_URL}/reports/teams`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "09-team-analytics.png");

  // 10. Attendance Analytics
  console.log("10. Capturing Attendance Analytics (/reports/attendance)...");
  await page.goto(`${BASE_URL}/reports/attendance`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "10-attendance-analytics.png");

  // 11. Venue & Schedule Analytics
  console.log("11. Capturing Venue & Schedule Analytics (/reports/venues)...");
  await page.goto(`${BASE_URL}/reports/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "11-venue-schedule-analytics.png");

  // 12. Registration Cutoff Analytics (Scroll down in venues or view cutoffs)
  console.log("12. Capturing Registration Cutoff Analytics...");
  await page.evaluate(() => window.scrollBy(0, 400));
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "12-registration-cutoff-analytics.png");

  // 13. Global Filters Applied
  console.log("13. Capturing Global Filters...");
  await page.goto(`${BASE_URL}/reports/students`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 800));
  const searchInput = await page.$('input[placeholder*="Search"]');
  if (searchInput) {
    await searchInput.type("Aditya");
    await new Promise((r) => setTimeout(r, 600));
  }
  await saveScreenshot(page, "13-global-filters.png");

  // 14. Export Center
  console.log("14. Capturing Export Center (/reports/export)...");
  await page.goto(`${BASE_URL}/reports/export`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "14-export-center.png");

  // 15. Sample Export Preview / Action
  console.log("15. Capturing Sample Export Action...");
  const excelButtons = await page.$$('button');
  for (const btn of excelButtons) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text && text.includes("Download Excel (.xlsx)")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "15-sample-export-preview.png");

  console.log("All Phase 11 screenshots captured successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
