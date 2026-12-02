# API & Integration Test Report — GLPI 12.0.2 (P06)

**Test Suite:** [test_ticket_workflows_api.py](../../tests/team/api/test_ticket_workflows_api.py)  
**OpenAPI Spec:** [glpi-tickets-sqe.openapi.yaml](../../openapi/glpi-tickets-sqe.openapi.yaml)  
**Data Source:** [generated_api_data.json](../../tests/team/fixtures/generated_api_data.json)  
**Target Endpoint:** `http://127.0.0.1:8080/api.php/v2.1`  
**Execution Result:** `Ran 13 tests in 847.727s — OK (expected failures=3)` (see [api-workflows.log](../../tests/team/results/api-workflows.log))

## 1. Test Personas & Seed Roles

| Persona | Username | User ID | GLPI Profile (ID) | Key Rights Verified |
|---|---|---|---|---|
| Self-Service | `sqe_selfservice` | `7` | Self-Service (`1`) | Own-ticket create/read; blocked on foreign tickets (`404`), status updates (`403/500`), `/TeamMember` (`403`) |
| Technician | `sqe_technician` | `8` | Technician (`6`) | Ticket read, status updates `1->2->3->4->5->6`; lacks `ASSIGN`/`CHANGEPRIORITY` (`403` on `/TeamMember`, auto priority recompute) |
| Supervisor | `sqe_supervisor` | `9` | Supervisor (`7`) | Full assign/reassign via `/TeamMember` (`201`/`200`), explicit priority override (`CHANGEPRIORITY`) |

## 2. Test Coverage Summary (EP, 3-Point BVA, Decision Table & State Matrix)

| Test Case | Technique / Scope | Observed Outcome | Status |
|---|---|---|---|
| `test_01_auth_token_equivalence_partitions` | `TokenRequest` EP (`password`, `username`, `client_secret`, `grant_type`, empty/null/missing) | Valid returns `200` + `access_token`; all 6 invalid EPs return `400`/`401` with no token | **PASS** |
| `test_02_unauthenticated_and_invalid_token_rejected` | Missing header, `Bearer `, `Bearer invalid.jwt.token` on `GET`/`POST` | Missing header returns `401`; malformed/empty Bearer returns `400 ERROR_INVALID_PARAMETER` | **PASS** |
| `test_03_workflow1_create_and_workflow2_shared_read_update` | E2E API WF1 create -> WF2 shared read & `status=2` update | Same ticket ID persisted across Self-Service & Technician | **PASS** |
| `test_04_ticket_create_name_content_ep_and_3pt_bva` | `name` (`1,2,254,255,256`), `content` (`1,2,3999,4000`), scalar coercion (`12345`), malformed JSON | Valid BVA persisted (`256` silently truncated to DB `255`); malformed JSON rejected `400 Invalid JSON body` | **PASS** |
| `test_05_urgency_and_impact_3pt_bva_and_ep` | 3-pt BVA (`0,1,2,4,5,6`) for `urgency` and `impact` | `1,2,4,5` persisted exact value; `0` and `6` accepted (`201`) and clamped to `3` (`DEF-API-01`) | **PASS** |
| `test_06_full_state_transitions_and_closed_assignment_lock` | State chain `1->2->3->4->5->6` + closed lock (`BR-03`) | All valid transitions persist `200`; `CLOSED (6)` blocks `/TeamMember` with `403` | **PASS** |
| `test_07_decision_table_priority_and_role_permissions` | Decision Table (`BR-01`, `BR-04`, role matrix, foreign isolation) | Tech `PATCH priority=1` recomputed (`round((4+2)/2)=3`); Sup `priority=1` honored; Self-Service blocked on `status=5` & foreign ticket (`404`) | **PASS** |
| `test_08_technician_assignment_and_reassignment` | `FR-06/FR-08`, `BR-02` `/TeamMember` | Self-Service & Technician denied `403`; Supervisor assigns `sqe_technician` (`201`), verifies `user.id=8`, deletes (`200`), reassigns `sqe_supervisor` (`201`, `user.id=9`) | **PASS** |
| `test_09_path_id_bva_and_exception_handling` | Path `{id}` (`0`, `-1`, `999999999`, `"abc"`) on `GET`/`PATCH` | All invalid/missing IDs rejected cleanly with `400`/`404` | **PASS** |
| `test_10_idempotency_and_duplicate_request_behavior` | Repeated `GET`/`PATCH` & duplicate `POST` | `GET`/`PATCH` remain idempotent at status `2`; duplicate `POST` issues distinct ticket IDs | **PASS** |
| `test_11_invalid_status_transition_rejected_and_unchanged` | `BR-03` invalid `status=99` | GLPI returns `HTTP 200` and mutates status to `99` (`DEF-API-03`) | **XFAIL (DEF-API-03)** |
| `test_12_missing_required_fields_rejected` | Missing, empty `""`, and `null` `name`/`content` | GLPI returns `HTTP 201` creating blank/auto-titled tickets (`DEF-API-04`) | **XFAIL (DEF-API-04)** |
| `test_13_wrong_type_urgency_impact_crashes_500` | String `"not-an-int"` for `urgency`/`impact` | GLPI returns unhandled `HTTP 500` instead of `400`/`422` (`DEF-API-05`) | **XFAIL (DEF-API-05)** |

