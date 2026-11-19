import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = "http://localhost:3000";

const DIRS = [
  "E:\\anti gravity\\SU2026\\docs\\screenshots\\phase-8",
  "C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase-8",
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

  // 0. Ensure Phase 7 custom venues are present
  console.log("Checking Phase 7 custom venues...");
  await page.goto(`${BASE_URL}/competitions/venues`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 800));
  const hasVenues = await page.evaluate(() =>
    document.body.textContent.includes("Sri Krishna Auditorium")
  );

  if (!hasVenues) {
    console.log("Creating custom venue 1: Sri Krishna Auditorium...");
    await page.goto(`${BASE_URL}/competitions/venues/new`, { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 600));
    await page.type("#venueName", "Sri Krishna Auditorium");
    await page.select("#venueType", "Auditorium");
    await page.type("#venueLocation", "Main Block, Ground Floor");
    await page.type(
      "#venueDescription",
      "Central air-conditioned auditorium with 500 seating capacity."
    );
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: "networkidle2" }),
    ]);
    await new Promise((r) => setTimeout(r, 800));

    console.log("Creating custom venue 2: Sanskrit Bhavan Hall 01...");
    await page.goto(`${BASE_URL}/competitions/venues/new`, { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 600));
    await page.type("#venueName", "Sanskrit Bhavan Hall 01");
    await page.select("#venueType", "Seminar Hall");
    await page.type("#venueLocation", "Academic Block, 1st Floor");
    await page.type("#venueDescription", "Seminar hall with 150 seating capacity.");
    await Promise.all([
      page.click('button[type="submit"]'),
      page.waitForNavigation({ waitUntil: "networkidle2" }),
    ]);
    await new Promise((r) => setTimeout(r, 1000));
  }

  // 1. Event Day Management (3 Official Festival Days)
  console.log("Capturing 01-event-day-management.png...");
  await page.goto(`${BASE_URL}/event/days`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "01-event-day-management.png");

  // 2. All Schedules Master Timetable
  console.log("Capturing 02-all-schedules.png...");
  await page.goto(`${BASE_URL}/event/schedules`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  const buttons = await page.$$("button");
  for (const b of buttons) {
    const text = await page.evaluate((el) => el.textContent, b);
    if (text && text.includes("List Table")) {
      await b.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "02-all-schedules.png");

  // 3. Create Schedule Slot
  console.log("Capturing 03-create-schedule.png...");
  await page.goto(`${BASE_URL}/event/schedules/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "03-create-schedule.png");

  // 4. Schedule Slot Details Console
  console.log("Capturing 04-schedule-details.png...");
  await page.goto(`${BASE_URL}/event/schedules/sched-sch-2026-00001`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "04-schedule-details.png");

  // 5. Day-Wise Timetable
  console.log("Capturing 05-day-wise-timetable.png...");
  await page.goto(`${BASE_URL}/event/timetable`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "05-day-wise-timetable.png");

  // 6. Venue-Wise Timetable
  console.log("Capturing 06-venue-wise-timetable.png...");
  await page.goto(`${BASE_URL}/event/venue-schedule`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "06-venue-wise-timetable.png");

  // 7. Competition-Wise Schedule (Scheduled Sessions in Competition Profile)
  console.log("Capturing 07-competition-wise-schedule.png...");
  await page.goto(`${BASE_URL}/competitions/comp-01`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  const compButtons = await page.$$("button");
  for (const b of compButtons) {
    const text = await page.evaluate((el) => el.textContent, b);
    if (text && text.includes("Scheduled Sessions")) {
      await b.click();
      await new Promise((r) => setTimeout(r, 600));
      break;
    }
  }
  await saveScreenshot(page, "07-competition-wise-schedule.png");

  // 8. 2D Timeline Matrix View
  console.log("Capturing 08-timeline-view.png...");
  await page.goto(`${BASE_URL}/event/timeline`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "08-timeline-view.png");

  // 9. Schedule Conflict Warning (Intentional overlap in same venue)
  console.log("Capturing 09-schedule-conflict-warning.png...");
  await page.goto(`${BASE_URL}/event/schedules/new`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1000));
  const timeInputs = await page.$$('input[type="time"]');
  if (timeInputs.length >= 2) {
    // Day 1, Sri Krishna Auditorium is already booked 09:00 - 11:30
    // Try setting 09:30 - 10:30 to trigger venue collision warning
    await timeInputs[0].click({ clickCount: 3 });
    await timeInputs[0].type("09:30");
    await timeInputs[1].click({ clickCount: 3 });
    await timeInputs[1].type("10:30");
    await new Promise((r) => setTimeout(r, 800));
  }
  await saveScreenshot(page, "09-schedule-conflict-warning.png");

  // 10. Participant & Team Stage Allocation
  console.log("Capturing 10-participant-allocation.png...");
  await page.goto(`${BASE_URL}/event/participants`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "10-participant-allocation.png");

  // 11. Faculty Teacher Assignment
  console.log("Capturing 11-teacher-assignment.png...");
  await page.goto(`${BASE_URL}/event/schedules/sched-sch-2026-00001/teachers`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "11-teacher-assignment.png");

  // 12. Reschedule Interface
  console.log("Capturing 12-reschedule-interface.png...");
  await page.goto(`${BASE_URL}/event/schedules/sched-sch-2026-00001/reschedule`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "12-reschedule-interface.png");

  // 13. Event Schedule Reports & Analytics
  console.log("Capturing 13-schedule-reports.png...");
  await page.goto(`${BASE_URL}/event/reports`, { waitUntil: "networkidle2" });
  await new Promise((r) => setTimeout(r, 1200));
  await saveScreenshot(page, "13-schedule-reports.png");

  console.log("All 13 Phase 8 screenshots captured successfully!");
  await browser.close();
}

run().catch((err) => {
  console.error("Puppeteer script failed:", err);
  process.exit(1);
});
