import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { marked } from 'marked';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '../../..');
const docsDir = path.join(root, 'docs', 'sqe');
const evidenceDir = path.join(docsDir, 'evidence');
const outHtml = path.join(evidenceDir, 'SQE_Final_Report.html');
const finalDir = path.resolve(root, '..', 'FINAL_SUBMISSION_A');
fs.mkdirSync(finalDir, { recursive: true });
const outPdf = path.join(finalDir, 'Project_24I-3131_24I-3022_24I-3126_A.pdf');

const orderedDocs = [
  'BASELINE.md',
  'SETUP.md',
  'ENVIRONMENT.md',
  'TEAM_OWNERSHIP.md',
  'WORKFLOW_SCOPE.md',
  'REQUIREMENTS.md',
  'BUSINESS_RULES.md',
  'TEST_BASIS.md',
  'TEST_PLAN.md',
  'RISK_REGISTER.md',
  'EXIT_CRITERIA.md',
  'ESTIMATION.md',
  'TRACEABILITY.md',
  'WHITEBOX_CFG_MCDC.md',
  'SONARQUBE_REPORT.md',
  'MUTATION_TESTING_REPORT.md',
  'OPENAPI_GENERATOR.md',
  'API_TEST_REPORT.md',
  'USE_CASES.md',
  'ACCESSIBILITY_REPORT.md',
  'SECURITY_ASSESSMENT.md',
  'PERFORMANCE_AND_RECOVERY.md',
  'CI_QUALITY_GATE.md',
  'DEFECTS_RCA_GQM.md',
  'TEST_COMPLETION_REPORT.md',
  'PROGRESS.md',
  'FINAL_AUDIT.md',
  'evidence/EVIDENCE_INDEX.md',
  'evidence/SCREENSHOT_REGISTER.md',
  'evidence/EXECUTION_LOG.md',
  'evidence/EVIDENCE_GALLERY.md',
  'AI_USE_LOG.md',
];

const sectionsHtml = orderedDocs
  .filter((f) => fs.existsSync(path.join(docsDir, f)))
  .map((f, idx) => {
    const md = fs.readFileSync(path.join(docsDir, f), 'utf8');
    const html = marked.parse(md);
    return `<section class="doc-section" id="sec-${idx + 1}">
      <div class="sec-meta">Section ${idx + 1} · <code>docs/sqe/${f}</code></div>
      ${html}
    </section>`;
  })
  .join('\n<hr class="page-break" />\n');