## 3. Defects Confirmed on GLPI 12.0.2 High-Level API (`/api.php/v2.1`)

| Defect ID | Endpoint | Input / Condition | Expected | Actual Observed in GLPI 12.0.2 |
|---|---|---|---|---|
| **DEF-API-01** | `POST /Assistance/Ticket` | `urgency=0/6` or `impact=0/6` | HTTP `400` validation error | Accepts HTTP `201` and silently clamps field to `3` |
| **DEF-API-02** | `PATCH /Assistance/Ticket/{id}` | Self-Service attempts `status=5` | HTTP `403` Forbidden | Returns HTTP `500` (does not persist status `5`, remains `1`) |
| **DEF-API-03** | `PATCH /Assistance/Ticket/{id}` | Technician sets invalid `status=99` | HTTP `400` / `422` validation error | Returns HTTP `200` and persists invalid `status=99` in DB |
| **DEF-API-04** | `POST /Assistance/Ticket` | Missing, `""`, or `null` `name`/`content` | HTTP `400` validation error | Returns HTTP `201` (stores blank content or auto-generated 19-char title) |
| **DEF-API-05** | `POST /Assistance/Ticket` | Non-integer string `"not-an-int"` for `urgency` or `impact` | HTTP `400` / `422` type error | Returns unhandled `HTTP 500` Internal Server Error |

---

## 4. API Coverage Criteria & State-Transition Summary

### 4.1 OpenAPI Coverage Summary (`openapi/glpi-tickets-sqe.openapi.yaml`)

| Coverage Criterion | Target Scope | Covered | Coverage % | Evidence |
| :--- | :---: | :---: | :---: | :--- |
| **API Paths** | `/token`, `/Assistance/Ticket`, `/Assistance/Ticket/{id}`, `/Assistance/Ticket/{id}/TeamMember` | `4 / 4` | **100.0%** | `test_01`–`test_13` |
| **HTTP Operations** | `POST /token`, `POST /Ticket`, `GET /Ticket/{id}`, `PATCH /Ticket/{id}`, `GET/POST/DELETE /TeamMember` | `7 / 7` | **100.0%** | `test_01`–`test_13` (`17` GET, `15` POST, `9` PATCH, `1` DELETE) |
| **Input Schemas & Path Params** | `TokenRequest`, `TicketCreate`, `TicketUpdate`, `TeamMemberAssign`, `Path {id}` | `5 / 5` | **100.0%** | `generated_api_data.json` + EP/3-pt BVA |
| **Declared Status Classes** | `200`, `201`, `400`, `401`, `403`, `404` (+ observed `500` defects) | `6 / 6` | **100.0%** | `test_01`–`test_13` (`DEF-API-02,05` expose `500`) |

### 4.2 Per-State Transition Coverage (`BR-03`, States `1`–`6`)

| State (`ID`) | Allowed Transition Tested | Disallowed / Restricted Operation Tested | Observed Result |
| :--- | :--- | :--- | :--- |
| **New (`1`)** | `1 -> 2` (`test_03`, `test_06`) | Self-Service `PATCH status=5` (`test_07`); invalid `status=99` (`test_11`); Tech `/TeamMember` (`test_08`) | Self-Service blocked (`500` `DEF-API-02`), Tech `/TeamMember` `403`; `status=99` accepted (`200` `DEF-API-03`) |
| **Processing (Assigned) (`2`)** | `2 -> 3` (`test_06`), repeated `PATCH 2` (`test_10`) | Self-Service `/TeamMember` (`test_08`) & foreign read (`test_07`) | Denied `403` / `404` as expected; repeated `PATCH` idempotent (`200`) |
| **Processing (Planned) (`3`)** | `3 -> 4` (`test_06`) | Stock GLPI Technician matrix permits valid status jumps; invalid `status=99` rejected only by spec | `3 -> 4` persisted `200` |
| **Pending (`4`)** | `4 -> 5` (`test_06`) | Stock GLPI Technician matrix permits valid status jumps; non-integer payload rejected (`DEF-API-05`) | `4 -> 5` persisted `200` |
| **Solved (`5`)** | `5 -> 6` (`test_06`) | Self-Service `canRequesterUpdateItem()` blocked on `SOLVED` (`BR-04` unit + `ACC-05` UI) | `5 -> 6` persisted `200`; requester edit blocked |
| **Closed (`6`)** | Terminal state reached (`test_06`) | Supervisor `POST /TeamMember` on `CLOSED` ticket (`test_06`, `BR-02`/`BR-03`) | Denied **`403`** (`Ticket::canAssign()` lock verified) |
