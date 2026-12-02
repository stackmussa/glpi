import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect } from '@playwright/test';
import {
  SELF,
  TECH,
  SUPERVISOR,
  uniqueTitle,
  readTicket,
  assignedUserIds,
  userId,
  ticketsNamed,
  createTicketViaApi,
  visit,
  loginAs,
  titleField,
  submitButton,
  editorBody,
  openCreateForm,
  createdTicketId,
  openTicket,
  saveTicket,
  expectFormValues,
  expectSessionRequired,
  expectForbidden,
  expectNotFound,
} from '../../../tests/team/e2e/helpers.mjs';

const dryRun = process.env.SQE_DRY_RUN === '1';
const skipExisting = process.env.SQE_SKIP_EXISTING === '1';
const snapBase = process.env.SQE_SNAP_URL || 'http://127.0.0.1:18999';
const root = path.resolve(import.meta.dirname, '../../..');
const defaultOut = dryRun
  ? path.join(root, 'docs', 'sqe', 'evidence', '_dryrun_screenshots')
  : path.join(root, 'docs', 'sqe', 'evidence', 'screenshots');
const outDir = path.resolve(process.env.SQE_OUT_DIR || defaultOut);
const rerunDir = path.join(root, 'docs', 'sqe', 'evidence', 'rerun-2026-11-29');
const baseURL = process.env.GLPI_BASE_URL || 'http://127.0.0.1:8080';
const MISSING_ID = 999999;

fs.mkdirSync(outDir, { recursive: true });

let positionedOnce = false;

async function waitForStablePaint(page, ms = 200) {
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  ).catch(() => {});
  await page.waitForTimeout(ms);
}

async function ensureWindowPositioned() {
  if (dryRun || positionedOnce) return;
  const res = await fetch(`${snapBase}/position`);
  if (!res.ok) {
    throw new Error(`Positioning controller returned HTTP ${res.status}`);
  }
  positionedOnce = true;
}

async function capture(page, relPath, label) {
  await waitForStablePaint(page, 200);
  if (dryRun) {
    const dest = path.join(outDir, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await page.screenshot({ path: dest, fullPage: false });
    console.log(`[DRY-RUN] ${relPath} :: ${label}`);
    return;
  }
  await ensureWindowPositioned();
  const url = `${snapBase}/snap?rel=${encodeURIComponent(relPath)}&label=${encodeURIComponent(label)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Desktop snap failed (${res.status}) for ${relPath}: ${txt}`);
  }
  console.log(`[DESKTOP] ${relPath} :: ${label}`);
}

async function waitTinyMceReady(page) {
  await page.waitForFunction(
    () => Boolean(window.tinymce && window.tinymce.activeEditor && window.tinymce.activeEditor.initialized),
    null,
    { timeout: 25_000 }
  ).catch(() => {});
  await page.waitForTimeout(250);
}

async function createTicketViaUiForm(page, { title, urgency } = {}) {
  await openCreateForm(page);
  await waitTinyMceReady(page);
  await titleField(page).click();
  await titleField(page).fill(title);
  if (urgency) {
    await page.locator('select[name="answers_1"]').selectOption(String(urgency), { force: true });
  }
  const desc = `Description for ${title}`;
  await editorBody(page).click();
  await page.keyboard.type(desc);
  await expect(editorBody(page)).toContainText(desc);
  await titleField(page).click();
  await page.waitForTimeout(250);
  await submitButton(page).click();
  const id = await createdTicketId(page);
  await expect(page.locator('body')).toContainText(title);
  return id;
}

async function safeLogout(page, ctx) {
  // Let background AJAX/tabs finish on files/_sessions before calling logout.php (VirtioFS ftruncate race guard)
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(500);
  const res = await visit(page, '/front/logout.php').catch(() => null);
  if (!res || res.status() >= 500) {
    await page.waitForTimeout(600);
    await visit(page, '/front/logout.php').catch(() => null);
  }
  const hasLogin = await page.locator('input[name="login_name"]').isVisible().catch(() => false);
  if (!hasLogin) {
    await ctx.clearCookies();
    await visit(page, '/index.php');
  }
  await expect(page.locator('input[name="login_name"]')).toBeVisible();
}

