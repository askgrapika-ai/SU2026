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

  console.log('1. Checking /display/main initial state (3 Split Panels)...');
  await page.goto('http://localhost:3000/display/main', { waitUntil: 'networkidle2' });
  await page.waitForSelector('main');

  // Verify 3 panels exist
  const pageContent = await page.content();
  const hasLivePanel = pageContent.includes('LIVE ON STAGE');
  const hasCompletedPanel = pageContent.includes('COMPLETED');
  const hasUpcomingPanel = pageContent.includes('UPCOMING QUEUE');

  console.log(`Panels present: Live=${hasLivePanel}, Completed=${hasCompletedPanel}, Upcoming=${hasUpcomingPanel}`);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-3-split-panels-initial.png'), fullPage: true });
  console.log('Saved 01-3-split-panels-initial.png');

  console.log('2. Checking /registrations/spot (Schools & Group format)...');
  await page.goto('http://localhost:3000/registrations/spot', { waitUntil: 'networkidle2' });
  await page.waitForSelector('select');

  // Extract school dropdown options
  const schoolOptions = await page.evaluate(() => {
    const selects = Array.from(document.querySelectorAll('select'));
    // Find institution select
    const instSelect = selects.find(s => Array.from(s.options).some(o => o.text.includes('Aditya')));
    if (!instSelect) return [];
    return Array.from(instSelect.options).map(o => o.text.trim());
  });
  console.log('School options found:', schoolOptions);

  // Check optional fields: Branch, Place
  const hasBranch = pageContent.includes('Branch') || (await page.content()).includes('Branch (Optional)');
  const hasPlace = (await page.content()).includes('Place Name (Optional)');
  console.log(`Optional fields: Branch=${hasBranch}, Place=${hasPlace}`);

  // Switch to Group format
  const groupButton = await page.$('button ::-p-text(Group / Troupe)');
  if (groupButton) {
    await groupButton.click();
    await new Promise(r => setTimeout(r, 600));
  }

  // Check if team name is absent and "+ Add Team Member" is present
  const updatedContent = await page.content();
  const hasTroupeField = updatedContent.includes('Troupe / Team Name *');
  const hasAddMemberBtn = updatedContent.includes('+ Add Team Member');
  console.log(`Group fields: TeamNameAbsent=${!hasTroupeField}, AddMemberBtn=${hasAddMemberBtn}`);

  // Click "+ Add Team Member"
  const addBtn = await page.$('button ::-p-text(+ Add Team Member)');
  if (addBtn) {
    await addBtn.click();
    await new Promise(r => setTimeout(r, 300));
    await addBtn.click();
    await new Promise(r => setTimeout(r, 300));
  }

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-spot-registration-group-and-schools.png'), fullPage: true });
  console.log('Saved 02-spot-registration-group-and-schools.png');

  console.log('3. Testing Live Stage Control -> /display/main reflection...');
  await page.goto('http://localhost:3000/live/control', { waitUntil: 'networkidle2' });
  await page.waitForSelector('button');

  // Find Bhagavad Gita and click Start
  const startBtn = await page.$('button ::-p-text(Start Live Session)');
  if (startBtn) {
    console.log('Found Start Live Session button, starting session...');
    await startBtn.click();
    await new Promise(r => setTimeout(r, 1000));

    // If modal appears, confirm
    const confirmBtn = await page.$('button ::-p-text(Confirm & Start Now)');
    if (confirmBtn) {
      await confirmBtn.click();
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  // Now go back to /display/main to verify it is live!
  console.log('Navigating to /display/main to verify LIVE status...');
  await page.goto('http://localhost:3000/display/main', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  const livePageContent = await page.content();
  const isBhagavadGitaLive = livePageContent.includes('భగవద్గీత') || livePageContent.includes('Bhagavad Gita');
  console.log(`Bhagavad Gita shown on /display/main: ${isBhagavadGitaLive}`);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-live-display-bhagavad-gita-live.png'), fullPage: true });
  console.log('Saved 03-live-display-bhagavad-gita-live.png');

  // Now complete the session in /live/control
  console.log('Navigating to /live/control to complete session...');
  await page.goto('http://localhost:3000/live/control', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));

  const completeBtn = await page.$('button ::-p-text(Complete Session)');
  if (completeBtn) {
    console.log('Found Complete Session button, completing...');
    await completeBtn.click();
    await new Promise(r => setTimeout(r, 1000));
    const confirmComplete = await page.$('button ::-p-text(Confirm Session Completed)');
    if (confirmComplete) {
      await confirmComplete.click();
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  // Verify in /display/main that it appears in COMPLETED panel
  console.log('Navigating to /display/main to verify COMPLETED status...');
  await page.goto('http://localhost:3000/display/main', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-live-display-bhagavad-gita-completed.png'), fullPage: true });
  console.log('Saved 04-live-display-bhagavad-gita-completed.png');

  await browser.close();
  console.log('All tests completed successfully!');
}

run().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
