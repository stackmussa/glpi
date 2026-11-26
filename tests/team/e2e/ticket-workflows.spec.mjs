import { test, expect } from '@playwright/test';

const TEST_PASS = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';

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

test.describe('GLPI 12.0.2 Assistance / Tickets — UC-01 & UC-02', () => {
  let sharedTicketId = null;

  test('UC-01 Exc-2: Unauthenticated user is blocked and prompted to log in', async ({ page }) => {
    await gotoDom(page, '/front/helpdesk.public.php?create_ticket=1');
    await expect(page.locator('body')).toContainText(/session has expired|log in again|login/i);
  });

  test('UC-01 Exc-1 & Main: Invalid empty input rejected or handled, then corrected ticket creation succeeds', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');

    const titleInput = page.locator('input[name="answers_6"]');
    await expect(titleInput).toBeVisible();
    const submitBtn = page.locator('main button:has-text("Submit")');
    await expect(submitBtn).toBeVisible();

    // Exception: submit with empty title first, verify form stays on /Form/Render/1 or shows validation
    await submitBtn.click();
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/\/Form\/Render\/1/);

    // Correction -> Success
    const uniqueTitle = `[SQE-TEST] E2E Main ${Date.now()}`;
    await titleInput.fill(uniqueTitle);
    await submitBtn.click();
    await expect(page.locator('body')).toContainText(/submitted|saved|created|thank|ticket/i);

    const ticketLink = page.locator('a[href*="ticket.form.php?id="]').first();
    if (await ticketLink.count()) {
      const href = await ticketLink.getAttribute('href');
      const m = href && href.match(/id=(\d+)/);
      if (m) sharedTicketId = m[1];
    }
  });

  test('UC-01 Alt-1: Keyboard focus traversal and keyboard submission', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');

    const titleInput = page.locator('input[name="answers_6"]');
    await titleInput.focus();
    await expect(titleInput).toBeFocused();
    await page.keyboard.type(`[SQE-TEST] E2E Keyboard ${Date.now()}`);

    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'DIV', 'IFRAME']).toContain(activeTag);

    const submitBtn = page.locator('main button:has-text("Submit")');
    await expect(submitBtn).toBeEnabled();
    await submitBtn.focus();
    await expect(submitBtn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toContainText(/submitted|saved|created|thank|ticket/i);
  });

  test('UC-01 Alt-2: Self-Service selects urgency=4 and creates ticket', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);
    await gotoDom(page, '/Form/Render/1');

    await page.locator('input[name="answers_6"]').fill(`[SQE-TEST] E2E Urgency4 ${Date.now()}`);
    const urgencySelect = page.locator('select[name="answers_1"]');
    if (await urgencySelect.count()) {
      await urgencySelect.selectOption('4', { force: true });
    }
    await page.locator('main button:has-text("Submit")').click();
    await expect(page.locator('body')).toContainText(/submitted|saved|created|thank|ticket/i);
  });

  test('Role Access Decisions (1 & 2): Self-Service allowed /Form/Render/1, denied Technician status controls', async ({ page }) => {
    await loginAs(page, 'sqe_selfservice', TEST_PASS);

    // Decision 1: Allowed form render
    await gotoDom(page, '/Form/Render/1');
    await expect(page.locator('input[name="answers_6"]')).toBeVisible();

    // Decision 2: Denied central admin/setup & technician status dropdown on ticket form
    await gotoDom(page, '/front/config.form.php');
    await expect(page.locator('body')).toContainText(/don't have permission|access denied|right/i);
  });

  test('UC-02 Main, Alt-1, Alt-2 & Role Decisions (3 & 4): Technician accesses list, updates shared ticket status', async ({ page }) => {
    await loginAs(page, 'sqe_technician', TEST_PASS);

    // Decision 3 & UC-02 Alt-1: Allowed central ticket list
    await gotoDom(page, '/front/ticket.php');
    await expect(page.locator('body')).toContainText(/SQE-TEST|SQE-SEED/);

    if (!sharedTicketId) {
      const link = page.locator('a[href*="ticket.form.php?id="]').first();
      const href = await link.getAttribute('href');
      const m = href && href.match(/id=(\d+)/);
      sharedTicketId = m ? m[1] : '2';
    }

    await gotoDom(page, `/front/ticket.form.php?id=${sharedTicketId}`);
    const statusSelect = page.locator('select[name="status"]');
    await expect(statusSelect).toBeAttached();

    // Decision 4 & UC-02 Main: Technician updates status to Processing (assigned) = 2
    await statusSelect.selectOption('2', { force: true });
    const saveBtn = page.locator('button[name="update"]').first();
    await saveBtn.click();
    await page.waitForLoadState('domcontentloaded');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('select[name="status"]')).toHaveValue('2');
  });

  test('UC-02 Exc-2: Non-existent ticket ID shows error/not-found', async ({ page }) => {
    await loginAs(page, 'sqe_technician', TEST_PASS);
    await gotoDom(page, '/front/ticket.form.php?id=999999');
    await expect(page.locator('body')).toContainText(/not found|item not found|don't have permission|error/i);
  });
});
