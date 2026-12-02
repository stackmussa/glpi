# Business Rules — GLPI 12.0.2 Assistance / Tickets

All four business rules below are verified directly from GLPI `12.0.2` source code and database configuration.

---

## BR-01 (Boundary / Limit Rule) — Urgency, Impact & Priority Bounds `[1, 5]`
- **Source:**
  - `src/Glpi/Api/HL/Controller/ITILController.php:206-220` (`enum: [1, 2, 3, 4, 5]` for `urgency`, `impact`, `priority`)
  - `src/CommonITILObject.php:2936-2947, 3301-3306` (`urgency_mask`, `impact_mask`, `computePriority($urgency, $impact)`)
- **Rule:** `urgency`, `impact`, and `priority` are bounded integers in `[1, 5]` (`1 = Very Low`, `3 = Medium`, `5 = Very High`). Values `< 1` or `> 5` are outside the valid domain: OpenAPI schema declares `enum: [1, 2, 3, 4, 5]`, while `ResourceAccessor::validateInputParamsBySchema()` skips runtime `enum` enforcement and `CommonITILObject::prepareInputForAdd()` clamps out-of-mask values to `3` (`DEF-API-01`).
- **3-Point BVA Targets:** Below (`0`), At-min (`1`), Nominal (`3`), At-max (`5`), Above (`6`).

---

## BR-02 (Decision Rule with ≥2 Boolean Conditions) — `Ticket::canAssignToUser()` / `canAssignToMe()`
- **Source:** `src/Ticket.php:174-220` (`canAssignToMe()`, `canAssignToUser(int $user_id)`, `isDeletedOrClosed()`)
- **Conditions:**
  - `C1`: `!$this->isDeletedOrClosed()` (`is_deleted != 1` AND `status NOT IN closed_statuses`)
  - `C2`: `Profile::haveUserRight($user_id, 'ticket', STEAL, $entity_id)`
  - `C3`: `Profile::haveUserRight($user_id, 'ticket', OWN, $entity_id)`
  - `C4`: `$this->countUsers(CommonITILActor::ASSIGN) == 0` (ticket currently unassigned)
- **Decision Formula:** `Allowed = C1 && (C2 || (C3 && C4))`
- **Truth-Table / MC/DC Note:** All `2^4 = 16` combinations and `N + 1 = 5` MC/DC independence pairs are derived and verified in [`WHITEBOX_CFG_MCDC.md`](./WHITEBOX_CFG_MCDC.md) and [`TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php).

---

## BR-03 (State-Change Rule) — `CommonITILObject::isAllowedStatus($old, $new)` & Closed-Ticket Lock
- **Source:**
  - `src/CommonITILObject.php:121-126` (`INCOMING=1`, `ASSIGNED=2`, `PLANNED=3`, `WAITING=4`, `SOLVED=5`, `CLOSED=6`)
  - `src/CommonITILObject.php:3879-3900` (`isAllowedStatus($old, $new)`), `3968-3985` (`getAllowedStatusArray($current)`)
  - `src/Ticket.php:165-171` (`canAssign()` returns `false` if `$this->isDeleted() || (!$this->isNewItem() && $this->isClosed())`)
  - `glpi_profiles.ticket_status` in `glpi_sqe` database
- **Rule:**
  1. A status transition `$old -> $new` is allowed only if `static::isStatusExists($new)` is true AND `$_SESSION['glpiactiveprofile']['ticket_status'][$old][$new]` is not `0`/`false`.
  2. `Self-Service` has `0` for all cross-status transitions (`1..6` where `$old != $new`), so Self-Service cannot change ticket status.
  3. `Technician` (`429063`) and `Supervisor` (`523295`) have `ticket_status = []`, allowing valid status transitions among `1..6`. Only `Supervisor` (`523295`) holds `Ticket::ASSIGN` (`8192`) to assign other technicians, while `Technician` holds `OWN`/`STEAL`.
  4. Once a ticket is `CLOSED` (`6`) or `is_deleted = 1`, `canAssign()` returns `false` even for a `Supervisor` (`ASSIGN` right checked on `CLOSED` in `test_06`).

---

## BR-04 (Authorization & Priority Computation Rule) — `Ticket::canUpdateItem()` & `prepareInputForUpdate()`
- **Source:** `src/Ticket.php:581-618, 962-1028`
- **Rule:**
  1. A `helpdesk` (`Self-Service`) user cannot update a ticket (`canUpdateItem()` returns `false` at `Ticket.php:593-595`) unless `canRequesterUpdateItem()` holds (user is requester/recipient, status is neither `SOLVED` nor `CLOSED`, `numberOfFollowups() == 0`, and `numberOfTasks() == 0`).
  2. During update, if a user lacks `Ticket::ASSIGN` (`8192`), `prepareInputForUpdate()` strips unauthorized `_itil_assign` entries (`Ticket.php:981-1028`).
  3. If a user lacks `Ticket::CHANGEPRIORITY` (`65536`) or omits `priority` while changing `urgency` or `impact`, `priority` is automatically recomputed via `self::computePriority($urgency, $impact)` (`Ticket.php:963-978`).
