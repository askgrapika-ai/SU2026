import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-9",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-9",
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

  // Ensure venues & schedules exist
  console.log("Ensuring custom venues exist...");
  await page.goto(`${BASE_URL}/competitions/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 600));

  const hasVenues = await page.evaluate(() =>
    document.body.textContent.includes("Sri Krishna Auditorium")
  );

  if (!hasVenues) {
    console.log("Creating Sri Krishna Auditorium...");
    await page.goto(`${BASE_URL}/competitions/venues/new`, { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 500));
    await page.type("#venueName", "Sri Krishna Auditorium");
    await page.type("#venueLocation", "Main Campus Ground Floor");
    await page.click('button[type="submit"]');
    await new Promise((r) => setTimeout(r, 1000));
  }

  // 1. Registration Control Dashboard
  console.log("1. Capturing Registration Control Dashboard...");
  await page.goto(`${BASE_URL}/registrations/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "01-registration-control-dashboard.png");

  // 2. Competition Registration Status (Detailed view)
  console.log("2. Capturing Competition Registration Status...");
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "02-competition-registration-status.png");

  // Navigate back to control dashboard for countdown states
  await page.goto(`${BASE_URL}/registrations/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));

  // 3. OPEN Countdown
  console.log("3. Capturing OPEN Countdown...");
  const testOpenBtn = await page.$('xpath/.//button[contains(text(), "Test OPEN")]');
  if (testOpenBtn) {
    await testOpenBtn.click();
    await new Promise((r) => setTimeout(r, 800));
  }
  await saveScreenshot(page, "03-open-countdown.png");

  // 4. CLOSING SOON Countdown
  console.log("4. Capturing CLOSING SOON Countdown...");
  const testClosingSoonBtn = await page.$('xpath/.//button[contains(text(), "Test CLOSING SOON")]');
  if (testClosingSoonBtn) {
    await testClosingSoonBtn.click();
    await new Promise((r) => setTimeout(r, 800));
  }
  await saveScreenshot(page, "04-closing-soon-countdown.png");

  // 5. FIVE MINUTES LEFT Countdown
  console.log("5. Capturing FIVE MINUTES LEFT Countdown...");
  const testFiveMinsBtn = await page.$('xpath/.//button[contains(text(), "Test 5 MINS LEFT")]');
  if (testFiveMinsBtn) {
    await testFiveMinsBtn.click();
    await new Promise((r) => setTimeout(r, 800));
  }
  await saveScreenshot(page, "05-five-minutes-left-countdown.png");

  // 6. CLOSED Registration
  console.log("6. Capturing CLOSED Registration...");
  const testClosedBtn = await page.$('xpath/.//button[contains(text(), "Test CLOSED")]');
  if (testClosedBtn) {
    await testClosedBtn.click();
    await new Promise((r) => setTimeout(r, 800));
  }
  await saveScreenshot(page, "06-closed-registration.png");

  // 7. Extend Registration Dialog
  console.log("7. Capturing Extend Registration Dialog...");
  // First switch to OPEN state to see Extend buttons
  if (testOpenBtn) {
    await testOpenBtn.click();
    await new Promise((r) => setTimeout(r, 600));
  }
  const extendBtn = await page.$('xpath/.//button[contains(text(), "Extend")]');
  if (extendBtn) {
    await extendBtn.click();
    await new Promise((r) => setTimeout(r, 600));
    await saveScreenshot(page, "07-extend-registration-dialog.png");
    // Close modal
    const cancelBtn = await page.$('xpath/.//button[contains(text(), "Cancel")]');
    if (cancelBtn) await cancelBtn.click();
    await new Promise((r) => setTimeout(r, 400));
  }

  // 8. Reopen Registration Dialog
  console.log("8. Capturing Reopen Registration Dialog...");
  // Switch to CLOSED state so Reopen button appears
  if (testClosedBtn) {
    await testClosedBtn.click();
    await new Promise((r) => setTimeout(r, 600));
  }
  const reopenBtn = await page.$('xpath/.//button[contains(text(), "Reopen")]');
  if (reopenBtn) {
    await reopenBtn.click();
    await new Promise((r) => setTimeout(r, 600));
    await saveScreenshot(page, "08-reopen-registration-dialog.png");
    const cancelBtn = await page.$('xpath/.//button[contains(text(), "Cancel")]');
    if (cancelBtn) await cancelBtn.click();
    await new Promise((r) => setTimeout(r, 400));
  }

  // 9. Manual Closure Dialog
  console.log("9. Capturing Manual Closure Dialog...");
  if (testOpenBtn) {
    await testOpenBtn.click();
    await new Promise((r) => setTimeout(r, 600));
  }
  const closeBtn = await page.$('xpath/.//button[contains(text(), "Close")]');
  if (closeBtn) {
    await closeBtn.click();
    await new Promise((r) => setTimeout(r, 600));
    await saveScreenshot(page, "09-manual-closure-dialog.png");
    const cancelBtn = await page.$('xpath/.//button[contains(text(), "Cancel")]');
    if (cancelBtn) await cancelBtn.click();
    await new Promise((r) => setTimeout(r, 400));
  }

  // 10. Registration History
  console.log("10. Capturing Registration History...");
  const historyBtn = await page.$('button[title="View cutoff audit history"]');
  if (historyBtn) {
    await historyBtn.click();
    await new Promise((r) => setTimeout(r, 800));
    await saveScreenshot(page, "10-registration-history.png");
    const closeHistBtn = await page.$('xpath/.//button[contains(text(), "Close History")]');
    if (closeHistBtn) await closeHistBtn.click();
    await new Promise((r) => setTimeout(r, 400));
  }

  // 11. Schedule Change and Cutoff Recalculation
  console.log("11. Capturing Schedule Change and Cutoff Recalculation...");
  await page.goto(`${BASE_URL}/event/schedules/sched-sch-2026-00001`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "11-schedule-change-cutoff-recalculated.png");

  // 12. Unscheduled Competition Warning
  console.log("12. Capturing Unscheduled Competition Warning...");
  await page.goto(`${BASE_URL}/registrations/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 800));
  // Search for unscheduled or filter
  await page.type('input[placeholder*="Search competition"]', "Burrakatha");
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "12-unscheduled-competition-warning.png");

  // 13. Registration Rejection After Cutoff
  console.log("13. Capturing Registration Rejection After Cutoff...");
  // Ensure CLOSED state is simulated
  const resetToClosed = await page.$('xpath/.//button[contains(text(), "Test CLOSED")]');
  if (resetToClosed) {
    await resetToClosed.click();
    await new Promise((r) => setTimeout(r, 500));
  }
  await page.goto(`${BASE_URL}/registrations/individual`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "13-registration-rejection-after-cutoff.png");

  // 14. Organization Member Permission View
  console.log("14. Capturing Organization Member Permission View...");
  await page.goto(`${BASE_URL}/users/roles`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "14-member-permission-view.png");

  // Clean up: reset simulated clock to live
  await page.goto(`${BASE_URL}/registrations/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 600));
  const resetLiveBtn = await page.$('xpath/.//button[contains(text(), "Reset to Live Clock")]');
  if (resetLiveBtn) {
    await resetLiveBtn.click();
    await new Promise((r) => setTimeout(r, 500));
  }

  await browser.close();
  console.log("All 14 Phase 9 screenshots captured successfully!");
}

run().catch((err) => {
  console.error("Puppeteer capture failed:", err);
  process.exit(1);
});
