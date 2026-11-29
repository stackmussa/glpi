// Shared helpers for the team Playwright specs.
// API read-back uses Node fetch, so it never goes through the browser proxy.
import { expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const PASSWORD = process.env.SQE_TEST_USER_PASSWORD || 'SqeTest!2026';
export const SELF = 'sqe_selfservice';
export const TECH = 'sqe_technician';
export const SUPERVISOR = 'sqe_supervisor';
export const SEED_TITLE = '[SQE-SEED] Baseline printer offline';

const API = process.env.GLPI_API_BASE_URL || 'http://127.0.0.1:8080/api.php/v2.1';
const AUTH = path.resolve('tests/team/.auth/oauth.local.json');
const RAW_PW_DIR = path.resolve('tests/team/results/raw_pw');
const tokens = new Map();

export const uniqueTitle = (label) => `[SQE-TEST] ${label} ${Date.now()}`;

async function token(username) {
  if (!tokens.has(username)) {
    const { client_id, client_secret } = JSON.parse(fs.readFileSync(AUTH, 'utf-8'));
    const res = await fetch(`${API}/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'password', client_id, client_secret, username, password: PASSWORD, scope: 'api user' }),
    });
    expect(res.status, `OAuth token for ${username}`).toBe(200);
    tokens.set(username, (await res.json()).access_token);
  }
  return tokens.get(username);
}

async function api(username, url, init = {}) {
  const headers = { Authorization: `Bearer ${await token(username)}` };
  // GLPI answers 400 "Invalid JSON body" if a bodyless request declares JSON.
  if (init.body) headers['Content-Type'] = 'application/json';
  return fetch(`${API}${url}`, { ...init, headers });
}

/** Persisted state of one ticket, read as the technician. */
export async function readTicket(id) {
  const res = await api(TECH, `/Assistance/Ticket/${id}`);
  expect(res.status, `read back ticket ${id}`).toBe(200);
  const t = await res.json();
  return { id: t.id, name: t.name, status: t.status.id, urgency: t.urgency, priority: t.priority, content: t.content };
}

/** User ids currently assigned to a ticket, read back through the API. */
export async function assignedUserIds(id) {
  const res = await api(TECH, `/Assistance/Ticket/${id}/TeamMember/assigned`);
  expect(res.status, `read assignees of ticket ${id}`).toBe(200);
  return [await res.json()].flat().map((m) => m.user?.id ?? m.id);
}

export const userId = (key) => JSON.parse(fs.readFileSync(AUTH, 'utf-8'))[key].id;

export async function ticketsNamed(name) {
  const res = await api(TECH, `/Assistance/Ticket?limit=50&filter=${encodeURIComponent(`name=="${name}"`)}`);
  expect([200, 206]).toContain(res.status);
  return res.json();
}

export async function createTicketViaApi(username, label) {
  const name = uniqueTitle(label);
  const res = await api(username, '/Assistance/Ticket', {
    method: 'POST',
    body: JSON.stringify({ name, content: `Synthetic precondition ticket for ${label}`, urgency: 3 }),
  });
  expect(res.status, 'precondition ticket').toBe(201);
  return { id: (await res.json()).id, name };
}

export async function seedTicketId() {
  const found = await ticketsNamed(SEED_TITLE);
  expect(found.length, 'run scripts/team/seed/seed_sqe.php first').toBe(1);
  return found[0].id;
}

export async function snap(page, ucDir, fileName) {
  const dir = path.join(RAW_PW_DIR, ucDir);
  fs.mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: path.join(dir, fileName) });
}

export async function visit(page, url) {
  return page.goto(url, { waitUntil: 'domcontentloaded' });
}

export async function loginAs(page, username) {
  await visit(page, '/index.php');
  await page.locator('input[name="login_name"]').fill(username);
  await page.locator('input[name="login_password"]').fill(PASSWORD);
  await page.locator('button[name="submit"]').click();
  await page.waitForURL(/\/(Helpdesk|front\/central\.php|front\/ticket\.php)/);
}

export async function logout(page) {
  await visit(page, '/front/logout.php');
  await expect(page.locator('input[name="login_name"]')).toBeVisible();
}

export const titleField = (page) => page.locator('input[name="answers_6"]');
export const submitButton = (page) => page.locator('main button:has-text("Submit")');
export const editorBody = (page) => page.frameLocator('iframe.tox-edit-area__iframe').first().locator('body');

export async function openCreateForm(page) {
  await visit(page, '/Form/Render/1');
  await expect(titleField(page)).toBeVisible();
  await expect(editorBody(page)).toBeVisible();
}

export async function createdTicketId(page) {
  await page.waitForURL(/ticket\.form\.php\?id=\d+/);
  return Number(new URL(page.url()).searchParams.get('id'));
}

/** Create a ticket through the Self-Service form and return its id. */
export async function createViaForm(page, { title, urgency }) {
  await openCreateForm(page);
  await titleField(page).fill(title);
  if (urgency) {
    await page.locator('select[name="answers_1"]').selectOption(String(urgency), { force: true });
  }
  await editorBody(page).fill(`Description for ${title}`);
  await submitButton(page).click();
  const id = await createdTicketId(page);
  await expect(page.locator('body')).toContainText(title);
  return id;
}

export async function openTicket(page, id) {
  const res = await visit(page, `/front/ticket.form.php?id=${id}`);
  expect(res.status()).toBe(200);
  await expect(page.locator('select[name="status"]')).toBeAttached();
}

/** Change fields on the technician ticket form, save, and check the confirmation shown. */
export async function saveTicket(page, fields) {
  for (const [name, value] of Object.entries(fields)) {
    await page.locator(`select[name="${name}"]`).selectOption(String(value), { force: true });
  }
  await page.locator('button[name="update"]').first().click();
  await expect(page.getByText(/Item successfully updated/).first()).toBeVisible();
}

export async function expectFormValues(page, fields) {
  await page.reload({ waitUntil: 'domcontentloaded' });
  for (const [name, value] of Object.entries(fields)) {
    await expect(page.locator(`select[name="${name}"]`)).toHaveValue(String(value));
  }
}

export async function expectSessionRequired(page) {
  await expect(page).toHaveURL(/error=3/);
  await expect(page.getByText('Your session has expired. Please log in again.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Log in again' })).toBeVisible();
}

export async function expectForbidden(page, url) {
  const res = await visit(page, url);
  expect(res.status(), `${url} HTTP status`).toBe(403);
}

export async function expectNotFound(page, url) {
  const res = await visit(page, url);
  expect(res.status(), `${url} HTTP status`).toBe(404);
  await expect(page.getByText('The requested item has not been found.')).toBeVisible();
}