const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<base href="${pathToFileURL(evidenceDir + path.sep).href}" />
<title>SE3002 SQE Final Project Report — Section A — GLPI 12.0.2</title>
<style>
  @page { size: A4; margin: 16mm 14mm 16mm 14mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #1e293b; line-height: 1.45; font-size: 9.8pt; }
  .cover { border: 2px solid #0f172a; padding: 26px 28px; border-radius: 8px; margin-bottom: 20px; background: #f8fafc; }
  .cover h1 { margin: 0 0 8px 0; font-size: 19pt; color: #0f172a; }
  .cover .sub { font-size: 11.5pt; color: #334155; margin-bottom: 14px; }
  .cover table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  .cover th, .cover td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  .cover th { background: #e2e8f0; }
  .toc { margin: 14px 0 20px 0; padding: 12px 16px; background: #f1f5f9; border-radius: 6px; }
  .toc h2 { margin-top: 0; font-size: 12.5pt; }
  .toc ol { columns: 2; margin: 0; padding-left: 18px; font-size: 8.8pt; }
  .sec-meta { font-size: 8pt; color: #64748b; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
  h1, h2, h3, h4 { color: #0f172a; page-break-after: avoid; }
  h1 { font-size: 14.5pt; border-bottom: 2px solid #cbd5e1; padding-bottom: 4px; }
  h2 { font-size: 12pt; margin-top: 12px; }
  h3 { font-size: 10.5pt; margin-top: 10px; }
  h4 { font-size: 9.8pt; margin-top: 8px; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 8.2pt; page-break-inside: auto; word-break: break-word; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 600; }
  code { font-family: Consolas, "Courier New", monospace; background: #f1f5f9; padding: 1px 3px; border-radius: 3px; font-size: 8.2pt; }
  pre { background: #0f172a; color: #e2e8f0; padding: 9px 11px; border-radius: 6px; overflow-x: auto; font-size: 8pt; page-break-inside: avoid; }
  pre code { background: transparent; color: inherit; padding: 0; }
  img { display: block; max-width: 100%; max-height: 155mm; width: auto; height: auto; margin: 6px 0 3px 0; border: 1px solid #94a3b8; border-radius: 4px; page-break-inside: avoid; }
  em { font-size: 8.4pt; color: #475569; display: block; margin-bottom: 10px; }
  hr.page-break { border: 0; page-break-before: always; margin: 0; }
</style>
</head>
<body>
  <div class="cover">
    <h1>SE3002 — Software Quality Engineering Final Project (Fall 2026)</h1>
    <div class="sub"><strong>Section:</strong> A &nbsp;|&nbsp; <strong>System Under Test:</strong> GLPI 12.0.2 (Assistance / Tickets — Self-Service Creation &amp; Technician Processing)</div>
    <p><strong>Fork Repository:</strong> <a href="https://github.com/stackmussa/glpi"><code>https://github.com/stackmussa/glpi</code></a> &nbsp;|&nbsp; <strong>Upstream:</strong> <a href="https://github.com/glpi-project/glpi"><code>https://github.com/glpi-project/glpi</code></a><br/>
       <strong>Baseline Commit:</strong> <code>5b02409c08589067f90f6f1c82c274ab5077b173</code> (Tag <code>12.0.2</code>, Branch <code>sqe-baseline</code>)<br/>
       <strong>Final Integration Commit:</strong> <code>59f6fcfdce6d9d732d8514fed71f28cbdca16fd3</code> (Branch <code>sqe-final</code>; integrates PRs #2, #3, #11; Issues #4–#10)<br/>
       <strong>CI &amp; SonarCloud:</strong> <a href="https://github.com/stackmussa/glpi/actions/runs/46274537846"><code>SQE Quality Gate Run #13 (3/3 PASS)</code></a> &nbsp;|&nbsp; <a href="https://sonarcloud.io/project/overview?id=stackmussa_glpi"><code>SonarCloud stackmussa_glpi (Quality Gate: OK)</code></a><br/>
       <strong>Verified Evidence:</strong> <code>48</code> clean test-case browser captures embedded in Gallery + <code>20</code> PowerShell CLI execution slots, raw test logs, execution log &amp; screenshot register.<br/>
       <strong>Release Recommendation:</strong> <strong>HOLD (Do Not Release)</strong> — Critical defect <code>DEF-API-03</code> (Issue #6), Major <code>DEF-API-02/04/05</code> &amp; Windows latency <code>DEF-PERF-01</code> open (see Section 25 for <code>EC-01..EC-04</code>).</p>
    <table>
      <thead><tr><th>#</th><th>Member Name</th><th>Roll Number</th><th>Assigned Modules / Use Cases</th></tr></thead>
      <tbody>
        <tr><td>1</td><td>Nisar Ahmad</td><td><code>24I-3131</code></td><td>SonarQube, PHPUnit White-Box / CFG / MC-DC, Mutation Testing, CI Gate, UC-01 &amp; UC-02</td></tr>
        <tr><td>2</td><td>Mussa Raza</td><td><code>24I-3022</code></td><td>OpenAPI 3.x Spec, Constraint EP/BVA Generator, API &amp; Shared-Record Integration, UC-03 &amp; UC-04</td></tr>
        <tr><td>3</td><td>Muhammad Zain</td><td><code>24I-3126</code></td><td>Playwright E2E &amp; Role Access, Accessibility (Lighthouse/axe), OWASP ZAP Passive &amp; Audits, k6 &amp; Recovery, UC-05 &amp; UC-06</td></tr>
      </tbody>
    </table>
  </div>

  <div class="toc">
    <h2>Contents</h2>
    <ol>
      ${orderedDocs
    .filter((f) => fs.existsSync(path.join(docsDir, f)))
    .map((f) => `<li><code>docs/sqe/${f}</code></li>`)
    .join('\n')}
    </ol>
  </div>

  <hr class="page-break" />
  ${sectionsHtml}
</body>
</html>`;

fs.mkdirSync(path.dirname(outHtml), { recursive: true });
fs.writeFileSync(outHtml, fullHtml, 'utf8');

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto(pathToFileURL(outHtml).href, { waitUntil: 'load' });
await page.waitForTimeout(500);

const imgCheck = await page.evaluate(() => {
  const imgs = Array.from(document.querySelectorAll('img'));
  const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
  return { total: imgs.length, broken };
});
console.log('PDF image check:', JSON.stringify(imgCheck));
if (imgCheck.broken.length > 0) {
  throw new Error(`Broken images in PDF HTML: ${imgCheck.broken.join(', ')}`);
}

await page.pdf({
  path: outPdf,
  format: 'A4',
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<div style="font-size:8px;width:100%;text-align:right;padding-right:16px;color:#64748b;">SE3002 SQE Fall 2026 — Section A — GLPI 12.0.2 (24I-3131, 24I-3022, 24I-3126)</div>',
  footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#64748b;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
  margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
});
await browser.close();
console.log('HTML written:', outHtml);
console.log('PDF written:', outPdf, 'size:', fs.statSync(outPdf).size);
