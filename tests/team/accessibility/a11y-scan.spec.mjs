import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { loginAs, seedTicketId } from '../e2e/helpers.mjs';
import { SCREENS } from './screens.mjs';

const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');

for (const screen of SCREENS) {
  test(`axe full scan: ${screen.key}`, async ({ page }) => {
    const ticket = await seedTicketId();
    await loginAs(page, screen.role);
    const response = await page.goto(screen.path(ticket), { waitUntil: 'load' });
    expect(response.status()).toBe(200);
    await expect(page.locator(screen.ready).first()).toBeAttached();
    // Let the rich-text editor and dropdown widgets finish building before scanning.
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page }).analyze();
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(RESULTS_DIR, `axe-${screen.key}.json`),
      JSON.stringify({ url: page.url(), useCases: screen.useCases, violations: results.violations, passes: results.passes.length }, null, 2),
    );
    console.log(`${screen.key}: ${results.violations.length} violations -> ${results.violations.map((v) => v.id).join(', ')}`);
  });
}
