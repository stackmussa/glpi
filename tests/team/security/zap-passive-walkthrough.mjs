import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const TEST_PASS = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';
const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');
fs.mkdirSync(RESULTS_DIR, { recursive: true });

async function loginAs(page, baseUrl, username, password) {
  page.setDefaultTimeout(120000);
  await page.goto(`${baseUrl}/index.php`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('input[name="login_name"]').fill(username);
  await page.locator('input[name="login_password"]').fill(password);
  await page.locator('button[name="submit"]').click();
  await page.waitForURL(/\/(Helpdesk|front\/central\.php|front\/ticket\.php)/, { timeout: 120000 });
}

(async () => {
  const baseUrl = 'http://glpi-sqe-app';
  const browser = await chromium.launch({
    headless: true,
    proxy: { server: 'http://127.0.0.1:8095' },
  });

  try {
    // Workflow 1: Self-Service creates a ticket through ZAP passive proxy
    const ctx1 = await browser.newContext({ ignoreHTTPSErrors: true });
    const p1 = await ctx1.newPage();
    await loginAs(p1, baseUrl, 'sqe_selfservice', TEST_PASS);
    await p1.goto(`${baseUrl}/Form/Render/1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p1.locator('input[name="answers_6"]').fill(`[SQE-TEST] ZAP Passive WF1 ${Date.now()}`);
    const submitBtn = p1.locator('main button:has-text("Submit")');
    await submitBtn.waitFor({ state: 'visible', timeout: 60000 });
    await p1.waitForTimeout(1000);
    await submitBtn.click();
    await p1.waitForTimeout(3000);
    await ctx1.close();

    // Workflow 2: Technician inspects & updates ticket through ZAP passive proxy
    const ctx2 = await browser.newContext({ ignoreHTTPSErrors: true });
    const p2 = await ctx2.newPage();
    await loginAs(p2, baseUrl, 'sqe_technician', TEST_PASS);
    await p2.goto(`${baseUrl}/front/ticket.php`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p2.goto(`${baseUrl}/front/ticket.form.php?id=2`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p2.locator('select[name="status"]').selectOption('2', { force: true });
    await p2.locator('button[name="update"]').first().click();
    await p2.waitForLoadState('domcontentloaded');
    await ctx2.close();

    console.log('ZAP passive walkthrough completed.');
  } finally {
    await browser.close();
  }
})();
