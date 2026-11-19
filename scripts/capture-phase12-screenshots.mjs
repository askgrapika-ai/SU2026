import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-12",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-12",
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
  console.log("Launching Chrome via puppeteer-core for Phase 12...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: { width: 1440, height: 900 },
  });

  const page = await browser.newPage();

  // 1. Live Competition Dashboard (/live)
  console.log("1. Capturing Live Competition Dashboard (/live)...");
  await page.goto(`${BASE_URL}/live`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "01-live-competition-dashboard.png");

  // 2. Currently Live Competitions (Zoomed into Live cards)
  console.log("2. Capturing Currently Live Competitions...");
  await page.evaluate(() => window.scrollBy(0, 180));
  await new Promise((r) => setTimeout(r, 600));
  await saveScreenshot(page, "02-currently-live-competitions.png");

  // 3. Upcoming Competitions (/live/upcoming)
  console.log("3. Capturing Upcoming Competitions (/live/upcoming)...");
  await page.goto(`${BASE_URL}/live/upcoming`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "03-upcoming-competitions.png");

  // 4. Venue-wise Live Status (/live/venues)
  console.log("4. Capturing Venue-wise Live Status (/live/venues)...");
  await page.goto(`${BASE_URL}/live/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "04-venue-wise-live-status.png");

  // Navigate to Stage Control Desk for action modals (/live/control)
  console.log("Navigating to Stage Control Desk (/live/control)...");
  await page.goto(`${BASE_URL}/live/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));

  // 5. Start Confirmation Modal
  console.log("5. Capturing Start Confirmation Modal...");
  const startButtons = await page.$$("button");
  for (const btn of startButtons) {
    const text = await page.evaluate((el) => el.textContent, btn);
    if (text && text.trim().startsWith("Start")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "05-start-confirmation-modal.png");
  // Close dialog
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 400));

  // 6. Pause Confirmation Modal (find Pause button on Live row)
  console.log("6. Capturing Pause Confirmation Modal...");
  const pauseButtons = await page.$$("button");
  for (const btn of pauseButtons) {
    const text = await page.evaluate((el) => el.textContent, btn);
    if (text && text.trim().startsWith("Pause")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "06-pause-confirmation-modal.png");
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 400));

  // 7. Resume Control Modal (find Resume button on Paused row)
  console.log("7. Capturing Resume Control Modal...");
  const resumeButtons = await page.$$("button");
  for (const btn of resumeButtons) {
    const text = await page.evaluate((el) => el.textContent, btn);
    if (text && text.trim().startsWith("Resume")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "07-resume-control-modal.png");
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 400));

  // 8. Complete Confirmation Modal
  console.log("8. Capturing Complete Confirmation Modal...");
  const completeButtons = await page.$$("button");
  for (const btn of completeButtons) {
    const text = await page.evaluate((el) => el.textContent, btn);
    if (text && text.trim().startsWith("Complete")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "08-complete-confirmation-modal.png");
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 400));

  // 9. Cancel Confirmation Modal
  console.log("9. Capturing Cancel Confirmation Modal...");
  const cancelButtons = await page.$$("button");
  for (const btn of cancelButtons) {
    const text = await page.evaluate((el) => el.textContent, btn);
    if (text && text.trim().startsWith("Cancel")) {
      await btn.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "09-cancel-confirmation-modal.png");
  await page.keyboard.press("Escape");
  await new Promise((r) => setTimeout(r, 400));

  // 10. Competition Status History (/live/history)
  console.log("10. Capturing Competition Status History (/live/history)...");
  await page.goto(`${BASE_URL}/live/history`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "10-competition-status-history.png");

  // 11. Multiple Session Status View (/live/sessions)
  console.log("11. Capturing Multi-Session Status View (/live/sessions)...");
  await page.goto(`${BASE_URL}/live/sessions`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "11-multiple-session-status-view.png");

  // 12. Competition Duration and Timeline (/live/completed)
  console.log("12. Capturing Competition Duration and Timeline (/live/completed)...");
  await page.goto(`${BASE_URL}/live/completed`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "12-competition-duration-timeline.png");

  // 13. Role-based Live Controls (/live/control)
  console.log("13. Capturing Role-based Live Controls (/live/control)...");
  await page.goto(`${BASE_URL}/live/control`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  await saveScreenshot(page, "13-role-based-live-controls.png");

  console.log("All 13 Phase 12 screenshots captured successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
