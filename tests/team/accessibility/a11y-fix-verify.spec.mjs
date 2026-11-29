import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');

test('Verify before-vs-after accessibility fix on team-owned HTML form', async ({ page }) => {
  const counts = {};
  for (const stage of ['before', 'after']) {
    await page.goto(pathToFileURL(path.resolve(process.cwd(), `tests/team/accessibility/team-ticket-form.${stage}.html`)).href);
    const { violations } = await new AxeBuilder({ page }).analyze();
    counts[stage] = violations.length;
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    fs.writeFileSync(path.join(RESULTS_DIR, `axe-team-${stage}.json`), JSON.stringify({ violations }, null, 2));
    console.log(`Team form ${stage}: ${violations.length} violations -> ${violations.map((v) => v.id).join(', ')}`);
  }
  expect(counts.before).toBeGreaterThan(0);
  expect(counts.after).toBe(0);
});
