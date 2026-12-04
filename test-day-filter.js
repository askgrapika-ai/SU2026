const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

(async () => {
  const screenshotsDir = 'C:/Users/admin1/.gemini/antigravity/brain/cbf9fd65-4515-4c11-9f54-08347e577216/screenshots/spot_multi_reg';
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1400,1000']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });

  console.log('Navigating to login...');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle2' });

  // Login as Registration Desk
  const regDeskBtn = await page.waitForSelector('button[type="button"] ::-p-text(Registration Desk)');
  await regDeskBtn.click();
  await new Promise(r => setTimeout(r, 600));

  const pwdInput = await page.waitForSelector('input[type="password"]');
  await pwdInput.type('SU2026');

  const submitLogin = await page.waitForSelector('button[type="submit"] ::-p-text(Authenticate & Access Role)');
  await submitLogin.click();
  await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});

  console.log('Navigating to Spot Registration...');
  await page.goto('http://localhost:3000/registrations/spot', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));

  // Enter participant details
  console.log('Entering student details...');
  const nameInput = await page.waitForSelector('input[placeholder="e.g. S. Sai Krishna"]');
  await nameInput.type('Aditya Sharma');

  // Select Class: 5th Class (Juniors - 1)
  const classSelect = await page.waitForSelector('select:has(option[value*="5th"])');
  const classValue = await page.evaluate(() => {
    const select = Array.from(document.querySelectorAll('select')).find(s => s.textContent.includes('5th Class'));
    if (select) {
      const opt = Array.from(select.options).find(o => o.text.includes('5th Class'));
      if (opt) {
        select.value = opt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return opt.value;
      }
    }
    return null;
  });
  console.log('Selected class option:', classValue);
  await new Promise(r => setTimeout(r, 1000));

  // Fill contact number
  const contactInput = await page.waitForSelector('input[placeholder="10-digit mobile number"]');
  await contactInput.type('9876543210');

  // 1. Take Screenshot: Day 1 selected by default
  console.log('Capturing Day 1 view...');
  await page.screenshot({
    path: path.join(screenshotsDir, '04-spot-day-filter-day1.png'),
    fullPage: false
  });

  // 2. Click Day 2 filter
  console.log('Switching to Day 2...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const day2Btn = buttons.find(b => b.textContent.includes('Day 2'));
    if (day2Btn) day2Btn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  console.log('Capturing Day 2 view...');
  await page.screenshot({
    path: path.join(screenshotsDir, '05-spot-day-filter-day2.png'),
    fullPage: false
  });

  // 3. Click All Days filter
  console.log('Switching to All Days...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const allDaysBtn = buttons.find(b => b.textContent.includes('All Days'));
    if (allDaysBtn) allDaysBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  console.log('Capturing All Days view...');
  await page.screenshot({
    path: path.join(screenshotsDir, '06-spot-day-filter-all-days.png'),
    fullPage: false
  });

  console.log('Testing registration submission with multi-competitions...');
  // Submit the registration
  const submitBtn = await page.waitForSelector('button[type="submit"]');
  await submitBtn.click();

  // Wait for success modal
  await page.waitForSelector('#printable-token-slips', { timeout: 10000 });
  await new Promise(r => setTimeout(r, 1000));

  console.log('Capturing success confirmation modal...');
  await page.screenshot({
    path: path.join(screenshotsDir, '07-spot-day-filter-registered.png'),
    fullPage: false
  });

  await browser.close();
  console.log('Completed all day filter tests!');
})();
