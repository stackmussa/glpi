# Test Basis — GLPI 12.0.2 (Assistance / Tickets)

This document records the authoritative sources and explicitly labelled assumptions used to define expected behavior for the SQE project.

---

## 1. Verified Repository Sources (`12.0.2` — `5b02409c08589067f90f6f1c82c274ab5077b173`)

| Area | Source Path / Reference | Verified Behavior |
| :--- | :--- | :--- |
| **Ticket Model & Auth** | `src/Ticket.php` (`canAssign`, `canAssignToMe`, `canAssignToUser`, `canCreateItem`, `canUpdateItem`, `canRequesterUpdateItem`, `prepareInputForUpdate`, `prepareInputForAdd`) | Creation, update, requester-update, assignment, and priority recomputation rules |
| **ITIL Base & States** | `src/CommonITILObject.php` (`INCOMING=1`..`CLOSED=6`, `isAllowedStatus`, `getAllowedStatusArray`, `computePriority`, `prepareInputForAdd`) | Status constants, status-transition matrix checks, urgency/impact masks, priority matrix |
| **High-Level REST API** | `src/Glpi/Api/HL/Controller/ITILController.php`, `CoreController.php` | Routes `/api.php/v2.1/Assistance/{itemtype}` (`GET`, `POST`, `PATCH`, `DELETE`), `/api.php/v2.1/token`, `/api.php/v2.1/doc.json`, and `Ticket` schema |
| **Profiles & Rights** | `glpi_profiles`, `glpi_profilerights` in `glpi_sqe` DB | `Self-Service` (`id=1`, `helpdesk`, `ticket=5`, `ticket_status` all `0` for cross-status) vs. `Technician` (`id=6`, `central`, `ticket=429063`, `ticket_status=[]`) |

---

## 2. Explicit Assumptions (To Be Verified Empirically in P03–P07)

1. **OAuth2 Client Setup for HL API:** GLPI `12.0.2` `glpi_oauthclients` table is empty on a fresh install. To authenticate automated API tests against `/api.php/v2.1/token`, we assume we will create a synthetic OAuth2 client in GLPI's Setup → OAuth clients (or seed it in `P03`) for our synthetic Self-Service and Technician test users.
2. **HL API `PATCH` Actor Assignment Payload:** Exact JSON payload shape for assigning a technician via `PATCH /api.php/v2.1/Assistance/Ticket/{id}` (or `/Timeline/...`) will be verified against `/api.php/v2.1/doc.json` in **P05**.
3. **UI Selectors & Validation Messages:** Exact DOM selectors and error messages in GLPI `12.0.2` Twig/Tabler templates will be verified against the running app at `http://127.0.0.1:8080` during **P07**.
