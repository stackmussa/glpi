# Functional Requirements — GLPI 12.0.2 Assistance / Tickets

All requirements below are derived from GLPI `12.0.2` source code (`src/Ticket.php`, `src/CommonITILObject.php`, `src/Glpi/Api/HL/Controller/ITILController.php`).

## Workflow 1 — Ticket Creation (4 Requirements)

| ID | Actor | Preconditions | Action | Observable Expected Result | Persisted Postcondition | Rule / Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Self-Service | Authenticated user with `Self-Service` profile (`CREATE` right) & entity access | Submit a new ticket with `name`, `content`, and valid `urgency` (`1..5`) via UI or `POST /api.php/v2.1/Assistance/Ticket` | HTTP `201` / UI confirmation showing new ticket ID | Row inserted in `glpi_tickets` with `status = 1` (`INCOMING`) and unique `id` | `Ticket::canCreateItem()`, `CommonITILObject::prepareInputForAdd()` |
| **FR-02** | Self-Service | Authenticated Self-Service user | Submit ticket with `urgency` (`1..5`) and default/valid `impact` (`1..5`) without `CHANGEPRIORITY` right | Ticket created; `priority` is auto-computed from `urgency` and `impact` | `glpi_tickets.priority` equals `CommonITILObject::computePriority($urgency, $impact)` | **BR-01**, `CommonITILObject.php:2960-2967` |
| **FR-03** | Self-Service | Authenticated Self-Service user | Submit ticket with out-of-range/invalid `urgency` or `impact` (e.g., `0` or `6` via API) | API rejects invalid enum `[1,2,3,4,5]` (`400`) or internal `urgency_mask` falls back to default `3` (Medium) | No invalid `urgency`/`impact` outside `1..5` persisted | **BR-01**, `ITILController.php:206-220`, `CommonITILObject.php:2936-2947` |
| **FR-04** | Self-Service | Ticket created in FR-01 | Retrieve own created ticket via UI or `GET /api.php/v2.1/Assistance/Ticket/{id}` | HTTP `200` / UI displays the created ticket with matching `id`, `name`, `status = 1` | Ticket record remains readable and unchanged | `ITILController::getItem()` |

## Workflow 2 — Ticket Assignment & Processing (4 Requirements)

| ID | Actor | Preconditions | Action | Observable Expected Result | Persisted Postcondition | Rule / Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-05** | Technician | Ticket from FR-01 exists (`status = 1`, `is_deleted = 0`) | Technician reads ticket via UI or `GET /api.php/v2.1/Assistance/Ticket/{id}` | HTTP `200` / Ticket details displayed | Ticket state unchanged by read | `ITILController::getItem()` |
| **FR-06** | Supervisor (Central with `ASSIGN` right) | Ticket exists and is not deleted or closed | Supervisor assigns ticket to a technician (`ASSIGN` = `8192` right) via UI or `/TeamMember`; stock `Technician` (`429063`) holds `OWN`/`STEAL` (self-assign) only | HTTP `200`/`201` / UI assigns technician for Supervisor; Technician UI assignee field disabled & `/TeamMember` denied (`403`) | `glpi_tickets_users` contains `type = 2 (ASSIGN)` for the ticket & target technician | **BR-02**, **BR-04**, `Ticket.php:165-214, 980-1028`, `ACC-08`, `ACC-13`, `ACC-14` |
| **FR-07** | Technician | Ticket exists (`status = 1` or `2`) | Technician transitions `status` (e.g., `1 -> 2` `ASSIGNED`, `2 -> 5` `SOLVED`, `5 -> 6` `CLOSED`) | HTTP `200` / UI reflects new status | `glpi_tickets.status` updated and verified on `GET` read-back | **BR-03**, `CommonITILObject::isAllowedStatus()` |
| **FR-08** | Self-Service | Ticket exists (`status = 1` or `6`) | Self-Service user attempts to assign ticket or change `status` (`1 -> 2` or `1 -> 5`) via UI or `PATCH` | Access denied (`403`) or assignment/transition stripped/rejected | `glpi_tickets.status` and `glpi_tickets_users` remain unchanged on read-back | **BR-03**, **BR-04**, `Ticket.php:581-595`, `glpi_profiles.ticket_status` |
