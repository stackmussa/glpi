// One test per use case flow in docs/sqe/USE_CASES.md. Titles use the same flow IDs.
// Every test builds its own data, so any single test can be rerun on its own.
import { test, expect } from '@playwright/test';
import {
  SELF, TECH, SEED_TITLE, uniqueTitle, readTicket, ticketsNamed, createTicketViaApi, seedTicketId,
  snap, visit, loginAs, logout, titleField, submitButton, editorBody, openCreateForm, createdTicketId,
  createViaForm, openTicket, saveTicket, expectFormValues, expectSessionRequired, expectForbidden,
  expectNotFound,
} from './helpers.mjs';

test.use({ viewport: { width: 1280, height: 800 } });

const MISSING_ID = 999999;

test.describe('UC-01 Self-Service ticket creation and validation', () => {
  test('UC-01 Main: create a ticket and see it confirmed', async ({ page }) => {
    await loginAs(page, SELF);
    const title = uniqueTitle('UC01 Main');
    const id = await createViaForm(page, { title });
    await snap(page, 'UC-01', 'UC-01_03_ticket-created-confirmation.png');
    expect(await readTicket(id)).toMatchObject({ name: title, status: 1 });
  });

  test('UC-01 Alt-1: complete and submit the form with the keyboard only', async ({ page }) => {
    await loginAs(page, SELF);
    await openCreateForm(page);
    const title = uniqueTitle('UC01 Keyboard');
    const editorFrame = page.locator('iframe.tox-edit-area__iframe').first();

    await titleField(page).focus();
    await page.keyboard.type(title);

    // Expected order: Title, Description (rich text), editor Help, file chooser, Submit.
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
    const id = await createdTicketId(page);
    await expect(page.locator('body')).toContainText(title);
    await snap(page, 'UC-01', 'UC-01_04_keyboard-submitted.png');
    const saved = await readTicket(id);
    expect(saved.name).toBe(title);
    expect(saved.content).toContain('Typed with the keyboard only');
  });

  test('UC-01 Alt-2: select High urgency and persist it', async ({ page }) => {
    await loginAs(page, SELF);
    const id = await createViaForm(page, { title: uniqueTitle('UC01 Urgency4'), urgency: 4 });
    expect(await readTicket(id)).toMatchObject({ urgency: 4, status: 1 });
  });

  test('UC-01 Exc-1: missing mandatory description is rejected, corrected, then accepted', async ({ page }) => {
    await loginAs(page, SELF);
    await openCreateForm(page);
    const title = uniqueTitle('UC01 Rejected');
    await titleField(page).fill(title);
    await submitButton(page).click();

    await expect(page.getByText('This field is mandatory').first()).toBeVisible();
    await expect(page).toHaveURL(/\/Form\/Render\/1/);
    await snap(page, 'UC-01', 'UC-01_02_empty-submit-validation.png');
    expect(await ticketsNamed(title)).toHaveLength(0);

    await editorBody(page).fill('Corrected: description supplied');
    await submitButton(page).click();
    const id = await createdTicketId(page);
    await expect(page.locator('body')).toContainText(title);
    expect((await ticketsNamed(title)).map((t) => t.id)).toEqual([id]);
  });

  test('UC-01 Exc-2: unauthenticated creation is blocked', async ({ page }) => {
    await visit(page, '/front/helpdesk.public.php?create_ticket=1');
    await expectSessionRequired(page);
    await expect(titleField(page)).toHaveCount(0);
    await snap(page, 'UC-01', 'UC-01_01_unauthenticated-blocked.png');
  });
});

