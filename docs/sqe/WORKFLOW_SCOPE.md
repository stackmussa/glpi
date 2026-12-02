# SQE Workflow Scope — GLPI 12.0.2 (Assistance / Tickets)

**Selected Module:** Assistance / Tickets (`src/Ticket.php`, `src/CommonITILObject.php`, `src/Glpi/Api/HL/Controller/ITILController.php`)  
**Baseline:** GLPI `12.0.2` (`5b02409c08589067f90f6f1c82c274ab5077b173`)

---

## 1. Selected Workflows

### Workflow 1 — Ticket Creation (Self-Service)
- **Actor / Role:** Authenticated **Self-Service** user (`glpi_profiles.id = 1`, `interface = helpdesk`).
- **Starting Condition:** User is logged in with `Self-Service` profile (`ticket` right `5`, which includes `CREATE` and `READMY`) and entity access (`Session::haveAccessToEntity()`).
- **User Action:**
  - **UI:** Navigate to `http://127.0.0.1:8080/front/helpdesk.public.php?create_ticket=1` (or Assistance → Create a ticket), fill in title (`name`), description (`content`), urgency (`1..5`), and submit.
  - **HTTP API (HL v2.1):** `POST /api.php/v2.1/Assistance/Ticket` (`ITILController::createItem`).
- **Expected Outcome:**
  - Ticket is validated by `Ticket::prepareInputForAdd()` / `CommonITILObject::prepareInputForAdd()`, assigned initial status `INCOMING` (`1`), priority computed via `CommonITILObject::computePriority($urgency, $impact)`, persisted in `glpi_tickets`, and returned with a unique `id`.

### Workflow 2 — Ticket Assignment & Processing (Technician & Supervisor)
- **Actor / Role:** Authenticated **Technician** user (`glpi_profiles.id = 6`, `interface = central`, `ticket` rights `429063`) for ticket triage/self-assignment (`OWN`/`STEAL`) and status processing, plus **Supervisor** (`glpi_profiles.id = 7`, `interface = central`, `ticket` rights `523295` including `ASSIGN = 8192`) for assigning tickets to other technicians (`FR-06`).
- **Starting Condition:** The ticket created in Workflow 1 exists in `glpi_tickets` (status `1` / `INCOMING`, not deleted/closed) and is accessible in the same entity.
- **User Action:**
  - **UI:** Open `http://127.0.0.1:8080/front/ticket.form.php?id=<ticket_id>`, update `status` (e.g., `1 -> 2` `ASSIGNED`, `2 -> 4` `WAITING`, `2 -> 5` `SOLVED`) as Technician, or assign a technician (`_itil_assign`) as Supervisor, and save.
  - **HTTP API (HL v2.1):** `GET /api.php/v2.1/Assistance/Ticket/{id}`, `PATCH /api.php/v2.1/Assistance/Ticket/{id}` (`ITILController::updateItem`), and `/api.php/v2.1/Assistance/Ticket/{id}/TeamMember`.
- **Expected Outcome:**
  - `Ticket::canUpdateItem()`, `Ticket::canAssign()`, `CommonITILObject::isAllowedStatus()`, and `Ticket::prepareInputForUpdate()` authorize and validate the update.
  - The same ticket record in `glpi_tickets` (and `glpi_tickets_users` for actors) reflects the updated assignment and status on subsequent `GET` read-back.

---

## 2. Shared Record Traced Across Workflows

- **Primary Shared Record:** `Ticket` (`glpi_tickets.id`, plus actor link rows in `glpi_tickets_users`).
- **Created in Workflow 1:** `id`, `name`, `content`, `status = 1 (INCOMING)`, `urgency`, `impact`, `priority`, `users_id_recipient`, `entities_id`.
- **Read & Updated in Workflow 2:** Technician reads the same `id`, assigns a technician (`glpi_tickets_users` with `type = CommonITILActor::ASSIGN`), and transitions `status` (e.g., `1 -> 2 -> 5`).

---

## 3. Verified Roles & Permission Differences

Queried directly from `glpi_profiles` and `glpi_profilerights` in GLPI `12.0.2`:

| Role / Profile | `id` | `interface` | `ticket` right bitmask | `ticket_status` transition matrix | Key Verified Capabilities |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **Self-Service** | `1` | `helpdesk` | `5` | All cross-status transitions (`1..6` where `old != new`, except `5 -> 6` unset in `empty_data.php`) set to `0` (disallowed) | Can create tickets (`CREATE`) and read own tickets (`READMY`); `canUpdateItem()` (`Ticket.php:593-595`) blocks general `helpdesk` updates unless `canRequesterUpdateItem()` holds; cannot assign tickets or change status. |
| **Technician** | `6` | `central` | `429063` | `[]` (no blocked transitions; all valid statuses `1..6` allowed) | Can read, update, self-assign (`OWN`/`STEAL`), add followups/tasks/solutions, and transition ticket status; lacks `ASSIGN` (`8192`) and `CHANGEPRIORITY` (`65536`) in stock GLPI `12.0.2`. |
| **Supervisor** | `7` | `central` | `523295` | `[]` (all valid statuses `1..6` allowed) | Extends Technician rights with `ASSIGN` (`8192`) to assign/reassign other technicians and `CHANGEPRIORITY` (`65536`) to override computed priority (`ACC-12`..`15`, API `test_07`/`test_08`). |
