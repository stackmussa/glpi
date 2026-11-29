// Access decisions for the security assessment. Each check records
// role, action, expected result, observed result and a screenshot.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  SELF, TECH, SUPERVISOR, readTicket, createTicketViaApi, assignedUserIds, userId,
  visit, loginAs, openTicket, saveTicket,
} from './helpers.mjs';

const OUT_DIR = path.resolve('tests/team/results/access');
const rows = [];

test.use({ viewport: { width: 1280, height: 800 } });
test.describe.configure({ mode: 'serial' });

async function record(page, id, role, action, expected, observed) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const evidence = `${id}.png`;
  await page.screenshot({ path: path.join(OUT_DIR, evidence) });
  rows.push({ id, role, action, expected, observed, result: observed === expected ? 'PASS' : 'FAIL', evidence });
  expect(observed, `${id} ${role}: ${action}`).toBe(expected);
}

const status = async (page, url) => `HTTP ${(await visit(page, url)).status()}`;

test.afterAll(() => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'access-matrix.json'), JSON.stringify(rows, null, 2));
});

test('ACC Self-Service decisions', async ({ page }) => {
  const own = await createTicketViaApi(SELF, 'ACC Own');
  const other = await createTicketViaApi(TECH, 'ACC Other');
  await loginAs(page, SELF);
  await record(page, 'ACC-01', 'Self-Service', 'Open ticket creation form', 'HTTP 200', await status(page, '/Form/Render/1'));
  await record(page, 'ACC-02', 'Self-Service', 'Open own ticket', 'HTTP 200', await status(page, `/front/ticket.form.php?id=${own.id}`));
  await record(page, 'ACC-03', 'Self-Service', "Open another user's ticket", 'HTTP 403', await status(page, `/front/ticket.form.php?id=${other.id}`));
  await record(page, 'ACC-04', 'Self-Service', 'Open global configuration', 'HTTP 403', await status(page, '/front/config.form.php'));
  await visit(page, `/front/ticket.form.php?id=${own.id}`);
  await expect(page.locator('body')).toContainText(own.name);
  await record(page, 'ACC-05', 'Self-Service', 'Status control on own ticket', 'absent',
    (await page.locator('select[name="status"]').count()) === 0 ? 'absent' : 'present');
});

test('ACC Technician decisions', async ({ page }) => {
  const ticket = await createTicketViaApi(SELF, 'ACC Triage');
  await loginAs(page, TECH);
  await record(page, 'ACC-06', 'Technician', 'Open central ticket list', 'HTTP 200', await status(page, '/front/ticket.php'));
  await openTicket(page, ticket.id);
  await saveTicket(page, { status: 2 });
  await record(page, 'ACC-07', 'Technician', 'Change status New to Processing', 'persisted status 2',
    `persisted status ${(await readTicket(ticket.id)).status}`);
  const assignee = page.locator('select[data-actor-type="assign"]');
  await expect(assignee).toBeAttached();
  await record(page, 'ACC-08', 'Technician', 'Edit assigned technician (profile lacks ASSIGN)', 'disabled',
    (await assignee.isDisabled()) ? 'disabled' : 'enabled');
  await record(page, 'ACC-09', 'Technician', 'Open global configuration', 'HTTP 403', await status(page, '/front/config.form.php'));
});

test('ACC Unauthenticated decisions', async ({ page }) => {
  const ticket = await createTicketViaApi(SELF, 'ACC Anonymous');
  const gate = async (url) => {
    await visit(page, url);
    return /error=3/.test(page.url()) ? 'login required' : `served ${page.url()}`;
  };
  await record(page, 'ACC-10', 'Unauthenticated', 'Open central ticket list', 'login required', await gate('/front/ticket.php'));
  await record(page, 'ACC-11', 'Unauthenticated', 'Open a ticket by id', 'login required',
    await gate(`/front/ticket.form.php?id=${ticket.id}`));
});

test('ACC Supervisor decisions', async ({ page }) => {
  const ticket = await createTicketViaApi(SELF, 'ACC Assign');
  const technicianId = userId('technician');
  await loginAs(page, SUPERVISOR);
  await record(page, 'ACC-12', 'Supervisor', 'Open central ticket list', 'HTTP 200', await status(page, '/front/ticket.php'));
  await openTicket(page, ticket.id);
  const assignee = page.locator('select[data-actor-type="assign"]');
  await expect(assignee).toBeAttached();
  await record(page, 'ACC-13', 'Supervisor', 'Edit assigned technician (profile has ASSIGN)', 'enabled',
    (await assignee.isDisabled()) ? 'disabled' : 'enabled');
  expect(await assignedUserIds(ticket.id)).not.toContain(technicianId);
  await assignee.locator('xpath=following-sibling::span[contains(@class, "select2")]').click();
  await page.keyboard.type('sqe_technician');
  await page.locator('.select2-results__option[role="option"]').filter({ hasText: /technician/i }).first().click();
  await saveTicket(page, {});
  await record(page, 'ACC-14', 'Supervisor', 'Assign the technician to the ticket and save', 'technician assigned',
    (await assignedUserIds(ticket.id)).includes(technicianId) ? 'technician assigned' : 'not assigned');
  await record(page, 'ACC-15', 'Supervisor', 'Open global configuration', 'HTTP 403', await status(page, '/front/config.form.php'));
});