test.describe('UC-02 Urgency, priority and Self-Service read-back', () => {
  test('UC-02 Main: urgency 5 is saved, priority is computed, ticket reads back', async ({ page }) => {
    await loginAs(page, SELF);
    const title = uniqueTitle('UC02 Urgency5');
    const id = await createViaForm(page, { title, urgency: 5 });
    await snap(page, 'UC-02', 'UC-02_01_urgency5-created.png');
    await visit(page, `/front/ticket.form.php?id=${id}`);
    await expect(page.locator('body')).toContainText(title);
    // Default GLPI matrix: urgency 5 with impact 3 gives priority 4.
    expect(await readTicket(id)).toMatchObject({ urgency: 5, priority: 4, status: 1 });
  });

  test('UC-02 Alt-1: minimum urgency 1 is accepted', async ({ page }) => {
    await loginAs(page, SELF);
    const id = await createViaForm(page, { title: uniqueTitle('UC02 Urgency1'), urgency: 1 });
    // Default GLPI matrix: urgency 1 with impact 3 gives priority 2.
    expect(await readTicket(id)).toMatchObject({ urgency: 1, priority: 2, status: 1 });
  });

  test('UC-02 Alt-2: Self-Service can open the Helpdesk home', async ({ page }) => {
    await loginAs(page, SELF);
    const res = await visit(page, '/Helpdesk');
    expect(res.status()).toBe(200);
    await expect(page.getByText('How can we help you?')).toBeVisible();
    await snap(page, 'UC-02', 'UC-02_02_helpdesk-portal-allowed.png');
  });

  test('UC-02 Exc-1: Self-Service is denied global configuration', async ({ page }) => {
    await loginAs(page, SELF);
    await expectForbidden(page, '/front/config.form.php');
    await expect(page.getByText("You don't have permission to perform this action.")).toBeVisible();
    await snap(page, 'UC-02', 'UC-02_03_selfservice-config-denied.png');
  });

  test('UC-02 Exc-2: Self-Service gets no update controls on its own ticket', async ({ page }) => {
    const own = await createTicketViaApi(SELF, 'UC02 NoControls');
    const before = await readTicket(own.id);
    await loginAs(page, SELF);
    await visit(page, `/front/ticket.form.php?id=${own.id}`);
    await expect(page.locator('body')).toContainText(own.name);
    await expect(page.locator('select[name="status"]')).toHaveCount(0);
    await expect(page.locator('select[name="priority"]')).toHaveCount(0);
    await expect(page.locator('button[name="update"]')).toHaveCount(0);
    expect(await readTicket(own.id)).toEqual(before);
  });
});

test.describe('UC-03 Technician search, triage and status change', () => {
  test('UC-03 Main: move a New ticket to Processing (assigned)', async ({ page }) => {
    const ticket = await createTicketViaApi(SELF, 'UC03 Main');
    await loginAs(page, TECH);
    await openTicket(page, ticket.id);
    await saveTicket(page, { status: 2 });
    await expectFormValues(page, { status: 2 });
    await snap(page, 'UC-03', 'UC-03_02_technician-status2-persisted.png');
    expect((await readTicket(ticket.id)).status).toBe(2);
  });

  test('UC-03 Alt-1: open the seeded ticket directly by ID', async ({ page }) => {
    const id = await seedTicketId();
    await loginAs(page, TECH);
    await openTicket(page, id);
    await expect(page.locator('body')).toContainText(SEED_TITLE);
    expect((await readTicket(id)).name).toBe(SEED_TITLE);
  });

  test('UC-03 Alt-2: a new Self-Service ticket appears in the central list', async ({ page }) => {
    const ticket = await createTicketViaApi(SELF, 'UC03 Listed');
    await loginAs(page, TECH);
    const res = await visit(page, '/front/ticket.php');
    expect(res.status()).toBe(200);
    await expect(page.getByRole('link', { name: ticket.name })).toBeVisible();
    await snap(page, 'UC-03', 'UC-03_01_technician-ticket-list.png');
  });

  test('UC-03 Exc-1: a missing ticket ID is reported as not found', async ({ page }) => {
    await loginAs(page, TECH);
    await expectNotFound(page, `/front/ticket.form.php?id=${MISSING_ID}`);
  });

  test('UC-03 Exc-2: Technician is denied global configuration', async ({ page }) => {
    await loginAs(page, TECH);
    await expectForbidden(page, '/front/config.form.php');
  });
});

