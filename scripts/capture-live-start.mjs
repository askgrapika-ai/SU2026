import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const ARTIFACT_DIR = "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\live";
const DOCS_DIR = "E:\\anti gravity\\SU2026\\docs\\screenshots\\live";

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

  // 1. Capture Live Control Desk
  console.log("Navigating to /live/control...");
  await page.goto(`${BASE_URL}/live/control`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1000));
  await save(page, "01-live-competition-status-control.png");

  // 2. Capture Public Live Information Display (LED Board)
  console.log("Navigating to /display/main...");
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1000));
  await save(page, "02-public-live-information-display.png");

  await browser.close();
  console.log("Screenshots captured!");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
