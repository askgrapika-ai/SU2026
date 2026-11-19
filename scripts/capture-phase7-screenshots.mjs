import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-7",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-7",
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

  // 1. All Competitions Catalog
  console.log("Capturing 01-all-competitions.png...");
  await page.goto(`${BASE_URL}/competitions`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "01-all-competitions.png");

  // 2. Day 1 Competitions Track
  console.log("Capturing 02-day-1-competitions.png...");
  await page.goto(`${BASE_URL}/competitions/day-1`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "02-day-1-competitions.png");

  // 3. Day 2 Competitions Track
  console.log("Capturing 03-day-2-competitions.png...");
  await page.goto(`${BASE_URL}/competitions/day-2`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "03-day-2-competitions.png");

  // 4. Day 3 Competitions Track
  console.log("Capturing 04-day-3-competitions.png...");
  await page.goto(`${BASE_URL}/competitions/day-3`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "04-day-3-competitions.png");

  // 5. Add Competition Form
  console.log("Capturing 05-add-competition.png...");
  await page.goto(`${BASE_URL}/competitions/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "05-add-competition.png");

  // 6. Competition Profile Dossier (COMP-01)
  console.log("Capturing 06-competition-profile.png...");
  await page.goto(`${BASE_URL}/competitions/comp-01`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "06-competition-profile.png");

  // 7. Eligibility Management Matrix
  console.log("Capturing 07-eligibility-management.png...");
  await page.goto(`${BASE_URL}/competitions/eligibility`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "07-eligibility-management.png");

  // 8. Custom Venue Management (Empty State — CRITICAL SPECIFICATION)
  console.log("Capturing 08-venue-management-empty.png...");
  await page.goto(`${BASE_URL}/competitions/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "08-venue-management-empty.png");

  // 9. Add Custom Venue Form (Pre-filled for screenshot)
  console.log("Navigating to Add Venue and filling details...");
  await page.goto(`${BASE_URL}/competitions/venues/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 800));
  await page.type("#venueName", "Sri Krishna Auditorium");
  await page.select("#venueType", "Auditorium");
  await page.type("#venueLocation", "Main Block, Ground Floor");
  await page.type(
    "#venueDescription",
    "Central air-conditioned auditorium with 500 seating capacity, professional acoustics, sound reinforcement, and stage lighting."
  );
  await new Promise((r) => setTimeout(r, 800));

  console.log("Capturing 09-add-custom-venue.png...");
  await saveScreenshot(page, "09-add-custom-venue.png");

  // Submit the form to create Sri Krishna Auditorium
  console.log("Submitting Sri Krishna Auditorium...");
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: "networkidle2" }),
  ]);
  await new Promise((r) => setTimeout(r, 1000));

  // Also create a second custom venue: Sanskrit Bhavan Hall 01
  console.log("Creating second custom venue: Sanskrit Bhavan Hall 01...");
  await page.goto(`${BASE_URL}/competitions/venues/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 600));
  await page.type("#venueName", "Sanskrit Bhavan Hall 01");
  await page.select("#venueType", "Seminar Hall");
  await page.type("#venueLocation", "Academic Block, 1st Floor");
  await page.type(
    "#venueDescription",
    "Seminar hall with 150 seating capacity, projector, audio podium, suitable for literature recitation and chanting."
  );
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: "networkidle2" }),
  ]);
  await new Promise((r) => setTimeout(r, 1000));

  // 10. Venue Management (Populated State)
  console.log("Capturing 10-venue-management-populated.png...");
  await page.goto(`${BASE_URL}/competitions/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "10-venue-management-populated.png");

  // 11. Assign Custom Venue to COMP-01
  console.log("Navigating to COMP-01 dossier to assign custom venue...");
  await page.goto(`${BASE_URL}/competitions/comp-01`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));

  // Find and click "Assign Venue Now" or "Assign Venue" button
  const buttons = await page.$$("button");
  for (const b of buttons) {
    const text = await page.evaluate((el) => el.textContent, b);
    if (text && (text.includes("Assign Venue") || text.includes("Change Venue"))) {
      await b.click();
      break;
    }
  }
  await new Promise((r) => setTimeout(r, 800));

  // Select the venue from dropdown
  const selects = await page.$$("select");
  if (selects.length > 0) {
    const venueSelect = selects[0];
    const optionValues = await page.evaluate((sel) => {
      return Array.from(sel.options).map((o) => o.value).filter((v) => v !== "");
    }, venueSelect);

    if (optionValues.length > 0) {
      await page.select("select", optionValues[0]);
      await new Promise((r) => setTimeout(r, 500));

      const updatedButtons = await page.$$("button");
      for (const ub of updatedButtons) {
        const uText = await page.evaluate((el) => el.textContent, ub);
        if (uText && uText.includes("Save Assignment")) {
          await ub.click();
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  // Capturing 11-competition-venue-assignment.png
  console.log("Capturing 11-competition-venue-assignment.png...");
  await page.goto(`${BASE_URL}/competitions/comp-01`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "11-competition-venue-assignment.png");

  // 12. Competition Reports & Analytics
  console.log("Capturing 12-competition-reports.png...");
  await page.goto(`${BASE_URL}/competitions/reports`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1500));
  await saveScreenshot(page, "12-competition-reports.png");

  await browser.close();
  console.log("All 12 Phase 7 screenshots successfully captured!");
}

run().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
