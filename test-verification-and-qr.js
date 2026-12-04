const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase_attendance_qr';

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();

  // 1. Desktop view for Pre-Registration Desk
  await page.setViewport({ width: 1400, height: 900 });

  console.log('Navigating to Pre-Registration Desk...');
  await page.goto('http://localhost:3000/registrations/pre', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '01-pre-reg-individual-desk.png'), fullPage: true });
  console.log('Saved 01-pre-reg-individual-desk.png');

  // 2. Click "Present" on first available student
  const presentButtons = await page.$$('button');
  for (const btn of presentButtons) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text && text.includes('Present') && !text.includes('Verified')) {
      await btn.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '02-pre-reg-marked-present.png'), fullPage: true });
  console.log('Saved 02-pre-reg-marked-present.png');

  // 3. Switch to School / Teacher Batch Check Tab
  for (const btn of await page.$$('button')) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text && text.includes('School / Teacher Batch Check')) {
      await btn.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '03-pre-reg-school-batch-check.png'), fullPage: true });
  console.log('Saved 03-pre-reg-school-batch-check.png');

  // 4. Switch to Judge Calling Sheet Tab
  for (const btn of await page.$$('button')) {
    const text = await page.evaluate(el => el.textContent, btn);
    if (text && text.includes('Judge Calling Sheet')) {
      await btn.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '04-pre-reg-judge-calling-sheet.png'), fullPage: true });
  console.log('Saved 04-pre-reg-judge-calling-sheet.png');

  // 5. Printable QR Poster (/display/qr)
  console.log('Navigating to QR Poster...');
  await page.goto('http://localhost:3000/display/qr', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '05-printable-qr-poster.png'), fullPage: true });
  console.log('Saved 05-printable-qr-poster.png');

  // 6. Mobile View (/m) in Mobile viewport (390x844 iPhone 14 style)
  console.log('Navigating to Mobile Live Board (/m)...');
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto('http://localhost:3000/m', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, '06-mobile-live-schedule-view.png'), fullPage: true });
  console.log('Saved 06-mobile-live-schedule-view.png');

  await browser.close();
  console.log('All screenshots completed successfully!');
}

run().catch(err => {
  console.error('Error running test script:', err);
  process.exit(1);
});