async function shotLocalHtml(page, absHtml, relPath, label, scrollY = 0) {
  const dest = path.join(outDir, relPath);
  if (skipExisting && fs.existsSync(dest) && fs.statSync(dest).size >= 10240) {
    console.log(`[SKIP] ${relPath}`);
    return;
  }
  if (!fs.existsSync(absHtml)) {
    throw new Error(`Missing local HTML report: ${absHtml}`);
  }
  await page.goto(pathToFileURL(absHtml).href, { waitUntil: 'load' });
  if (scrollY > 0) {
    await page.evaluate((y) => window.scrollTo(0, y), scrollY);
  }
  await waitForStablePaint(page, 300);
  await capture(page, relPath, label);
}

async function shotRemote(page, url, relPath, label, waitSelector = 'main') {
  const dest = path.join(outDir, relPath);
  if (skipExisting && fs.existsSync(dest) && fs.statSync(dest).size >= 10240) {
    console.log(`[SKIP] ${relPath}`);
    return;
  }
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    if (waitSelector) {
      await page.waitForSelector(waitSelector, { timeout: 20_000 }).catch(() => {});
    }
    await page.waitForTimeout(2500);
    await capture(page, relPath, label);
  } catch (err) {
    console.warn(`WARN remote capture issue (${relPath}): ${err.message}`);
    await capture(page, relPath, label);
  }
}

async function findAssigneeSection(page) {
  const s2 = page.locator('select[data-actor-type="assign"] + span.select2').first();
  if ((await s2.count()) > 0) {
    await s2.scrollIntoViewIfNeeded().catch(() => {});
    return s2;
  }
  const sel = page.locator('select[data-actor-type="assign"]').first();
  if ((await sel.count()) > 0) {
    await sel.scrollIntoViewIfNeeded().catch(() => {});
    return sel;
  }
  return null;
}

