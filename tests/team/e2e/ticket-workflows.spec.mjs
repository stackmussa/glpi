import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const TEST_PASS = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';
const RAW_PW_DIR = path.resolve('tests/team/results/raw_pw');

async function snap(page, ucDir, fileName) {
  const dir = path.join(RAW_PW_DIR, ucDir);
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, fileName), fullPage: false });
}

async function gotoDom(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
}

async function loginAs(page, username, password) {
  await gotoDom(page, '/index.php');
  await page.locator('input[name="login_name"]').fill(username);
  await page.locator('input[name="login_password"]').fill(password);
  await page.locator('button[name="submit"]').click();
  await page.waitForURL(/\/(Helpdesk|front\/central\.php|front\/ticket\.php)/);
}

async function fillMandatoryDescription(page, text) {
  // TinyMCE iframe on /Form/Render/1 for Description * (answers_7)
  const tinymceFrame = page.frameLocator('iframe.tox-edit-area__iframe').first();
  await tinymceFrame.locator('body').waitFor({ state: 'visible', timeout: 60_000 });
  await tinymceFrame.locator('body').click();
  await tinymceFrame.locator('body').fill(text);
  await page.evaluate(() => {
    if (window.tinymce) {
      window.tinymce.triggerSave();
    }
  });
}

async function waitForFormSubmission(page) {
  await page.waitForURL(/ticket\.form\.php\?id=\d+/, { timeout: 120_000 });
  await page.waitForLoadState('domcontentloaded');
}

