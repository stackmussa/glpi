# Use Cases — GLPI 12.0.2 Assistance / Tickets (`6` Use Cases × `3` Members, P07)

**Automated Suite:** [ticket-workflows.spec.mjs](../../tests/team/e2e/ticket-workflows.spec.mjs)  
**Config:** [playwright.team.config.mjs](../../tests/team/e2e/playwright.team.config.mjs)  
**Scope:** Two Use Cases per team member (`Nisar Ahmad — 24I-3131`, `Mussa Raza — 24I-3022`, `Muhammad Zain — 24I-3126`), each containing a Main Flow, ≥ 2 Alternative Flows, and ≥ 2 Exception Flows.

---

## Summary Allocation Table

| UC ID | Title | Owner | Workflow | Requirements | Alt Flows | Exc Flows |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| **UC-01** | Self-Service Ticket Creation & Validation | Nisar Ahmad (`24I-3131`) | WF-1 | `FR-01`, `FR-04` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |
| **UC-02** | Ticket Urgency/Priority Creation & Self-Service Read-Back | Nisar Ahmad (`24I-3131`) | WF-1 | `FR-02`, `FR-03`, `FR-04` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |
| **UC-03** | Technician Ticket Search, Triage & Status Assignment | Mussa Raza (`24I-3022`) | WF-2 | `FR-05`, `FR-06` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |
| **UC-04** | Technician Urgency Adjustment & Multi-State Lifecycle Update | Mussa Raza (`24I-3022`) | WF-2 | `FR-07`, `FR-08` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |
| **UC-05** | Cross-Workflow Shared Record Handover & Role Verification | Muhammad Zain (`24I-3126`) | WF-1 → WF-2 | `FR-01`, `FR-05`, `FR-07` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |
| **UC-06** | Ticket Access Filtering, Session Logout & Boundary Enforcement | Muhammad Zain (`24I-3126`) | WF-1 / WF-2 | `FR-04`, `FR-08` | 2 (`Alt-1`, `Alt-2`) | 2 (`Exc-1`, `Exc-2`) |

---

## UC-01: Self-Service Ticket Creation & Validation (`FR-01`, `FR-04`)
- **Owner:** Nisar Ahmad (`24I-3131`)
- **Actor:** `sqe_selfservice` (`Self-Service`, `id=1`)
- **Preconditions:** Synthetic user `sqe_selfservice` is seeded and authenticated on `http://127.0.0.1:8080`.
- **Postconditions:** Ticket row persisted in `glpi_tickets` with `status = 1` (`New` / `INCOMING`) and visible confirmation displayed.
- **Main Flow:** Open `/Form/Render/1`, fill title (`answers_6`), click `Submit`, verify confirmation and ticket link.
- **Alt-1 (Keyboard Navigation & Submission):** Tab from `answers_6` to form controls and press `Enter` on `Submit` to create ticket without mouse clicks.
- **Alt-2 (Custom Urgency Selection):** Select Urgency `High (4)` (`answers_1`) on `/Form/Render/1` and submit; verify ticket created.
- **Exc-1 (Empty Input → Error → Correction → Success):** Submit empty form on `/Form/Render/1` (stays on `/Form/Render/1` without submission), then fill valid title and re-submit to succeed.
- **Exc-2 (Unauthenticated Creation Blocked):** Navigate to `/front/helpdesk.public.php?create_ticket=1` with no session → redirected/prompted to log in.

---

