import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const ARTIFACT_DIR = "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\enhancements";
const DOCS_DIR = "E:\\anti gravity\\SU2026\\docs\\screenshots\\enhancements";

[ARTIFACT_DIR, DOCS_DIR].forEach((d) => {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
});

async function save(page, name) {
  const p1 = path.join(ARTIFACT_DIR, name);
  const p2 = path.join(DOCS_DIR, name);
  await page.screenshot({ path: p1, fullPage: false });
  await page.screenshot({ path: p2, fullPage: false });
  console.log(`Saved: ${name}`);
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1400,900"],
    defaultViewport: { width: 1400, height: 900 },
  });

  const page = await browser.newPage();

  // Login as Super Admin
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle0" });
  const superAdminBtn = await page.$("xpath///button[contains(., 'Super Admin')]");
  if (superAdminBtn) {
    await superAdminBtn.click();
    await page.waitForNavigation({ waitUntil: "networkidle0" });
  }

  // 1. Capture Spot Registration Counter (High Contrast)
  console.log("Navigating to /registrations/spot...");
  await page.goto(`${BASE_URL}/registrations/spot`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  await save(page, "01-spot-registration-counter-high-contrast.png");

  // 2. Fill form to register student for Bhagavad Gita
  console.log("Filling spot registration form...");
  await page.type("input[placeholder*='Chanakya Akondi']", "Lakshmi Narayana");
  
  // Select Class (Degree)
  const classSelects = await page.$$("select");
  if (classSelects.length >= 3) {
    await classSelects[2].select("cls-uuid-0015"); // Degree
  }
  
  await page.type("input[placeholder*='9100604935']", "9848011223");
  await page.type("input[placeholder*='S. V. Murthy']", "L. Venkatesh");
  
  await new Promise((r) => setTimeout(r, 600));
  await save(page, "02-spot-registration-form-filled.png");

  // 3. Click Confirm & Issue Spot Registration
  console.log("Clicking Confirm button...");
  const submitBtn = await page.$("button[type='submit']");
  if (submitBtn) {
    await submitBtn.click();
    await new Promise((r) => setTimeout(r, 1200));
  }
  await save(page, "03-spot-registration-token-issued-success.png");

  // 4. Capture Judge Calling Sheets
  console.log("Navigating to /reports/judge-sheets...");
  await page.goto(`${BASE_URL}/reports/judge-sheets`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  await save(page, "04-judge-calling-sheet-a4-preview.png");

  await browser.close();
  console.log("All enhancement screenshots captured successfully!");
}

run().catch((err) => {
  console.error("Screenshot error:", err);
  process.exit(1);
});
