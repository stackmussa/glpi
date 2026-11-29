# Use Cases — GLPI 12.0.2 Assistance / Tickets (6 use cases, 30 flows)

**Automated suite:** [ticket-workflows.spec.mjs](../../tests/team/e2e/ticket-workflows.spec.mjs) with [helpers.mjs](../../tests/team/e2e/helpers.mjs)
**Config:** [playwright.team.config.mjs](../../tests/team/e2e/playwright.team.config.mjs)

Each flow below has exactly one Playwright test whose title starts with the same flow ID. Each test creates its own tickets (UC-03 Alt-1 uses the seeded ticket), so any single test can be rerun alone:

```bash
npx playwright test -c tests/team/e2e/playwright.team.config.mjs -g "UC-05 Exc-1"
```

"Persisted" means the test reads the ticket back through `GET /api.php/v2.1/Assistance/Ticket/{id}`, separately from the page it just used.

## Allocation

| UC | Title | Owner | Workflow | Requirements |
| :--- | :--- | :--- | :---: | :--- |
| UC-01 | Self-Service ticket creation and validation | Nisar Ahmad (`24I-3131`) | WF-1 | FR-01 |
| UC-02 | Urgency, priority and Self-Service read-back | Nisar Ahmad (`24I-3131`) | WF-1 | FR-02, FR-04, FR-08 |
| UC-03 | Technician search, triage and status change | Mussa Raza (`24I-3022`) | WF-2 | FR-05, FR-07 |
| UC-04 | Technician urgency and lifecycle update | Mussa Raza (`24I-3022`) | WF-2 | FR-07 |
| UC-05 | Cross-workflow handover | Muhammad Zain (`24I-3126`) | WF-1 to WF-2 | FR-01, FR-04, FR-05, FR-07 |
| UC-06 | Access filtering, logout and boundaries | Muhammad Zain (`24I-3126`) | WF-1 / WF-2 | FR-04, FR-05, FR-08 |

**Not covered by any use case: FR-06 (assign a technician).** On the stock GLPI `12.0.2` Technician profile the assignee field on the ticket form is disabled (the profile has `OWN` but not `ASSIGN`), so no flow here performs an assignment. Assignment is tested with the Supervisor role outside the use cases (ACC-14 and API `test_08`). See [TRACEABILITY.md](./TRACEABILITY.md).

---

## UC-01: Self-Service ticket creation and validation

- **Actor:** `sqe_selfservice` (Self-Service profile)
- **Preconditions:** Seed script has run; form `/Form/Render/1` is published.
- **Success postcondition:** One new ticket exists with the entered title and status `1` (New).
- **Failure guarantee:** A rejected or unauthenticated attempt creates no ticket.

**Main flow**
1. Actor logs in.
2. Actor opens `/Form/Render/1`.
3. Actor enters a title and the mandatory description.
4. Actor selects Submit.
5. System opens the new ticket and shows its title.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-01 Main | — | Steps 1–5 | Title shown; persisted title matches, status `1` |
| UC-01 Alt-1 (keyboard) | Step 3 | With focus on Title, type; Tab to Description and type; Tab to editor Help, file chooser, then Submit; press Enter | Focus moves in that order; ticket persisted with the typed title and description |
| UC-01 Alt-2 (urgency) | Step 3 | Also select urgency High (`4`) | Persisted urgency `4`, status `1` |
| UC-01 Exc-1 (invalid input) | Step 4 | Submit with the description empty; read the error; enter the description; submit again | "This field is mandatory" shown, page stays on the form, no ticket persisted; after correction exactly one ticket persisted |
| UC-01 Exc-2 (no session) | Step 1 | Without logging in, open `/front/helpdesk.public.php?create_ticket=1` | "Your session has expired" and "Log in again" shown; no form field present |

## UC-02: Urgency, priority and Self-Service read-back

- **Actor:** `sqe_selfservice`
- **Preconditions:** Actor can log in; form `/Form/Render/1` is published; default GLPI priority matrix.
- **Success postcondition:** The ticket keeps the selected urgency and the computed priority.
- **Failure guarantee:** A denied request changes no ticket or setting.

**Main flow**
1. Actor logs in and opens `/Form/Render/1`.
2. Actor enters title and description and selects urgency Very high (`5`).
3. Actor submits.
4. Actor reopens the ticket by its ID and sees the title.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-02 Main | — | Steps 1–4 | Title shown; persisted urgency `5`, priority `4`, status `1` |
| UC-02 Alt-1 (minimum) | Step 2 | Select urgency Very low (`1`) | Persisted urgency `1`, priority `2`, status `1` |
| UC-02 Alt-2 (home) | After step 1 | Open `/Helpdesk` | HTTP 200 and "How can we help you?" shown |
| UC-02 Exc-1 (configuration) | After step 1 | Open `/front/config.form.php` | HTTP 403 and permission message |
| UC-02 Exc-2 (no controls) | Step 4 | Open own ticket and look for status, priority and Save controls | None present; ticket read before and after is identical |

Self-Service **can** open `/front/ticket.php`; it lists that user's tickets (see UC-06 Alt-2).

## UC-03: Technician search, triage and status change

- **Actor:** `sqe_technician` (Technician profile)
- **Preconditions:** A synthetic ticket with status `1` exists; seed script has run.
- **Success postcondition:** The ticket status is `2` (Processing, assigned) after reload.
- **Failure guarantee:** A refused or missing-ID request changes nothing.