## UC-02: Ticket Urgency/Priority Creation & Self-Service Read-Back (`FR-02`, `FR-03`, `FR-04`)
- **Owner:** Nisar Ahmad (`24I-3131`)
- **Actor:** `sqe_selfservice` (`Self-Service`, `id=1`)
- **Preconditions:** Synthetic user `sqe_selfservice` is logged in; form `/Form/Render/1` is published.
- **Postconditions:** Created ticket displays selected urgency and auto-computed priority without privilege escalation; unauthorized admin endpoints remain blocked.
- **Main Flow:** Submit ticket via `/Form/Render/1` with `urgency = 5` (`Very High`), follow confirmation link to `/front/ticket.form.php?id=<id>` (or Helpdesk ticket view), verify created title is displayed.
- **Alt-1 (Minimal Urgency `1` Boundary):** Create ticket with `urgency = 1` (`Very Low`) and verify successful creation.
- **Alt-2 (Helpdesk Home Navigation):** Return to `/Helpdesk` / `/front/helpdesk.public.php` and verify Helpdesk portal loads for Self-Service.
- **Exc-1 (Self-Service Denied Global Configuration):** Attempt to visit `/front/config.form.php` → GLPI displays permission denied message.
- **Exc-2 (Self-Service Denied Central Ticket Management List):** Navigate to `/front/ticket.php` or check admin/status controls → Self-Service cannot access technician status transitions (`DEF-API-02` / `BR-03`).

---

## UC-03: Technician Ticket Search, Triage & Status Assignment (`FR-05`, `FR-06`)
- **Owner:** Mussa Raza (`24I-3022`)
- **Actor:** `sqe_technician` (`Technician`, `id=6`)
- **Preconditions:** Synthetic ticket (`[SQE-SEED]` or from `UC-01`) exists in `glpi_tickets`.
- **Postconditions:** Shared ticket status changes from `New (1)` to `Processing (assigned) (2)` and persists across page reload.
- **Main Flow:** Log in as `sqe_technician`, open `/front/ticket.php`, open target `/front/ticket.form.php?id=<id>`, change `select[name="status"]` to `2` (`Processing (assigned)`), save, reload page and assert `status == 2`.
- **Alt-1 (Direct Form Navigation by ID):** Navigate directly to `/front/ticket.form.php?id=2` (`seed_ticket_id`) and verify seeded ticket loads.
- **Alt-2 (Central List Presence Check):** Open `/front/ticket.php` and verify `[SQE-TEST]` / `[SQE-SEED]` rows are listed.
- **Exc-1 (Non-Existent Ticket ID):** Open `/front/ticket.form.php?id=999999` → item not found / permission error displayed.
- **Exc-2 (Unauthorized Deletion / Invalid Action Check):** Confirm non-admin `sqe_technician` is denied `/front/config.form.php` (`don't have permission`).

---

## UC-04: Technician Urgency Adjustment & Multi-State Lifecycle Update (`FR-07`, `FR-08`)
- **Owner:** Mussa Raza (`24I-3022`)
- **Actor:** `sqe_technician` (`Technician`, `id=6`)
- **Preconditions:** Shared ticket exists on `/front/ticket.form.php?id=<id>`.
- **Postconditions:** Updated urgency (`4` or `3`) and lifecycle status (`4` Waiting / `5` Solved) persist in database and reload cleanly.
- **Main Flow:** Open `/front/ticket.form.php?id=<id>`, change `select[name="urgency"]` to `4` (`High`) and `select[name="status"]` to `2` (`Processing (assigned)`), save (`button[name="update"]`), reload and assert persisted values.
- **Alt-1 (Transition to Pending/Waiting `4`):** Update ticket status to `4` (`Pending`), save, reload and verify `status == 4`, then restore to `2`.
- **Alt-2 (Transition Urgency Back to Nominal `3`):** Update urgency to `3` (`Medium`), save, and confirm reload persistence.
- **Exc-1 (Unauthenticated Ticket Mutation Blocked):** Clear cookies and navigate to `/front/ticket.form.php?id=2` → redirected/prompted to authenticate.
- **Exc-2 (Non-Existent Entity ID Redirect/Error):** Navigate to `/front/ticket.form.php?id=0` or invalid numeric ID `999999` → error / clean denial without crash.

---

