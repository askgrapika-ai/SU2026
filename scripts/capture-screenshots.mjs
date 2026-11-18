import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots",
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
  console.log("Launching system Chrome...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
  });

  const page = await browser.newPage();

  // 1. Desktop Dashboard (1440x900)
  console.log("Capturing Desktop Dashboard...");
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "desktop-dashboard.png");

  // 2. Expanded Sidebar View (submenus open)
  console.log("Capturing Expanded Sidebar...");
  // Click on "Institutions" and "Competition Management" to expand submenus
  const institutionsBtn = await page.waitForSelector('button:has-text("Institutions")', { timeout: 3000 }).catch(() => null);
  if (institutionsBtn) await institutionsBtn.click();
  const compBtn = await page.waitForSelector('button:has-text("Competition Management")', { timeout: 3000 }).catch(() => null);
  if (compBtn) await compBtn.click();
  await new Promise((r) => setTimeout(r, 500));
  await saveScreenshot(page, "desktop-expanded-sidebar.png");

  // 3. Collapsed Sidebar View
  console.log("Capturing Collapsed Sidebar...");
  const collapseToggle = await page.waitForSelector('button[aria-label="Toggle sidebar collapse"]', { timeout: 3000 }).catch(() => null);
  if (collapseToggle) {
    await collapseToggle.click();
    await new Promise((r) => setTimeout(r, 600));
  }
  await saveScreenshot(page, "desktop-collapsed-sidebar.png");

  // 4. Responsive Tablet Layout (768x1024)
  console.log("Capturing Tablet Layout...");
  await page.setViewport({ width: 768, height: 1024 });
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "tablet-dashboard.png");

  // 5. Responsive Mobile Layout (375x812)
  console.log("Capturing Mobile Layout...");
  await page.setViewport({ width: 375, height: 812 });
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "mobile-dashboard.png");

  // 6. Central LED Live Display
  console.log("Capturing Central LED Live Display...");
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "live-led-display.png");

  await browser.close();
  console.log("All screenshots successfully captured!");
}

run().catch((err) => {
  console.error("Error capturing screenshots:", err);
  process.exit(1);
});
