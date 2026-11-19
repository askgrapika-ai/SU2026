import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-5",
  "C:\\Users\\admin1\\.gemini\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-5",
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

  // 1. All Registrations Dashboard
  console.log("Capturing 01-all-registrations.png...");
  await page.goto(`${BASE_URL}/registrations`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "01-all-registrations.png");

  // 2. Pre-Registrations Portal
  console.log("Capturing 02-pre-registrations.png...");
  await page.goto(`${BASE_URL}/registrations/pre`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "02-pre-registrations.png");

  // 3. Fast Spot Registration Desk
  console.log("Capturing 03-spot-registration.png...");
  await page.goto(`${BASE_URL}/registrations/spot`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "03-spot-registration.png");

  // 4. Individual Registration Form
  console.log("Capturing 04-individual-registration.png...");
  await page.goto(`${BASE_URL}/registrations/individual`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "04-individual-registration.png");

  // 5. Group / Team Registration Form
  console.log("Capturing 05-group-registration.png...");
  await page.goto(`${BASE_URL}/registrations/group`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "05-group-registration.png");

  // 6. Team Member Selection & Roster
  console.log("Capturing 06-team-member-selection.png...");
  await page.goto(`${BASE_URL}/registrations/group`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 500));
  // Scroll down to roster area
  await page.evaluate(() => {
    window.scrollBy(0, 350);
  });
  await new Promise((r) => setTimeout(r, 400));
  await saveScreenshot(page, "06-team-member-selection.png");

  // 7. Registration Details Dossier
  console.log("Capturing 07-registration-details.png...");
  await page.goto(`${BASE_URL}/registrations/reg-003`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "07-registration-details.png");

  // 8. Duplicate Detection Warning & Sandbox
  console.log("Capturing 08-duplicate-warning.png...");
  await page.goto(`${BASE_URL}/registrations/duplicates`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  // Click "Run 4-Point Duplicate Evaluation" button to show collision alert
  await page.evaluate(() => {
    const btn = document.querySelector('button[type="submit"]');
    if (btn) btn.click();
  });
  await new Promise((r) => setTimeout(r, 700));
  await saveScreenshot(page, "08-duplicate-warning.png");

  // 9. Bulk Excel Import (Initial screen with instructions & upload)
  console.log("Capturing 09-excel-import.png...");
  await page.goto(`${BASE_URL}/registrations/import`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "09-excel-import.png");

  // 10. Excel Import Multi-Stage Validation Results
  console.log("Capturing 10-import-validation.png...");
  await page.evaluate(() => {
    // Click "Load Pre-configured Demo Batch"
    const buttons = Array.from(document.querySelectorAll("button"));
    const demoBtn = buttons.find((b) => b.textContent && b.textContent.includes("Load Pre-configured Demo Batch"));
    if (demoBtn) demoBtn.click();
  });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "10-import-validation.png");

  // 11. Registration Reports & Demographics
  console.log("Capturing 11-registration-reports.png...");
  await page.goto(`${BASE_URL}/registrations/reports`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "11-registration-reports.png");

  console.log("All 11 Phase 5 screenshots captured successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("Puppeteer script error:", err);
  process.exit(1);
});