## UC-05: Cross-Workflow Shared Record Handover & Role Verification (`FR-01`, `FR-05`, `FR-07`)
- **Owner:** Muhammad Zain (`24I-3126`)
- **Actors:** `sqe_selfservice` (`id=1`) → `sqe_technician` (`id=6`) → `sqe_selfservice`
- **Preconditions:** Both synthetic users exist and `/Form/Render/1` is accessible.
- **Postconditions:** Exact ticket created by `sqe_selfservice` is discovered, opened, and processed by `sqe_technician` across independent browser sessions, proving shared DB state propagation.
- **Main Flow:**
  1. `sqe_selfservice` creates a unique ticket `[SQE-TEST] Handover <ts>` via `/Form/Render/1` and logs out.
  2. `sqe_technician` logs in, verifies `[SQE-TEST]` ticket is visible in `/front/ticket.php`, opens `/front/ticket.form.php?id=<id>`, and updates status to `2` (`Processing (assigned)`).
- **Alt-1 (Extracted Ticket ID Direct Open):** Parse `id=<num>` from Self-Service submission confirmation and open `/front/ticket.form.php?id=<num>` directly as Technician.
- **Alt-2 (Helpdesk Read-Back Check):** Confirm Self-Service session retains access to `/Helpdesk` after Technician modification.
- **Exc-1 (Session Isolation After Logout):** Call `/front/logout.php` after Workflow 1 and verify protected `/front/ticket.php` cannot be accessed before Technician re-login.
- **Exc-2 (Admin Surface Blocked for Both Workflow Roles):** Verify neither `sqe_selfservice` nor `sqe_technician` can access `/front/config.form.php`.

---

## UC-06: Ticket Access Filtering, Session Logout & Boundary Enforcement (`FR-04`, `FR-08`)
- **Owner:** Muhammad Zain (`24I-3126`)
- **Actors:** `sqe_technician` (`id=6`), `sqe_selfservice` (`id=1`)
- **Preconditions:** Synthetic `[SQE-SEED]` and `[SQE-TEST]` tickets exist in `glpi_tickets`.
- **Postconditions:** Session terminates cleanly on logout and role/ID boundaries prevent unauthorized inspection or silent failure.
- **Main Flow:** Log in as `sqe_technician`, open `/front/ticket.php`, verify seeded ticket record loads, navigate to `/front/logout.php`, then verify navigating back to `/front/ticket.php` prompts login.
- **Alt-1 (Self-Service Logout & Re-Protection):** Log in as `sqe_selfservice`, logout via `/front/logout.php`, and verify `/Form/Render/1` or `/Helpdesk` prompts login.
- **Alt-2 (Seed Ticket Verification by Direct ID):** Verify `/front/ticket.form.php?id=2` displays seeded ticket controls when authenticated as `sqe_technician`.
- **Exc-1 (Missing ID `999999` Access):** Technician requests `/front/ticket.form.php?id=999999` → rejected with item-not-found / error notice.
- **Exc-2 (Privilege Boundary — Self-Service `/front/config.form.php`):** Self-Service requests privileged setup route → denied cleanly.

---

## Role-Based Access Matrix Verified in Playwright (`>= 4` Decisions)

| # | Role | Action / Route | Expected |
| :---: | :--- | :--- | :--- |
| 1 | `Self-Service` | `GET /Form/Render/1` & `/front/helpdesk.public.php?create_ticket=1` | **Allowed** (Create-ticket form renders) |
| 2 | `Self-Service` | `GET /front/config.form.php` (Admin / Restricted setup) | **Denied** (`don't have permission`) |
| 3 | `Technician` | `GET /front/ticket.php` | **Allowed** (Central ticket list renders) |
| 4 | `Technician` | `POST /front/ticket.form.php` (Update status `1 -> 2` / `4`) | **Allowed** (Status updated & persisted) |
| 5 | `Unauthenticated` | `GET /front/helpdesk.public.php?create_ticket=1` & `/front/ticket.php` | **Denied** (Login prompt / redirect) |
