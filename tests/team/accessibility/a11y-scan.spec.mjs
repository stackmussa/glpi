import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const TEST_PASS = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';
const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');

async function loginAs(page, username, password) {
  await page.goto('/index.php', { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="login_name"]').fill(username);
  await page.locator('input[name="login_password"]').fill(password);
  await page.locator('button[name="submit"]').click();
  await page.waitForURL(/\/(Helpdesk|front\/central\.php|front\/ticket\.php)/);
}

test.describe('P08 Accessibility Scan (@axe-core/playwright)', () => {
  test('Scan Workflow 1 (/Form/Render/1) and Workflow 2 (/front/ticket.php)', async ({ page, browser }) => {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });

    // Workflow 1: Self-Service Ticket Creation screen
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await page.goto('/Form/Render/1', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[name="answers_6"]')).toBeVisible();

    const axeWf1 = await new AxeBuilder({ page }).analyze();
    fs.writeFileSync(
      path.join(RESULTS_DIR, 'axe-wf1.json'),
      JSON.stringify({ url: page.url(), violations: axeWf1.violations, passes: axeWf1.passes.length }, null, 2),
      'utf-8',
    );

    // Fresh context for Workflow 2: Technician Ticket List screen
    const ctx2 = await browser.newContext();
    const page2 = await ctx2.newPage();
    await loginAs(page2, 'sqe_technician', TEST_PASS);
    await page2.goto('/front/ticket.php', { waitUntil: 'domcontentloaded' });
    await expect(page2.locator('main')).toBeVisible();

    const axeWf2 = await new AxeBuilder({ page: page2 }).analyze();
    fs.writeFileSync(
      path.join(RESULTS_DIR, 'axe-wf2.json'),
      JSON.stringify({ url: page2.url(), violations: axeWf2.violations, passes: axeWf2.passes.length }, null, 2),
      'utf-8',
    );
    await ctx2.close();

    console.log(`WF1 violations: ${axeWf1.violations.length}, passes: ${axeWf1.passes.length}`);
    console.log(`WF2 violations: ${axeWf2.violations.length}, passes: ${axeWf2.passes.length}`);
  });
});
