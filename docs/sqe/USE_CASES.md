# Use Cases — GLPI 12.0.2 Assistance / Tickets (P07)

**Automated Suite:** [ticket-workflows.spec.mjs](../../tests/team/e2e/ticket-workflows.spec.mjs)  
**Config:** [playwright.team.config.mjs](../../tests/team/e2e/playwright.team.config.mjs)

---

## UC-01: Self-Service Ticket Creation (`FR-01`..`FR-04`)
- **Actor:** `sqe_selfservice` (`Self-Service`, `id=1`)
- **Preconditions:** Synthetic user `sqe_selfservice` exists and is logged in.
- **Postconditions:** Ticket persisted in `glpi_tickets` with `status = 1` (`New` / `INCOMING`) and visible confirmation shown.
- **Flows:**
  - **Main:** Open `/front/helpdesk.public.php?create_ticket=1`, enter title & description, click Submit, verify ticket created.
  - **Alt-1 (Keyboard Navigation):** Tab through title, description, and submit button in expected order and submit via keyboard.
  - **Alt-2 (Urgency Selection):** Select Urgency `High (4)` and submit; verify ticket created.
  - **Exc-1 (Empty Input → Error → Correction → Success):** Attempt submit with empty description/title, assert HTML5/UI validation prevents invalid submission, then fill valid inputs and verify success.
  - **Exc-2 (Unauthenticated Access):** Visit `/front/helpdesk.public.php?create_ticket=1` without session → redirected to login screen.

---

## UC-02: Technician Ticket Assignment & Processing (`FR-05`..`FR-08`)
- **Actor:** `sqe_technician` (`Technician`, `id=6`)
- **Preconditions:** Ticket from UC-01 (or `[SQE-SEED]`) exists in `glpi_tickets`.
- **Postconditions:** Same ticket record reflects updated status/assignment after page reload.
- **Flows:**
  - **Main:** Open `/front/ticket.form.php?id=<id>`, transition status to `Processing (assigned)` (`2`), save, reload and verify persisted status.
  - **Alt-1 (Ticket List Navigation):** Open `/front/ticket.php`, verify seeded/created ticket appears in central list.
  - **Alt-2 (Urgency Update):** Update urgency on `/front/ticket.form.php?id=<id>` and save, verify persisted urgency.
  - **Exc-1 (Self-Service Denied Central Ticket List):** `sqe_selfservice` navigates to `/front/ticket.php` → access denied / redirected.
  - **Exc-2 (Non-existent Ticket ID):** `sqe_technician` navigates to `/front/ticket.form.php?id=999999` → item not found / warning shown.

---

## Role-Based Access Matrix Verified in Playwright (`>= 4` Decisions)

| # | Role | Action / Route | Expected |
| :---: | :--- | :--- | :--- |
| 1 | `Self-Service` | `GET /front/helpdesk.public.php?create_ticket=1` | **Allowed** (Create-ticket form renders) |
| 2 | `Self-Service` | `GET /front/ticket.php` | **Denied** (Access denied / no central list) |
| 3 | `Technician` | `GET /front/ticket.php` | **Allowed** (Central ticket list renders) |
| 4 | `Technician` | `POST /front/ticket.form.php` (Update status `1 -> 2`) | **Allowed** (Status updated & persisted) |
