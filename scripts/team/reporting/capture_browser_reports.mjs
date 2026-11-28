import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { ReportGenerator } from '../../../.sqe-tools/lh/node_modules/lighthouse/report/generator/report-generator.js';

const root = path.resolve(import.meta.dirname, '../../..');
const resultsDir = path.join(root, 'tests', 'team', 'results');
const rawOutDir = path.join(resultsDir, 'raw_browser');
fs.mkdirSync(rawOutDir, { recursive: true });

async function renderHtmlAndShot(page, htmlPath, outName, scrollY = 0) {
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  if (scrollY > 0) {
    await page.evaluate((y) => window.scrollTo(0, y), scrollY);
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: path.join(rawOutDir, outName), fullPage: false });
}

(async () => {
  // Generate real Lighthouse HTML files from saved LHR JSONs
  const lhPairs = [
    ['lighthouse-wf1.json', 'lighthouse-wf1.html', 'TC-A11Y-001_01_lighthouse-wf1.png'],
    ['lighthouse-wf2.json', 'lighthouse-wf2.html', 'TC-A11Y-002_01_lighthouse-wf2.png'],
    ['lighthouse-team-before.json', 'lighthouse-team-before.html', 'TC-A11Y-003_01_team-before-lh72.png'],
    ['lighthouse-team-after.json', 'lighthouse-team-after.html', 'TC-A11Y-003_02_team-after-lh100.png'],
  ];
  for (const [jsonFile, htmlFile] of lhPairs) {
    const lhr = JSON.parse(fs.readFileSync(path.join(resultsDir, jsonFile), 'utf8'));
    const htmlStr = ReportGenerator.generateReport(lhr, 'html');
    fs.writeFileSync(path.join(resultsDir, htmlFile), htmlStr, 'utf8');
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  try {
    // 1. ZAP Passive Report screenshots (TC-SEC-001)
    const zapHtml = path.join(resultsDir, 'zap-passive-report.html');
    await renderHtmlAndShot(page, zapHtml, 'TC-SEC-001_01_zap-summary.png', 0);
    await renderHtmlAndShot(page, zapHtml, 'TC-SEC-001_02_zap-high-medium-alerts.png', 650);

    // 2. Lighthouse HTML Report screenshots (TC-A11Y-001..003)
    for (const [, htmlFile, outPng] of lhPairs) {
      await renderHtmlAndShot(page, path.join(resultsDir, htmlFile), outPng, 0);
    }

    // 3. Before/After Team HTML Form screenshots (TC-A11Y-003)
    await renderHtmlAndShot(
      page,
      path.join(root, 'tests', 'team', 'accessibility', 'team-ticket-form.before.html'),
      'TC-A11Y-003_03_team-form-before.png',
      0
    );
    await renderHtmlAndShot(
      page,
      path.join(root, 'tests', 'team', 'accessibility', 'team-ticket-form.after.html'),
      'TC-A11Y-003_04_team-form-after.png',
      0
    );
  } finally {
    await browser.close();
  }
  console.log('Browser report captures completed in:', rawOutDir);
})();
