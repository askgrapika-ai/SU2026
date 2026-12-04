const puppeteer = require('puppeteer-core');
const path = require('path');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_PATH = 'C:\\Users\\admin1\\.gemini\\antigravity\\brain\\cbf9fd65-4515-4c11-9f54-08347e577216\\screenshots\\phase_attendance_qr\\07-live-scannable-qr-poster.png';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 1100 });
  await page.goto('http://localhost:3000/display/qr', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: ARTIFACT_PATH, fullPage: true });
  await browser.close();
  console.log('Saved 07-live-scannable-qr-poster.png');
})();
