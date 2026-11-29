import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import lighthouse from '../../../.sqe-tools/lh/node_modules/lighthouse/core/index.js';

const TEST_PASS = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';
const RESULTS_DIR = path.resolve(process.cwd(), 'tests/team/results');
const USER_DATA_DIR = path.resolve(process.cwd(), '.sqe-tools/lh-profile');

fs.mkdirSync(RESULTS_DIR, { recursive: true });
fs.mkdirSync(USER_DATA_DIR, { recursive: true });

async function runLh(url, outFile) {
  const runnerResult = await lighthouse(url, {
    port: 9222,
    output: 'json',
    onlyCategories: ['accessibility', 'best-practices', 'seo'],
    disableStorageReset: true,
    formFactor: 'desktop',
    screenEmulation: { disabled: true },
  });
  const lhr = runnerResult.lhr;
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

async function loginAs(page, username, password) {
  await page.goto('http://127.0.0.1:8080/index.php', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('input[name="login_name"]').fill(username);
  await page.locator('input[name="login_password"]').fill(password);
  await page.locator('button[name="submit"]').click();
  await page.waitForURL(/\/(Helpdesk|front\/central\.php|front\/ticket\.php)/, { timeout: 120000 });
}

(async () => {
  const { server, port } = await startStaticServer();
  const context = await chromium.launchPersistentContext(USER_DATA_DIR, {
    headless: true,
    args: ['--remote-debugging-port=9222'],
  });
  try {
    // 1. Team HTML Before & After
    await runLh(`http://127.0.0.1:${port}/before.html`, 'lighthouse-team-before.json');
    await runLh(`http://127.0.0.1:${port}/after.html`, 'lighthouse-team-after.json');

    // 2. WF1: Self-Service /Form/Render/1
    const p1 = await context.newPage();
    await loginAs(p1, 'sqe_selfservice', TEST_PASS);
    await p1.goto('http://127.0.0.1:8080/Form/Render/1', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p1.locator('input[name="answers_6"]').waitFor({ state: 'visible', timeout: 90000 });
    await p1.close();
    await runLh('http://127.0.0.1:8080/Form/Render/1', 'lighthouse-wf1.json');

    // 3. WF2: Technician /front/ticket.php
    await context.clearCookies();
    const p2 = await context.newPage();
    await loginAs(p2, 'sqe_technician', TEST_PASS);
    await p2.goto('http://127.0.0.1:8080/front/ticket.php', { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p2.locator('main').waitFor({ state: 'visible', timeout: 90000 });
    await p2.close();
    await runLh('http://127.0.0.1:8080/front/ticket.php', 'lighthouse-wf2.json');
  } finally {
    await context.close();
    server.close();
  }
})();