**Main flow**
1. Actor logs in.
2. Actor opens the ticket.
3. Actor selects status Processing (assigned) and saves.
4. System shows "Item successfully updated".
5. Actor reloads; the status is still `2`.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-03 Main | — | Steps 1–5 | Confirmation shown; form and persisted status `2` |
| UC-03 Alt-1 (direct ID) | Step 2 | Open the seeded ticket by ID (ID looked up by title) | HTTP 200; seeded title shown and matches the persisted title |
| UC-03 Alt-2 (list) | Step 2 | Open `/front/ticket.php` | A ticket just created by Self-Service is listed |
| UC-03 Exc-1 (missing ID) | Step 2 | Open ID `999999` | HTTP 404, "The requested item has not been found." |
| UC-03 Exc-2 (configuration) | After step 1 | Open `/front/config.form.php` | HTTP 403 |

## UC-04: Technician urgency and lifecycle update

- **Actor:** `sqe_technician`
- **Preconditions:** A new synthetic ticket (status `1`, urgency `3`) exists.
- **Success postcondition:** The chosen urgency and status persist after reload.
- **Failure guarantee:** An update without a valid session or target changes nothing.

**Main flow**
1. Actor logs in and opens the ticket.
2. Actor selects urgency High (`4`) and status Processing (assigned) (`2`).
3. Actor saves and sees "Item successfully updated".
4. Actor reloads and sees both values.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-04 Main | — | Steps 1–4 | Form and persisted urgency `4`, status `2` |
| UC-04 Alt-1 (pending) | Step 2 | Set status Pending (`4`), save, verify; set `2`, save, verify | Each state persisted in turn |
| UC-04 Alt-2 (urgency) | Step 2 | Set urgency `4`, save; set `3`, save | Persisted `4`, then `3` |
| UC-04 Exc-1 (session lost) | Step 3 | Select status `4`, clear cookies, then Save | No confirmation; ticket unchanged; reopening it asks for a new login |
| UC-04 Exc-2 (missing ID) | Step 1 | Open ID `999999` | HTTP 404 and no Save button |

`id=0` is not an error case: GLPI returns HTTP 200 with a new-ticket form.

## UC-05: Cross-workflow handover

- **Actors:** `sqe_selfservice`, then `sqe_technician`
- **Preconditions:** Both synthetic users exist; form `/Form/Render/1` is published.
- **Success postcondition:** The ticket created in WF-1 is the same record processed in WF-2.
- **Failure guarantee:** Ending a session leaves the ticket unchanged and protected.

**Main flow**
1. Self-Service logs in, creates a uniquely titled ticket and logs out.
2. Technician logs in and opens `/front/ticket.php`.
3. Technician selects the ticket by its title.
4. System opens the ticket with the same ID that Self-Service received.
5. Technician sets status Processing (assigned) and saves.
6. Technician reloads and sees status `2`.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-05 Main | — | Steps 1–6 | Same ID; persisted title unchanged, status `2` |
| UC-05 Alt-1 (direct ID) | Step 2 | Open the ticket by the ID from step 1, then save status `2` | Title shown; persisted status `2` |
| UC-05 Alt-2 (read-back) | After step 5 | Technician logs out; Self-Service logs in, opens Helpdesk and the ticket | Both HTTP 200; ticket shows "Processing (assigned)"; persisted status `2` |
| UC-05 Exc-1 (isolation) | After step 1 | After logout, open `/front/ticket.php` | Login required; persisted status still `1` |
| UC-05 Exc-2 (admin surface) | After either login | Each role opens `/front/config.form.php` | HTTP 403 for both roles |

## UC-06: Access filtering, logout and boundaries

- **Actors:** `sqe_technician`, `sqe_selfservice`
- **Preconditions:** Both users exist.
- **Success postcondition:** Logout ends access, and each role sees only what it may see.
- **Failure guarantee:** A refused request reveals no ticket content.

**Main flow**
1. Technician logs in and opens `/front/ticket.php`.
2. System lists a synthetic ticket.
3. Technician logs out; system shows the login form.
4. Technician opens `/front/ticket.php` again.
5. System requires a new login and does not list the ticket.

| Flow | Branches at | Steps | Expected result and checked postcondition |
| :--- | :--- | :--- | :--- |
| UC-06 Main | — | Steps 1–5 | As above |
| UC-06 Alt-1 (Self-Service logout) | Step 1 | Self-Service logs in, logs out, opens `/Helpdesk` and the form | Neither page content shown; Helpdesk asks for a new login |
| UC-06 Alt-2 (list filtering) | Step 2 | Self-Service opens its list while a Technician-only ticket exists | Own ticket listed; the other ticket is not |
| UC-06 Exc-1 (foreign ticket) | Step 2 | Self-Service opens another user's ticket by ID | HTTP 403; its title is not shown |
| UC-06 Exc-2 (missing ID) | Step 2 | Technician opens ID `999999`, then configuration | HTTP 404 with not-found message; configuration HTTP 403 |

---

## Role access decisions

The security assessment records these with observed results in a separate spec: [access-matrix.spec.mjs](../../tests/team/e2e/access-matrix.spec.mjs). See [SECURITY_ASSESSMENT.md](./SECURITY_ASSESSMENT.md).