test.describe('UC-04 Technician urgency and lifecycle update', () => {
  async function openFreshTicket(page, label) {
    const ticket = await createTicketViaApi(SELF, label);
    await loginAs(page, TECH);
    await openTicket(page, ticket.id);
    return ticket;
  }

  test('UC-04 Main: urgency High and status Processing persist', async ({ page }) => {
    const { id } = await openFreshTicket(page, 'UC04 Main');
    await saveTicket(page, { urgency: 4, status: 2 });
    await expectFormValues(page, { urgency: 4, status: 2 });
    expect(await readTicket(id)).toMatchObject({ urgency: 4, status: 2 });
  });

  test('UC-04 Alt-1: set Pending, verify it, then restore Processing', async ({ page }) => {
    const { id } = await openFreshTicket(page, 'UC04 Pending');
    await saveTicket(page, { status: 4 });
    await expectFormValues(page, { status: 4 });
    await snap(page, 'UC-04', 'UC-04_01_urgency4-pending4-persisted.png');
    expect((await readTicket(id)).status).toBe(4);
    await saveTicket(page, { status: 2 });
    await expectFormValues(page, { status: 2 });
    expect((await readTicket(id)).status).toBe(2);
  });

  test('UC-04 Alt-2: raise urgency, then return it to Medium', async ({ page }) => {
    const { id } = await openFreshTicket(page, 'UC04 Urgency3');
    await saveTicket(page, { urgency: 4 });
    expect((await readTicket(id)).urgency).toBe(4);
    await saveTicket(page, { urgency: 3 });
    await expectFormValues(page, { urgency: 3 });
    expect((await readTicket(id)).urgency).toBe(3);
  });

  test('UC-04 Exc-1: saving after the session is cleared changes nothing', async ({ page, context }) => {
    const { id } = await openFreshTicket(page, 'UC04 Expired');
    const before = await readTicket(id);
    await page.locator('select[name="status"]').selectOption('4', { force: true });
    await context.clearCookies();
    await page.locator('button[name="update"]').first().click();
    await expect(page.getByText(/Item successfully updated/)).toHaveCount(0);
    await expect(page.locator('select[name="status"]')).toHaveCount(0);
    expect(await readTicket(id)).toEqual(before);
    await visit(page, `/front/ticket.form.php?id=${id}`);
    await expectSessionRequired(page);
  });

  test('UC-04 Exc-2: a missing ticket ID offers no form to update', async ({ page }) => {
    await loginAs(page, TECH);
    await expectNotFound(page, `/front/ticket.form.php?id=${MISSING_ID}`);
    await expect(page.locator('button[name="update"]')).toHaveCount(0);
  });
});

