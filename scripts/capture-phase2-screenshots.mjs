import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots",
];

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

  // 1. Capture Add Member Form Modal
  console.log("Capturing Add Member Form Dialog...");
  await page.goto(`${BASE_URL}/users`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));

  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll("button"));
    const addBtn = btns.find((b) => b.textContent && b.textContent.includes("Add Member"));
    if (addBtn) addBtn.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "phase2-add-member-form.png");

  // 2. Capture Permission Matrix for Registration Team
  console.log("Capturing Registration Team Permission Matrix...");
  await page.goto(`${BASE_URL}/users/roles`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));

  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const regBtn = buttons.find((b) => b.textContent && b.textContent.includes("Registration Team"));
    if (regBtn) regBtn.click();
  });
  await new Promise((r) => setTimeout(r, 500));
  await saveScreenshot(page, "phase2-permission-matrix.png");

  await browser.close();
  console.log("Completed re-capturing modals!");
}

run().catch(console.error);
