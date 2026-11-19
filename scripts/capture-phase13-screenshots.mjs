import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-13",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-13",
];

for (const d of DIRS) {
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d, { recursive: true });
  }
}

async function saveScreenshot(page, filename, options = { fullPage: false }) {
  for (const d of DIRS) {
    const filePath = path.join(d, filename);
    await page.screenshot({ path: filePath, ...options });
    console.log(`Saved screenshot: ${filePath}`);
  }
}

async function run() {
  console.log("Launching Chrome via puppeteer-core for Phase 13 screenshots...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1600,1000"],
    defaultViewport: { width: 1600, height: 1000 },
  });

  const page = await browser.newPage();

  // 1. Unified Live Display Desktop Overview (/display/main)
  console.log("1. Capturing Unified Live Display Desktop Overview (/display/main)...");
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 2000));
  await saveScreenshot(page, "01-unified-live-display-desktop.png");

  // 2. Section A: Happening Now & Upcoming Alert Cards
  console.log("2. Capturing Section A: Happening Now & Upcoming Alert Cards...");
  await page.evaluate(() => window.scrollTo(0, 80));
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "02-section-a-happening-now.png");

  // 3. Section B: Venue-wise Live Status
  console.log("3. Capturing Section B: Venue-wise Live Status...");
  await page.evaluate(() => {
    const el = document.getElementById("section-b-heading");
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
  });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "03-section-b-venue-wise-status.png");

  // 4. Section C: Full Competition Schedule
  console.log("4. Capturing Section C: Full Competition Schedule...");
  await page.evaluate(() => {
    const el = document.getElementById("section-c-heading");
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
  });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "04-section-c-full-competition-schedule.png");

  // 5. Live Announcements Ticker
  console.log("5. Capturing Live Announcements Ticker...");
  await page.evaluate(() => window.scrollTo(0, 0));
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "05-live-announcements-ticker.png");

  // 6. Event Day Selection (Switch to Day 2)
  console.log("6. Capturing Event Day Selection (Day 2)...");
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const day2Btn = buttons.find((b) => b.textContent && b.textContent.includes("Day 2"));
    if (day2Btn) day2Btn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "06-event-day-selection.png");

  // Switch back to Day 1
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const day1Btn = buttons.find((b) => b.textContent && b.textContent.includes("Day 1"));
    if (day1Btn) day1Btn.click();
  });
  await new Promise((r) => setTimeout(r, 1000));

  // 7. Schedule Rotation Progress
  console.log("7. Capturing Schedule Rotation Progress...");
  await page.evaluate(() => {
    const el = document.getElementById("section-c-heading");
    if (el) el.scrollIntoView({ behavior: "instant", block: "start" });
  });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "07-schedule-rotation-progress.png");

  // 8. Admin Display Control Center (/settings/display)
  console.log("8. Capturing Admin Display Control Center (/settings/display)...");
  await page.goto(`${BASE_URL}/settings/display`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "08-admin-display-control-center.png");

  // 9. New Announcement Modal
  console.log("9. Capturing New Announcement Modal...");
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const newBtn = buttons.find((b) => b.textContent && b.textContent.includes("New Announcement"));
    if (newBtn) newBtn.click();
  });
  await new Promise((r) => setTimeout(r, 800));
  await saveScreenshot(page, "09-new-announcement-modal.png");

  // Close modal
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 500));

  // 10. Display Standby Mode simulation
  console.log("10. Simulating Standby Mode...");
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const standbyBtn = buttons.find((b) => b.textContent && b.textContent.includes("Switch to Standby Mode"));
    if (standbyBtn) standbyBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));
  // Navigate to /display/main to capture standby screen
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "10-display-standby-mode.png");

  // Re-enable broadcast
  await page.goto(`${BASE_URL}/settings/display`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll("button"));
    const enableBtn = buttons.find((b) => b.textContent && b.textContent.includes("Enable Public Broadcast"));
    if (enableBtn) enableBtn.click();
  });
  await new Promise((r) => setTimeout(r, 1500));

  // 11. Public Display 1080p TV / Projector Resolution (1920x1080)
  console.log("11. Capturing 1080p TV / Projector Display (1920x1080)...");
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "11-public-display-tv-4k-layout.png");

  // 12. Public Display Tablet View (1024x768)
  console.log("12. Capturing Tablet View (1024x768)...");
  await page.setViewport({ width: 1024, height: 768 });
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "12-public-display-tablet-view.png");

  // 13. Public Display Mobile View (390x844)
  console.log("13. Capturing Mobile View (390x844)...");
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(`${BASE_URL}/display/main`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "13-public-display-mobile-view.png");

  // 14. Secure Public API Endpoint (/api/display/live-data)
  console.log("14. Capturing Secure Public API Endpoint (/api/display/live-data)...");
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/api/display/live-data?day=1`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "14-secure-public-api-endpoint.png");

  await browser.close();
  console.log("All 14 Phase 13 screenshots successfully captured!");
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