test.describe('UC-05 Cross-workflow handover', () => {
  // Creates through WF1 in the browser, ends that session, then triages in WF2.
  async function handOver(page) {
    await loginAs(page, SELF);
    const title = uniqueTitle('UC05 Handover');
    const id = await createViaForm(page, { title });
    await snap(page, 'UC-05', 'UC-05_01_selfservice-handover-created.png');
    await logout(page);
    await loginAs(page, TECH);
    return { id, title };
  }

  test('UC-05 Main: Technician finds the Self-Service ticket in the list and processes it', async ({ page }) => {
    const { id, title } = await handOver(page);
    await visit(page, '/front/ticket.php');
    await page.getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`ticket\\.form\\.php\\?id=${id}`));
    await saveTicket(page, { status: 2 });
    await expectFormValues(page, { status: 2 });
    await snap(page, 'UC-05', 'UC-05_03_technician-handover-persisted.png');
    expect(await readTicket(id)).toMatchObject({ name: title, status: 2 });
  });

  test('UC-05 Alt-1: Technician opens the handed-over ticket by its ID', async ({ page }) => {
    const { id, title } = await handOver(page);
    await openTicket(page, id);
    await expect(page.locator('body')).toContainText(title);
    await saveTicket(page, { status: 2 });
    expect(await readTicket(id)).toMatchObject({ name: title, status: 2 });
  });

  test('UC-05 Alt-2: Self-Service reads the ticket again after Technician changes it', async ({ page }) => {
    const { id, title } = await handOver(page);
    await openTicket(page, id);
    await saveTicket(page, { status: 2 });
    await logout(page);
    await loginAs(page, SELF);
    expect((await visit(page, '/Helpdesk')).status()).toBe(200);
    expect((await visit(page, `/front/ticket.form.php?id=${id}`)).status()).toBe(200);
    await expect(page.locator('body')).toContainText(title);
    await expect(page.getByText('Processing (assigned)').first()).toBeAttached();
    expect((await readTicket(id)).status).toBe(2);
  });

  test('UC-05 Exc-1: after logout the ticket list needs a new login', async ({ page }) => {
    await loginAs(page, SELF);
    const id = await createViaForm(page, { title: uniqueTitle('UC05 Isolation') });
    await logout(page);
    await visit(page, '/front/ticket.php');
    await expectSessionRequired(page);
    await snap(page, 'UC-05', 'UC-05_02_cleared-session-denied.png');
    expect((await readTicket(id)).status).toBe(1);
  });

  test('UC-05 Exc-2: neither workflow role can open global configuration', async ({ page }) => {
    for (const role of [SELF, TECH]) {
      await loginAs(page, role);
      await expectForbidden(page, '/front/config.form.php');
      await logout(page);
    }
  });
});

test.describe('UC-06 Access filtering, logout and boundaries', () => {
  test('UC-06 Main: Technician views the list, logs out and is locked out', async ({ page }) => {
    const ticket = await createTicketViaApi(SELF, 'UC06 Main');
    await loginAs(page, TECH);
    await visit(page, '/front/ticket.php');
    await expect(page.getByRole('link', { name: ticket.name })).toBeVisible();
    await logout(page);
    await visit(page, '/front/ticket.php');
    await expectSessionRequired(page);
    await expect(page.getByRole('link', { name: ticket.name })).toHaveCount(0);
    await snap(page, 'UC-06', 'UC-06_03_post-logout-login-prompt.png');
  });

  test('UC-06 Alt-1: Self-Service logout protects the Helpdesk and the form', async ({ page }) => {
    await loginAs(page, SELF);
    await logout(page);
    for (const url of ['/Helpdesk', '/Form/Render/1']) {
      await visit(page, url);
      await expect(titleField(page)).toHaveCount(0);
      await expect(page.getByText('How can we help you?')).toHaveCount(0);
    }
    await visit(page, '/Helpdesk');
    await expectSessionRequired(page);
  });

  test('UC-06 Alt-2: Self-Service list shows its own ticket and hides another user\'s', async ({ page }) => {
    const own = await createTicketViaApi(SELF, 'UC06 Own');
    const other = await createTicketViaApi(TECH, 'UC06 Other');
    await loginAs(page, SELF);
    await visit(page, '/front/ticket.php');
    await expect(page.getByRole('link', { name: own.name })).toBeVisible();
    await expect(page.getByRole('link', { name: other.name })).toHaveCount(0);
  });

  test('UC-06 Exc-1: Self-Service is refused another user\'s ticket by ID', async ({ page }) => {
    const other = await createTicketViaApi(TECH, 'UC06 Foreign');
    await loginAs(page, SELF);
    await expectForbidden(page, `/front/ticket.form.php?id=${other.id}`);
    await expect(page.locator('body')).not.toContainText(other.name);
  });

  test('UC-06 Exc-2: Technician requesting a missing ID gets not found', async ({ page }) => {
    await loginAs(page, TECH);
    await expectNotFound(page, `/front/ticket.form.php?id=${MISSING_ID}`);
    await snap(page, 'UC-06', 'UC-06_01_missing-ticket-999999-error.png');
    await expectForbidden(page, '/front/config.form.php');
    await snap(page, 'UC-06', 'UC-06_02_technician-config-denied.png');
  });
});
