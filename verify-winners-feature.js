const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase_winners';

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });

  // 1. Open Winners Roster
  console.log('Navigating to http://localhost:3000/winners ...');
  await page.goto('http://localhost:3000/winners', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1500));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-winners-roster-and-kpis.png'), fullPage: true });
  console.log('Saved 01-winners-roster-and-kpis.png');

  // 2. Click on "Assign Winner From Judges Sheet" tab
  const tabs = await page.$$('button');
  for (const b of tabs) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Assign Winner')) {
      await b.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02-assign-winner-form.png'), fullPage: true });
  console.log('Saved 02-assign-winner-form.png');

  // 3. Click on "Stage Announcer Calling Sheet" tab
  const tabs2 = await page.$$('button');
  for (const b of tabs2) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Stage Announcer')) {
      await b.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03-stage-announcer-sheet.png'), fullPage: true });
  console.log('Saved 03-stage-announcer-sheet.png');

  // 4. Capture Mobile View
  const mobilePage = await browser.newPage();
  await mobilePage.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
  await mobilePage.goto('http://localhost:3000/m', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1500));
  await mobilePage.screenshot({ path: path.join(ARTIFACT_DIR, '04-mobile-live-winners.png'), fullPage: true });
  console.log('Saved 04-mobile-live-winners.png');

  await browser.close();
  console.log('All verification screenshots captured successfully!');
}

run().catch(console.error);
