import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import lighthouse from '../../../.sqe-tools/lh/node_modules/lighthouse/core/index.js';
import { loginAs, seedTicketId } from '../e2e/helpers.mjs';
import { SCREENS } from './screens.mjs';

const BASE_URL = process.env.GLPI_BASE_URL || 'http://127.0.0.1:8080';
const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');
const USER_DATA_DIR = path.resolve(process.cwd(), '.sqe-tools/lh-profile');

fs.mkdirSync(RESULTS_DIR, { recursive: true });
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

async function runLh(url, outFile) {
  const runnerResult = await lighthouse(url, {
    port: 9222,
    output: 'html',
    onlyCategories: ['accessibility', 'best-practices', 'seo'],
    disableStorageReset: true,
    formFactor: 'desktop',
    screenEmulation: { disabled: true },
  });
  const lhr = runnerResult.lhr;
  // An expired session would silently audit the login page instead of the screen.
  const landed = new URL(lhr.finalDisplayedUrl);
  if (landed.pathname + landed.search !== new URL(url).pathname + new URL(url).search) {
    throw new Error(`Lighthouse audited ${lhr.finalDisplayedUrl}, expected ${url}`);
  }
  fs.writeFileSync(path.join(RESULTS_DIR, outFile.replace('.json', '.html')), runnerResult.report, 'utf-8');
  fs.writeFileSync(path.join(RESULTS_DIR, outFile), JSON.stringify(lhr, null, 2), 'utf-8');
  const scores = {};
  for (const [k, v] of Object.entries(lhr.categories)) {
    scores[k] = Math.round((v.score || 0) * 100);
  }
  const failedAudits = Object.values(lhr.audits)
    .filter((a) => a.score !== null && a.score < 1)
    .map((a) => ({ id: a.id, title: a.title, score: a.score }));
  console.log(`${outFile} (${url}) -> scores:`, JSON.stringify(scores), 'failedAudits:', failedAudits.length);
  return { scores, failedAudits };
}

function startStaticServer() {
  const a11yDir = path.resolve(process.cwd(), 'tests/team/accessibility');
  const server = http.createServer((req, res) => {
    const fileName = req.url === '/after.html' ? 'team-ticket-form.after.html' : 'team-ticket-form.before.html';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(path.join(a11yDir, fileName), 'utf-8'));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

(async () => {
  const { server, port } = await startStaticServer();
  const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: true,
    baseURL: BASE_URL,
    args: ['--remote-debugging-port=9222'],
  });
  try {
    // 1. Team HTML Before & After
    await runLh(`http://127.0.0.1:${port}/before.html`, 'lighthouse-team-before.json');
    await runLh(`http://127.0.0.1:${port}/after.html`, 'lighthouse-team-after.json');

    // 2. Every key screen, audited while logged in as the role that uses it
    const ticket = await seedTicketId();
    for (const screen of SCREENS) {
      await context.clearCookies();
      const page = await context.newPage();
      await loginAs(page, screen.role);
      await page.goto(screen.path(ticket), { waitUntil: 'load', timeout: 120000 });
      await page.locator(screen.ready).first().waitFor({ state: 'attached', timeout: 90000 });
      await page.close();
      await runLh(`${BASE_URL}${screen.path(ticket)}`, `lighthouse-${screen.key}.json`);
    }
  } finally {
    await context.close();
    server.close();
  }
})();
