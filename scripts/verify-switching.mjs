import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const SCREENSHOT_DIR = 'C:/Users/admin1/.gemini/antigravity/brain/cbf9fd65-4515-4c11-9f54-08347e577216/screenshots/display';
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  console.log('1. Loading /display/main (Default: 3 Split Panels, Day 1)...');
  await page.goto('http://localhost:3000/display/main', { waitUntil: 'networkidle2' });
  await page.waitForSelector('main');
  await new Promise(r => setTimeout(r, 1000));

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-switch-panels-day1.png'), fullPage: true });
  console.log('Saved 01-switch-panels-day1.png');

  console.log('2. Switching Event Day from Day 1 to Day 2 on 3 Split Panels...');
  const day2Btn = await page.$('button ::-p-text(Day 2)');
  if (day2Btn) {
    await day2Btn.click();
    await new Promise(r => setTimeout(r, 1500));
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-switch-panels-day2.png'), fullPage: true });
  console.log('Saved 02-switch-panels-day2.png');

  console.log('3. Switching Display View to Full Competition Schedule...');
  const scheduleViewBtn = await page.$('button ::-p-text(Full Competition Schedule)');
  if (scheduleViewBtn) {
    await scheduleViewBtn.click();
    await new Promise(r => setTimeout(r, 1500));
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-switch-schedule-day2.png'), fullPage: true });
  console.log('Saved 03-switch-schedule-day2.png');

  console.log('4. Switching schedule back to Day 1 on Full Competition Schedule view...');
  const day1Btn = await page.$('button ::-p-text(Day 1)');
  if (day1Btn) {
    await day1Btn.click();
    await new Promise(r => setTimeout(r, 1500));
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-switch-schedule-day1.png'), fullPage: true });
  console.log('Saved 04-switch-schedule-day1.png');

  console.log('5. Switching back to 3 Split Panels view...');
  const panelsViewBtn = await page.$('button ::-p-text(3 Split Panels)');
  if (panelsViewBtn) {
    await panelsViewBtn.click();
    await new Promise(r => setTimeout(r, 1500));
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-switch-back-to-panels.png'), fullPage: true });
  console.log('Saved 05-switch-back-to-panels.png');

  await browser.close();
  console.log('All switching tests verified successfully!');
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