test('Capture all 48 live browser desktop test-case screenshots', async ({ browser }) => {
  // Pre-seed API precondition tickets once before browser flow
  const selfOwn = await createTicketViaApi(SELF, 'ACC Desktop Own');
  const techOther = await createTicketViaApi(TECH, 'ACC Desktop Foreign');
  const uc03Ticket = await createTicketViaApi(SELF, 'UC03 Desktop List');
  const uc04Ticket = await createTicketViaApi(SELF, 'UC04 Desktop Urgency4');
  const techWork = await createTicketViaApi(SELF, 'ACC Desktop TechWork');
  const supWork = await createTicketViaApi(SELF, 'ACC Desktop SupAssign');
  const techUid = userId('technician');

  // Single warm-cache BrowserContext across the entire session (clearCookies resets auth while retaining CSS/JS/woff2 HTTP cache)
  const ctx = await browser.newContext({
    baseURL,
    viewport: dryRun ? { width: 1280, height: 800 } : null,
  });
  ctx.setDefaultTimeout(90_000);
  ctx.setDefaultNavigationTimeout(150_000);
  const page = await ctx.newPage();

  try {
    // ------------------------------------------------------------------
    // SESSION 1: Anonymous (UC-01 Exc-2, ACC-10, ACC-11)
    // ------------------------------------------------------------------
    await visit(page, '/front/helpdesk.public.php?create_ticket=1');
    await expectSessionRequired(page);
    await expect(titleField(page)).toHaveCount(0);
    await capture(page, 'playwright/UC-01/UC-01_01_unauthenticated-blocked.png', 'UC-01 Exc-2: Unauthenticated blocked');

    await visit(page, '/front/ticket.php');
    await expectSessionRequired(page);
    await capture(page, 'access/ACC-10.png', 'ACC-10: Anonymous /front/ticket.php blocked');

    await visit(page, `/front/ticket.form.php?id=${selfOwn.id}`);
    await expectSessionRequired(page);
    await capture(page, 'access/ACC-11.png', 'ACC-11: Anonymous ticket detail blocked');

    // ------------------------------------------------------------------
    // SESSION 2: Self-Service (UC-01, UC-02, ACC-01..05, UC-05 Handover Start)
    // ------------------------------------------------------------------
    await loginAs(page, SELF);

    // UC-01 Exc-1 (rejected -> corrected)
    await openCreateForm(page);
    await waitTinyMceReady(page);
    const excTitle = uniqueTitle('UC01 Rejected Desktop');
    await titleField(page).fill(excTitle);
    await submitButton(page).click();
    await expect(page.getByText('This field is mandatory').first()).toBeVisible();
    await expect(page).toHaveURL(/\/Form\/Render\/1/);
    expect(await ticketsNamed(excTitle)).toHaveLength(0);
    await capture(page, 'playwright/UC-01/UC-01_02_empty-submit-validation.png', 'UC-01 Exc-1: Empty description blocked');

    await editorBody(page).click();
    await page.keyboard.type('Corrected description after mandatory prompt');
    await expect(editorBody(page)).toContainText('Corrected description after mandatory prompt');
    await titleField(page).click();
    await page.waitForTimeout(250);
    await submitButton(page).click();
    const correctedId = await createdTicketId(page);
    expect((await ticketsNamed(excTitle)).map((t) => t.id)).toEqual([correctedId]);

    // UC-01 Main
    const mainTitle = uniqueTitle('UC01 Main Desktop');
    const mainId = await createTicketViaUiForm(page, { title: mainTitle });
    expect(await readTicket(mainId)).toMatchObject({ name: mainTitle, status: 1 });
    await capture(page, 'playwright/UC-01/UC-01_03_ticket-created-confirmation.png', `UC-01 Main: Ticket #${mainId} created`);

    // UC-01 Alt-1: keyboard-only Tab + Enter
    await openCreateForm(page);
    await waitTinyMceReady(page);
    const kbTitle = uniqueTitle('UC01 Keyboard Desktop');
    const editorFrame = page.locator('iframe.tox-edit-area__iframe').first();
    await titleField(page).focus();
    await page.keyboard.type(kbTitle);
    await page.keyboard.press('Tab');
    await expect(editorFrame).toBeFocused();
    await page.keyboard.type('Typed with the keyboard only');
    await expect(editorBody(page)).toContainText('Typed with the keyboard only');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Help' }).and(page.locator(':focus'))).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator('input[type="file"]:focus')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(submitButton(page)).toBeFocused();
    await page.keyboard.press('Enter');
    const kbId = await createdTicketId(page);
    await expect(page.locator('body')).toContainText(kbTitle);
    expect((await readTicket(kbId)).content).toContain('Typed with the keyboard only');
    await capture(page, 'playwright/UC-01/UC-01_04_keyboard-submitted.png', `UC-01 Alt-1: Keyboard ticket #${kbId}`);

    // UC-02 Main, Alt-2, Exc-1
    const u5Title = uniqueTitle('UC02 Urgency5 Desktop');
    const u5Id = await createTicketViaUiForm(page, { title: u5Title, urgency: 5 });
    expect(await readTicket(u5Id)).toMatchObject({ urgency: 5, priority: 4, status: 1 });
    await capture(page, 'playwright/UC-02/UC-02_01_urgency5-created.png', `UC-02 Main: Urgency 5 ticket #${u5Id}`);

    const helpRes = await visit(page, '/Helpdesk');
    expect(helpRes.status()).toBe(200);
    await expect(page.getByText('How can we help you?')).toBeVisible();
    await capture(page, 'playwright/UC-02/UC-02_02_helpdesk-portal-allowed.png', 'UC-02 Alt-2: Self-Service /Helpdesk portal');

    await expectForbidden(page, '/front/config.form.php');
    await expect(page.getByText("You don't have permission to perform this action.")).toBeVisible();
    await capture(page, 'playwright/UC-02/UC-02_03_selfservice-config-denied.png', 'UC-02 Exc-1: Self-Service /front/config.form.php 403');

    // ACC-01 .. ACC-05
    const r1 = await visit(page, '/Form/Render/1');
    expect(r1.status()).toBe(200);
    await expect(titleField(page)).toBeVisible();
    await capture(page, 'access/ACC-01.png', 'ACC-01: Self-Service /Form/Render/1 (200)');

    const r2 = await visit(page, `/front/ticket.form.php?id=${selfOwn.id}`);
    expect(r2.status()).toBe(200);
    await expect(page.locator('body')).toContainText(selfOwn.name);
    await capture(page, 'access/ACC-02.png', `ACC-02: Self-Service own ticket #${selfOwn.id} (200)`);

    await expect(page.locator('select[name="status"]')).toHaveCount(0);
    await expect(page.locator('button[name="update"]')).toHaveCount(0);
    await page.locator('main').first().evaluate((el) => el.scrollTo?.(0, 120)).catch(() => {});
    await capture(page, 'access/ACC-05.png', 'ACC-05: Self-Service no workflow controls');

    await expectForbidden(page, `/front/ticket.form.php?id=${techOther.id}`);
    await capture(page, 'access/ACC-03.png', `ACC-03: Self-Service other ticket #${techOther.id} (403)`);

    await expectForbidden(page, '/front/config.form.php');
    await capture(page, 'access/ACC-04.png', 'ACC-04: Self-Service global config (403)');

    // UC-05 Main & Exc-1 (WF1 create + cleared session)
    const handoverTitle = uniqueTitle('UC05 Handover Desktop');
    const handoverId = await createTicketViaUiForm(page, { title: handoverTitle });
    await capture(page, 'playwright/UC-05/UC-05_01_selfservice-handover-created.png', `UC-05 Main: WF1 created #${handoverId}`);

    await ctx.clearCookies();
    await visit(page, '/front/ticket.php');
    await expectSessionRequired(page);
    await capture(page, 'playwright/UC-05/UC-05_02_cleared-session-denied.png', 'UC-05 Exc-1: Cleared session cookies blocked');

    // ------------------------------------------------------------------
    // SESSION 3: Technician (UC-03, UC-04, UC-05 Complete, UC-06, ACC-06..09)
    // ------------------------------------------------------------------
    await loginAs(page, TECH);

    const listRes = await visit(page, '/front/ticket.php');
    expect(listRes.status()).toBe(200);
    await expect(page.getByRole('link', { name: uc03Ticket.name })).toBeVisible();
    await capture(page, 'playwright/UC-03/UC-03_01_technician-ticket-list.png', 'UC-03 Alt-2: Technician ticket list');

    await capture(page, 'access/ACC-06.png', 'ACC-06: Technician /front/ticket.php (200)');

    await openTicket(page, uc03Ticket.id);
    await saveTicket(page, { status: 2 });
    await expectFormValues(page, { status: 2 });
    expect((await readTicket(uc03Ticket.id)).status).toBe(2);
    await capture(page, 'playwright/UC-03/UC-03_02_technician-status2-persisted.png', `UC-03 Main: Ticket #${uc03Ticket.id} status=2`);

    await openTicket(page, uc04Ticket.id);
    await saveTicket(page, { urgency: 4, status: 4 });
    await expectFormValues(page, { urgency: 4, status: 4 });
    expect(await readTicket(uc04Ticket.id)).toMatchObject({ urgency: 4, status: 4 });
    await capture(page, 'playwright/UC-04/UC-04_01_urgency4-pending4-persisted.png', `UC-04: Ticket #${uc04Ticket.id} urgency=4 status=4`);

    await visit(page, '/front/ticket.php');
    await page.getByRole('link', { name: handoverTitle }).click();
    await expect(page).toHaveURL(new RegExp(`ticket\\.form\\.php\\?id=${handoverId}`));
    await saveTicket(page, { status: 2 });
    await expectFormValues(page, { status: 2 });
    expect(await readTicket(handoverId)).toMatchObject({ name: handoverTitle, status: 2 });
    await capture(page, 'playwright/UC-05/UC-05_03_technician-handover-persisted.png', `UC-05 Alt-1: WF2 updated #${handoverId}`);

    await openTicket(page, techWork.id);
    await saveTicket(page, { status: 2 });
    expect((await readTicket(techWork.id)).status).toBe(2);
    await capture(page, 'access/ACC-07.png', `ACC-07: Technician status -> 2 (#${techWork.id})`);

    const techAssignee = page.locator('select[data-actor-type="assign"]');
    await expect(techAssignee).toBeAttached();
    await expect(techAssignee).toBeDisabled();
    await findAssigneeSection(page);
    await capture(page, 'access/ACC-08.png', 'ACC-08: Technician assignee disabled (no ASSIGN right)');

    await expectNotFound(page, `/front/ticket.form.php?id=${MISSING_ID}`);
    await capture(page, 'playwright/UC-06/UC-06_01_missing-ticket-999999-error.png', 'UC-06 Exc-2: Missing ticket 999999 HTTP 404');

    await expectForbidden(page, '/front/config.form.php');
    await capture(page, 'playwright/UC-06/UC-06_02_technician-config-denied.png', 'UC-05 Exc-2: Technician config 403');
    await capture(page, 'access/ACC-09.png', 'ACC-09: Technician global config (403)');

    await safeLogout(page, ctx);
    await visit(page, '/front/ticket.php');
    await expectSessionRequired(page);
    await capture(page, 'playwright/UC-06/UC-06_03_post-logout-login-prompt.png', 'UC-06 Main: Post-logout prompt');

    // ------------------------------------------------------------------
    // SESSION 4: Supervisor (ACC-12 .. ACC-15)
    // ------------------------------------------------------------------
    await ctx.clearCookies();
    await loginAs(page, SUPERVISOR);

    const r12 = await visit(page, '/front/ticket.php');
    expect(r12.status()).toBe(200);
    await capture(page, 'access/ACC-12.png', 'ACC-12: Supervisor /front/ticket.php (200)');

    await openTicket(page, supWork.id);
    const supAssignee = page.locator('select[data-actor-type="assign"]');
    await expect(supAssignee).toBeAttached();
    await expect(supAssignee).toBeEnabled();
    await findAssigneeSection(page);
    await capture(page, 'access/ACC-13.png', 'ACC-13: Supervisor assignee enabled (ASSIGN right)');

    expect(await assignedUserIds(supWork.id)).not.toContain(techUid);
    await supAssignee.locator('xpath=following-sibling::span[contains(@class, "select2")]').click();
    await page.keyboard.type(TECH);
    const techOpt = page.locator('.select2-results__option[role="option"]').filter({ hasText: /technician/i }).first();
    await expect(techOpt).toBeVisible();
    await techOpt.click();
    await saveTicket(page, {});
    expect(await assignedUserIds(supWork.id)).toContain(techUid);
    await findAssigneeSection(page);
    await capture(page, 'access/ACC-14.png', `ACC-14: Supervisor assigned ${TECH} to #${supWork.id}`);

    await expectForbidden(page, '/front/config.form.php');
    await capture(page, 'access/ACC-15.png', 'ACC-15: Supervisor global config (403)');

    // ------------------------------------------------------------------
    // SESSION 5: Local HTML Reports & Public CI / SonarCloud Views
    // ------------------------------------------------------------------
    await ctx.clearCookies();

    await shotLocalHtml(
      page,
      path.join(rerunDir, 'e2e', 'playwright-report.html'),
      'playwright/E2E_playwright_34_report.png',
      'Playwright E2E Suite: 34/34 Passed',
      0
    );

    const a11yShots = [
      [path.join(rerunDir, 'accessibility', 'lighthouse-wf1-portal.html'), 'accessibility/TC-A11Y-001_wf1_portal_lh94.png', 'TC-A11Y-001: WF1 Portal Lighthouse 94', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-wf1.html'), 'accessibility/TC-A11Y-001_wf1_form_lh87.png', 'TC-A11Y-001: WF1 Create Form Lighthouse 87', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-wf1-ticket.html'), 'accessibility/TC-A11Y-001_wf1_ticket_lh96.png', 'TC-A11Y-001: WF1 Ticket View Lighthouse 96', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-wf2.html'), 'accessibility/TC-A11Y-002_wf2_list_lh87.png', 'TC-A11Y-002: WF2 Ticket List Lighthouse 87', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-wf2-ticket.html'), 'accessibility/TC-A11Y-002_wf2_ticket_lh73.png', 'TC-A11Y-002: WF2 Ticket Form Lighthouse 73', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-team-before.html'), 'accessibility/TC-A11Y-003_team_before_lh72.png', 'TC-A11Y-003: Team Form Before Fix Lighthouse 72', 0],
      [path.join(rerunDir, 'accessibility', 'lighthouse-team-after.html'), 'accessibility/TC-A11Y-003_team_after_lh100.png', 'TC-A11Y-003: Team Form After Fix Lighthouse 100', 0],
      [path.join(root, 'tests', 'team', 'accessibility', 'team-ticket-form.before.html'), 'accessibility/TC-A11Y-003_team_form_before.png', 'TC-A11Y-003: Before Fix Form UI (5 axe issues)', 0],
      [path.join(root, 'tests', 'team', 'accessibility', 'team-ticket-form.after.html'), 'accessibility/TC-A11Y-003_team_form_after.png', 'TC-A11Y-003: After Fix Form UI (0 axe issues)', 0],
    ];
    for (const [htmlFile, relPath, lbl, sy] of a11yShots) {
      await shotLocalHtml(page, htmlFile, relPath, lbl, sy);
    }

    const zapHtml = path.join(rerunDir, 'security', 'zap-passive-report.html');
    await shotLocalHtml(page, zapHtml, 'security/TC-SEC-001_zap_summary.png', 'TC-SEC-001: OWASP ZAP Summary', 0);
    await shotLocalHtml(page, zapHtml, 'security/TC-SEC-001_zap_alerts_detail.png', 'TC-SEC-001: OWASP ZAP Alerts Breakdown', 650);

    await shotRemote(page, 'https://sonarcloud.io/summary/overall?id=stackmussa_glpi&branch=sqe-final', 'static-analysis/TC-SA-001_sonarcloud_sqe_final_ok.png', 'TC-SA-001: SonarCloud sqe-final OK', 'main');
    await shotRemote(page, 'https://sonarcloud.io/project/overview?id=stackmussa_glpi', 'static-analysis/TC-SA-002_sonarcloud_baseline_metrics.png', 'TC-SA-002: SonarCloud 12.0/bugfixes baseline', 'main');
    await shotRemote(page, 'https://github.com/stackmussa/glpi/actions/runs/46274537846', 'ci/TC-CI-002_github_run13_pass.png', 'TC-CI-002: GitHub Run #13 (3/3 Passed)', 'main');
    await shotRemote(page, 'https://github.com/stackmussa/glpi/pull/11', 'ci/TC-CI-002_pr11_merged.png', 'TC-CI-002: PR #11 (15/15 Merged)', 'main');
    await shotRemote(page, 'https://github.com/stackmussa/glpi/pull/1', 'ci/TC-CI-002_pr1_blocked.png', 'TC-CI-002: PR #1 (9/12 Blocked/Closed)', 'main');
  } finally {
    await ctx.close();
  }
});
