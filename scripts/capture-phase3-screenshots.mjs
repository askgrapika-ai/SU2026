import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-3",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-3",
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

  // 1. All Institutions
  console.log("Capturing 01-all-institutions.png...");
  await page.goto(`${BASE_URL}/institutions`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "01-all-institutions.png");

  // 2. Schools Directory
  console.log("Capturing 02-schools.png...");
  await page.goto(`${BASE_URL}/institutions/schools`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "02-schools.png");

  // 3. Colleges Directory
  console.log("Capturing 03-colleges.png...");
  await page.goto(`${BASE_URL}/institutions/colleges`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "03-colleges.png");

  // 4. Add Institution Page
  console.log("Capturing 04-add-institution.png...");
  await page.goto(`${BASE_URL}/institutions/add`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "04-add-institution.png");

  // 5. Institution Profile Page
  console.log("Capturing 05-institution-profile.png...");
  await page.goto(`${BASE_URL}/institutions/ins-uuid-0001`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "05-institution-profile.png");

  // 6. Branch Management Page
  console.log("Capturing 06-branch-management.png...");
  await page.goto(`${BASE_URL}/institutions/branches`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "06-branch-management.png");

  // 7. Add Branch Dialog Open
  console.log("Capturing 07-add-branch.png...");
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const addBtn = buttons.find((b) => b.textContent && b.textContent.includes("Add Branch"));
    if (addBtn) addBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "07-add-branch.png");

  // 8. Institution Reports Page
  console.log("Capturing 08-institution-reports.png...");
  await page.goto(`${BASE_URL}/institutions/reports`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "08-institution-reports.png");

  await browser.close();
  console.log("All Phase 3 screenshots captured successfully!");
}

run().catch((err) => {
  console.error("Screenshot error:", err);
  process.exit(1);
});
