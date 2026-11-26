import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

test('Verify before-vs-after accessibility fix on team-owned HTML form', async ({ page }) => {
  const beforeUrl = pathToFileURL(path.resolve(process.cwd(), 'tests/team/accessibility/team-ticket-form.before.html')).href;
  const afterUrl = pathToFileURL(path.resolve(process.cwd(), 'tests/team/accessibility/team-ticket-form.after.html')).href;

  await page.goto(beforeUrl);
  const beforeRes = await new AxeBuilder({ page }).analyze();

  await page.goto(afterUrl);
  const afterRes = await new AxeBuilder({ page }).analyze();

  console.log(`Team Form BEFORE violations: ${beforeRes.violations.length}`);
  console.log(`Team Form AFTER  violations: ${afterRes.violations.length}`);
  expect(beforeRes.violations.length).toBeGreaterThan(0);
  expect(afterRes.violations.length).toBe(0);
});