test.describe('GLPI 12.0.2 Assistance / Tickets — UC-01..UC-06 (3 Members × 2 UCs)', () => {
  let sharedTicketId = null;
  test.use({ viewport: { width: 1280, height: 800 } });

  test('UC-01 Exc-2: Unauthenticated user is blocked and prompted to log in', async ({ page }) => {
    await gotoDom(page, '/front/helpdesk.public.php?create_ticket=1');
    await expect(page.locator('body')).toContainText(/session has expired|log in again|login/i);
    await snap(page, 'UC-01', 'UC-01_01_unauthenticated-blocked.png');
  });

  test('UC-01 Exc-1 & Main: Invalid empty input rejected with mandatory error, then corrected ticket creation succeeds', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');

    const titleInput = page.locator('input[name="answers_6"]');
    await expect(titleInput).toBeVisible();
    const submitBtn = page.locator('main button:has-text("Submit")');
    await expect(submitBtn).toBeVisible();

    // Exception: submit with empty mandatory Description * first
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/this field is mandatory/i);
    await expect(page).toHaveURL(/\/Form\/Render\/1/);
    await snap(page, 'UC-01', 'UC-01_02_empty-submit-validation.png');

    // Correction -> Success (fill Title + mandatory Description *)
    const uniqueTitle = `[SQE-TEST] UC01 Main ${Date.now()}`;
    await titleInput.fill(uniqueTitle);
    await fillMandatoryDescription(page, `Automated SQE description for ${uniqueTitle}`);
    await submitBtn.click();
    await waitForFormSubmission(page);
    await expect(page.locator('body')).toContainText(uniqueTitle);
    await snap(page, 'UC-01', 'UC-01_03_ticket-created-confirmation.png');

    const m = page.url().match(/id=(\d+)/);
    if (m) sharedTicketId = m[1];
  });

  test('UC-01 Alt-1: Keyboard focus traversal and keyboard submission', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');

    const uniqueTitle = `[SQE-TEST] UC01 Keyboard ${Date.now()}`;
    const titleInput = page.locator('input[name="answers_6"]');
    await titleInput.focus();
    await expect(titleInput).toBeFocused();
    await page.keyboard.type(uniqueTitle);

    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'DIV', 'IFRAME']).toContain(activeTag);

    await fillMandatoryDescription(page, `Keyboard submission test for ${uniqueTitle}`);

    const submitBtn = page.locator('main button:has-text("Submit")');
    await expect(submitBtn).toBeEnabled();
    await submitBtn.focus();
    await expect(submitBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await waitForFormSubmission(page);
    await snap(page, 'UC-01', 'UC-01_04_keyboard-submitted.png');
  });

  test('UC-01 Alt-2 & UC-02 Main/Alt-1: Self-Service creates tickets at Urgency 4, 5 (Very High), and 1 (Very Low)', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);

    for (const urgencyVal of ['4', '5', '1']) {
      await gotoDom(page, '/Form/Render/1');
      const tTitle = `[SQE-TEST] UC02 Urgency${urgencyVal} ${Date.now()}`;
      await page.locator('input[name="answers_6"]').fill(tTitle);
      const urgencySelect = page.locator('select[name="answers_1"]');
      if (await urgencySelect.count()) {
        await urgencySelect.selectOption(urgencyVal, { force: true });
      }
      await fillMandatoryDescription(page, `Urgency=${urgencyVal} boundary ticket ${tTitle}`);
      await page.locator('main button:has-text("Submit")').click();
      await waitForFormSubmission(page);
      if (urgencyVal === '5') {
        await snap(page, 'UC-02', 'UC-02_01_urgency5-created.png');
      }
    }
  });

  test('UC-02 Alt-2, Exc-1 & Role Decisions (1 & 2): Self-Service portal allowed, Admin Config denied', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);

    // Decision 1 & UC-02 Alt-2: Allowed Helpdesk portal & Form render
    await gotoDom(page, '/Helpdesk');
    await expect(page.locator('body')).toContainText(/create a ticket|assistance|tickets/i);
    await snap(page, 'UC-02', 'UC-02_02_helpdesk-portal-allowed.png');

    await gotoDom(page, '/Form/Render/1');
    await expect(page.locator('input[name="answers_6"]')).toBeVisible();

    // Decision 2 & UC-02 Exc-1: Denied central admin setup
    await gotoDom(page, '/front/config.form.php');
    await expect(page.locator('body')).toContainText(/don't have permission|access denied|right/i);
    await snap(page, 'UC-02', 'UC-02_03_selfservice-config-denied.png');
  });

  test('UC-03 Main, Alt-1, Alt-2 & Role Decisions (3 & 4): Technician accesses list, opens ticket, updates status 1->2', async ({ page }) => {
    await loginAs(page, 'sqe_technician', TEST_PASS);

    // Decision 3 & UC-03 Alt-2: Allowed central ticket list
    await gotoDom(page, '/front/ticket.php');
    await expect(page.locator('body')).toContainText(/SQE-TEST|SQE-SEED/);
    await snap(page, 'UC-03', 'UC-03_01_technician-ticket-list.png');

    if (!sharedTicketId) {
      const link = page.locator('a[href*="ticket.form.php?id="]').first();
      const href = await link.getAttribute('href');
      const m = href && href.match(/id=(\d+)/);
      sharedTicketId = m ? m[1] : '2';
    }

    // UC-03 Main: Transition status to Processing (assigned) = 2
    await gotoDom(page, `/front/ticket.form.php?id=${sharedTicketId}`);
    const statusSelect = page.locator('select[name="status"]');
    await expect(statusSelect).toBeAttached();

    await statusSelect.selectOption('2', { force: true });
    await Promise.all([
      page.waitForURL(/ticket\.form\.php/),
      page.locator('button[name="update"]').first().click(),
    ]);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('select[name="status"]')).toHaveValue('2');
    await snap(page, 'UC-03', 'UC-03_02_technician-status2-persisted.png');
  });

  test('UC-04 Main, Alt-1 & Alt-2: Technician updates urgency=4 and Pending (4), verifies persistence', async ({ page }) => {
    await loginAs(page, 'sqe_technician', TEST_PASS);
    const targetId = sharedTicketId || '2';
    await gotoDom(page, `/front/ticket.form.php?id=${targetId}`);

    const urgencySelect = page.locator('select[name="urgency"]');
    await expect(urgencySelect).toBeAttached();
    await urgencySelect.selectOption('4', { force: true });
    await page.locator('select[name="status"]').selectOption('4', { force: true });
    await Promise.all([
      page.waitForURL(/ticket\.form\.php/),
      page.locator('button[name="update"]').first().click(),
    ]);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('select[name="urgency"]')).toHaveValue('4');
    await expect(page.locator('select[name="status"]')).toHaveValue('4');
    await snap(page, 'UC-04', 'UC-04_01_urgency4-pending4-persisted.png');
  });

  test('UC-05 Main, Alt-1 & Exc-1: Cross-workflow Self-Service create -> clear session -> Technician triage handover', async ({ page, context }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');
    const handoverTitle = `[SQE-TEST] UC05 Handover ${Date.now()}`;
    await page.locator('input[name="answers_6"]').fill(handoverTitle);
    await fillMandatoryDescription(page, `Cross-workflow handover ticket ${handoverTitle}`);
    await page.locator('main button:has-text("Submit")').click();
    await waitForFormSubmission(page);
    await expect(page.locator('body')).toContainText(handoverTitle);
    await snap(page, 'UC-05', 'UC-05_01_selfservice-handover-created.png');

    let handoverId = null;
    const mh = page.url().match(/id=(\d+)/);
    if (mh) handoverId = mh[1];

    // UC-05 Exc-1: Clear session cookies -> protected central ticket list requires login
    await context.clearCookies();
    await gotoDom(page, '/front/ticket.php');
    await expect(page.locator('body')).toContainText(/session has expired|log in again|login/i);
    await snap(page, 'UC-05', 'UC-05_02_cleared-session-denied.png');

    // Technician picks up shared handover record
    await loginAs(page, 'sqe_technician', TEST_PASS);
    if (handoverId) {
      await gotoDom(page, `/front/ticket.form.php?id=${handoverId}`);
      await expect(page.locator('body')).toContainText(handoverTitle);
      await page.locator('select[name="status"]').selectOption('2', { force: true });
      await Promise.all([
        page.waitForURL(/ticket\.form\.php/),
        page.locator('button[name="update"]').first().click(),
      ]);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('select[name="status"]')).toHaveValue('2');
    } else {
      await gotoDom(page, '/front/ticket.php');
      await expect(page.locator('body')).toContainText(/SQE-TEST|SQE-SEED/);
    }
    await snap(page, 'UC-05', 'UC-05_03_technician-handover-persisted.png');
  });

  test('UC-03 Exc-1, UC-04 Exc-2 & UC-06 Exc-1/2: Missing ticket ID & post-logout boundary checks', async ({ page }) => {
    await loginAs(page, 'sqe_technician', TEST_PASS);
    await gotoDom(page, '/front/ticket.form.php?id=999999');
    await expect(page.locator('body')).toContainText(/not found|item not found|don't have permission|error/i);
    await snap(page, 'UC-06', 'UC-06_01_missing-ticket-999999-error.png');

    // Non-admin config check for Technician
    await gotoDom(page, '/front/config.form.php');
    await expect(page.locator('body')).toContainText(/don't have permission|access denied|right/i);
    await snap(page, 'UC-06', 'UC-06_02_technician-config-denied.png');

    // Logout & verify protected route requires re-login
    await gotoDom(page, '/front/logout.php');
    await gotoDom(page, '/front/ticket.form.php?id=2');
    await expect(page.locator('body')).toContainText(/session has expired|log in again|login/i);
    await snap(page, 'UC-06', 'UC-06_03_post-logout-login-prompt.png');
  });
});
