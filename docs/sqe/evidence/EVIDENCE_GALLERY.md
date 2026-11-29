# Visual Test Execution Evidence Gallery — GLPI 12.0.2 (Section A)

These images show the **2026-11-26** runs, including the earlier 9-test Playwright suite. The current suite has one test per flow; its latest evidence is in [rerun-2026-11-29/](./rerun-2026-11-29/). Browser images are captures. Terminal-style images are **rendered from captured or saved text** by script, not terminal screenshots (see the [Screenshot Register](./SCREENSHOT_REGISTER.md)). All have the fixed team banner added above them. Captions marked "Corrected" were changed on 2026-11-28 to match the image.

---

## A. Playwright Browser UI End-to-End Tests (`UC-01`..`UC-06`)

### `UC-01`: Self-Service Ticket Creation & Validation
- **Requirement:** `FR-01`, `FR-03`, `PR-07` | **Owner:** Nisar Ahmad (`24I-3131`)
- **Preconditions:** GLPI `12.0.2` seeded (`sqe_selfservice` `id=7`, Form `id=1` active).
- **Summary & Status:** **`PASS`** — Executed `3` test blocks (`1.8m`, `2.7m`, `2.4m`). Unauthenticated access blocked; empty mandatory `Description *` rejected with `"This field is mandatory"`; valid submit and keyboard Tab+Enter created tickets `#152` and `#153`.
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

#### `UC-01 Exc-2` — Unauthenticated User Blocked
![UC-01_01_unauthenticated-blocked](./screenshots/playwright/UC-01/UC-01_01_unauthenticated-blocked.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-01/UC-01_01_unauthenticated-blocked.png`): Visiting `/front/helpdesk.public.php?create_ticket=1` without session cookies redirects to GLPI login prompt ("Your session has expired. Please log in again.").*

#### `UC-01 Exc-1` — Mandatory Validation Rejected Before Correction
![UC-01_02_empty-submit-validation](./screenshots/playwright/UC-01/UC-01_02_empty-submit-validation.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-01/UC-01_02_empty-submit-validation.png`): Submitting `/Form/Render/1` without mandatory `Description *` blocks submission in place with red error `"This field is mandatory"`.*

#### `UC-01 Main` — Corrected Ticket Creation Confirmation (`#152`)
![UC-01_03_ticket-created-confirmation](./screenshots/playwright/UC-01/UC-01_03_ticket-created-confirmation.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-01/UC-01_03_ticket-created-confirmation.png`): Filling Title and `Description *` creates ticket `#152` (`[SQE-TEST] UC01 Main ...`) and opens `/front/ticket.form.php?id=152` in Self-Service portal.*

#### `UC-01 Alt-1` — Keyboard Focus Traversal & Enter Submission (`#153`)
![UC-01_04_keyboard-submitted](./screenshots/playwright/UC-01/UC-01_04_keyboard-submitted.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-01/UC-01_04_keyboard-submitted.png`): Tabbing across form fields and pressing `Enter` on `Submit` creates ticket `#153` (`[SQE-TEST] UC01 Keyboard ...`).*

---

### `UC-02`: Ticket Urgency/Priority Creation & Self-Service Role Access
- **Requirement:** `FR-02`, `FR-04`, `FR-08` | **Owner:** Nisar Ahmad (`24I-3131`)
- **Preconditions:** Authenticated as `sqe_selfservice` (`id=7`).
- **Summary & Status:** **`PASS`** — Executed `2` test blocks (`5.4m`, `2.0m`). Created Urgency `4`, `5` (`#155`), and `1` (`#156`) tickets; confirmed Helpdesk access allowed (Role Decision 1) and Admin Config `/front/config.form.php` denied (Role Decision 2).
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

![UC-02_01_urgency5-created](./screenshots/playwright/UC-02/UC-02_01_urgency5-created.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-02/UC-02_01_urgency5-created.png`): Submitting `/Form/Render/1` with Urgency `5` (`Very High`) persists ticket `#155`.*

![UC-02_02_helpdesk-portal-allowed](./screenshots/playwright/UC-02/UC-02_02_helpdesk-portal-allowed.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-02/UC-02_02_helpdesk-portal-allowed.png`): Role Decision 1 (`PASS`) — Self-Service user opens `/Helpdesk` portal.*

![UC-02_03_selfservice-config-denied](./screenshots/playwright/UC-02/UC-02_03_selfservice-config-denied.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-02/UC-02_03_selfservice-config-denied.png`): Role Decision 2 (`PASS`) — Self-Service navigating to `/front/config.form.php` is denied ("You don't have permission to perform this action.").*

---

### `UC-03`: Technician Ticket Search, Triage & Status Assignment
- **Requirement:** `FR-05`, `FR-06`, `FR-07` | **Owner:** Mussa Raza (`24I-3022`)
- **Preconditions:** Ticket `#152` created by `sqe_selfservice` in `UC-01`; logged in as `sqe_technician` (`id=8`).
- **Summary & Status:** **`PASS`** (`3.0m`) — Central list `/front/ticket.php` displays WF1 tickets (Role Decision 3); updating `#152` status `1 -> 2` (`Processing (assigned)`) persists across full page reload (Role Decision 4).
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

![UC-03_01_technician-ticket-list](./screenshots/playwright/UC-03/UC-03_01_technician-ticket-list.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-03/UC-03_01_technician-ticket-list.png`): Role Decision 3 (`PASS`) — Technician central ticket list showing `#151..#156` and `[SQE-SEED]` `#2`.*

![UC-03_02_technician-status2-persisted](./screenshots/playwright/UC-03/UC-03_02_technician-status2-persisted.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-03/UC-03_02_technician-status2-persisted.png`): Role Decision 4 (`PASS`) — Ticket `#152` reloaded with `Status: Processing (assigned)` (`2`) persisted.*

---

### `UC-04`: Technician Urgency Adjustment & Pending Transition
- **Requirement:** `FR-07` | **Owner:** Mussa Raza (`24I-3022`)
- **Preconditions:** Ticket `#152` open as `sqe_technician`.
- **Summary & Status:** **`PASS`** (`2.6m`) — Updated `#152` to `Urgency = 4 (High)` and `Status = 4 (Pending)`, reloaded page and verified both persisted.
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

![UC-04_01_urgency4-pending4-persisted](./screenshots/playwright/UC-04/UC-04_01_urgency4-pending4-persisted.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-04/UC-04_01_urgency4-pending4-persisted.png`): Ticket `#152` reloaded showing `Status: Pending` (`4`) and `Urgency: High` (`4`), with metadata `Created by SelfService SQE` / `Last update by Technician SQE`.*

---

### `UC-05`: Cross-Workflow Shared Record Handover
- **Requirement:** `FR-01`, `FR-05`, `FR-07`, `FR-08` | **Owner:** Muhammad Zain (`24I-3126`)
- **Preconditions:** Independent Self-Service and Technician sessions.
- **Summary & Status:** **`PASS`** (`5.3m`) — Self-Service created `#157` (`[SQE-TEST] UC05 Handover`); clearing cookies blocked `/front/ticket.php`; Technician logged in, opened `#157`, updated status to `2` (`Processing`), and verified reload persistence.
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

![UC-05_01_selfservice-handover-created](./screenshots/playwright/UC-05/UC-05_01_selfservice-handover-created.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-05/UC-05_01_selfservice-handover-created.png`): Self-Service created shared handover ticket `#157`.*

![UC-05_02_cleared-session-denied](./screenshots/playwright/UC-05/UC-05_02_cleared-session-denied.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-05/UC-05_02_cleared-session-denied.png`): Session cookie cleared — protected `/front/ticket.php` blocks access and prompts login.*

![UC-05_03_technician-handover-persisted](./screenshots/playwright/UC-05/UC-05_03_technician-handover-persisted.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-05/UC-05_03_technician-handover-persisted.png`): Technician opens exact handover ticket `#157` (`Created by SelfService SQE`) and persists `Status: Processing (assigned)` (`2`).*

---

### `UC-06`: Missing ID, Non-Admin Boundary & Post-Logout Enforcement
- **Requirement:** `FR-05`, `FR-08` | **Owner:** Muhammad Zain (`24I-3126`)
- **Preconditions:** Authenticated as `sqe_technician`, then `/front/logout.php`.
- **Summary & Status:** **`PASS`** (`2.4m`) — Non-existent `id=999999` shows item-not-found error; Technician denied `/front/config.form.php`; after logout `/front/ticket.form.php?id=2` requires re-login.
- **Raw Log:** `tests/team/results/playwright_e2e_run.txt`

![UC-06_01_missing-ticket-999999-error](./screenshots/playwright/UC-06/UC-06_01_missing-ticket-999999-error.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-06/UC-06_01_missing-ticket-999999-error.png`): `/front/ticket.form.php?id=999999` displays `Item not found`.*

![UC-06_02_technician-config-denied](./screenshots/playwright/UC-06/UC-06_02_technician-config-denied.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-06/UC-06_02_technician-config-denied.png`): Non-admin `sqe_technician` denied global config (`/front/config.form.php`).*

![UC-06_03_post-logout-login-prompt](./screenshots/playwright/UC-06/UC-06_03_post-logout-login-prompt.png)
*Caption (`docs/sqe/evidence/screenshots/playwright/UC-06/UC-06_03_post-logout-login-prompt.png`): Corrected — After logout, a direct visit to the ticket shows "Your session has expired" with a "Log in again" link. No login form is visible in the image.*

---

## B. OpenAPI Generator, API & Cross-Workflow Integration (`TC-GEN-001`, `TC-API-001..006`, `TC-INT-001`)

### `TC-GEN-001`: OpenAPI 3.x Spec & Constraint-Driven EP/BVA Generator
- **Requirement:** `P05`, `A20` | **Status:** **`PASS`** | **Raw Output:** `tests/team/fixtures/generated_api_data.json`, `tests/team/results/generated_api_data_after_demo.json`

![TC-GEN-001_01_openapi-generator](./screenshots/api/TC-GEN-001/TC-GEN-001_01_openapi-generator.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-GEN-001/TC-GEN-001_01_openapi-generator.png`): Real generator run outputting 3-point BVA values for `urgency` and documenting 2-constraint regeneration (`urgency.maximum: 5->4`, `name.minLength: 1->5`).*

### `TC-API-001`..`TC-API-006`: HL REST API Suite (`/api.php/v2.1`)
- **Preconditions:** GLPI `12.0.2` running with `enable_hlapi=1` and OAuth2 Password Grant client (`SQE Test Client`); tokens/secrets redacted in capture.
- **Raw Logs:** `tests/team/results/api_test_run_live.txt`, `tests/team/results/api_http_trace.json`

#### `TC-API-001` (`FR-01,02,04,05,07` — **`PASS`**, `73.72s`)
![TC-API-001_01_api-execution-response](./screenshots/api/TC-API-001/TC-API-001_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-001/TC-API-001_01_api-execution-response.png`): Self-Service `POST` returns `201` (`#158`); Technician `PATCH status=2` returns `200`; `GET` read-back confirms `status.id=2`.*

#### `TC-API-002` (`FR-03`, `BR-01` — **`PASS`**, logs **`DEF-API-01`**)
![TC-API-002_01_api-execution-response](./screenshots/api/TC-API-002/TC-API-002_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-002/TC-API-002_01_api-execution-response.png`): 3-point BVA urgencies `0, 1, 2, 4, 5, 6` — out-of-range `0` & `6` returned `201` and defaulted `urgency` to `3` (`DEF-API-01`).*

#### `TC-API-003` (`FR-08`, `BR-03,04` — **`PASS`**, logs **`DEF-API-02`**)
![TC-API-003_01_api-execution-response](./screenshots/api/TC-API-003/TC-API-003_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-003/TC-API-003_01_api-execution-response.png`): Self-Service `PATCH` returned `HTTP 500` instead of `403` (`DEF-API-02`), while `GET` proved DB status stayed `1`.*

#### `TC-API-004` (`BR-03`, `FR-07` — **`FAIL` / Expected Defect `DEF-API-03`**)
![TC-API-004_01_api-execution-response](./screenshots/api/TC-API-004/TC-API-004_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-004/TC-API-004_01_api-execution-response.png`): Genuine failed validation — Technician `PATCH {"status": 99}` returned `HTTP 200` and persisted `status=99` on `#166` (`DEF-API-03` Critical).*

#### `TC-API-005` (`PR-05` — **`PASS`**)
![TC-API-005_01_api-execution-response](./screenshots/api/TC-API-005/TC-API-005_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-005/TC-API-005_01_api-execution-response.png`): Repeated `PATCH {"status": 2}` on `#167` stays idempotent (`status=2`, no duplicate tickets).*

#### `TC-API-006` (`FR-03` — **`FAIL` / Expected Defect `DEF-API-04`**)
![TC-API-006_01_api-execution-response](./screenshots/api/TC-API-006/TC-API-006_01_api-execution-response.png)
*Caption (`docs/sqe/evidence/screenshots/api/TC-API-006/TC-API-006_01_api-execution-response.png`): Genuine failed validation — `POST` without required `name`/`content` returned `HTTP 201` on `#168` (`DEF-API-04` Major).*

### `TC-INT-001`: MariaDB Cross-Workflow Shared Record Persistence
- **Requirement:** `A07`, `PR-04` | **Status:** **`PASS`** | **Raw Log:** `tests/team/results/integration_db_check.txt`

![TC-INT-001_01_shared-db-record](./screenshots/integration/TC-INT-001/TC-INT-001_01_shared-db-record.png)
*Caption (`docs/sqe/evidence/screenshots/integration/TC-INT-001/TC-INT-001_01_shared-db-record.png`): Direct `glpi_sqe` MariaDB query showing UI handover `#157` (`req_uid=7`, `status=2`), API tickets `#158..#169`, and persisted `status=99` on `#166`.*

---

## C. White-Box Unit Tests (`TC-UNIT-001`..`TC-UNIT-004`)

- **Requirement:** `BR-01`..`BR-04`, `EC-01`, `A17`, `A18` | **Raw Logs:** `tests/team/results/tc-unit-001..004_phpunit.txt`, `unit-coverage.txt`, `unit-clover.xml`

![TC-UNIT-001_01_phpunit-execution](./screenshots/unit/TC-UNIT-001/TC-UNIT-001_01_phpunit-execution.png)
*Caption (`docs/sqe/evidence/screenshots/unit/TC-UNIT-001/TC-UNIT-001_01_phpunit-execution.png`): `TC-UNIT-001` (`PASS`, `1 test, 5 assertions`) — `BR-01` `computePriority()` matrix & rounding fallback.*

![TC-UNIT-002_01_phpunit-execution](./screenshots/unit/TC-UNIT-002/TC-UNIT-002_01_phpunit-execution.png)
*Caption (`docs/sqe/evidence/screenshots/unit/TC-UNIT-002/TC-UNIT-002_01_phpunit-execution.png`): Corrected — `OK (6 tests, 6 assertions)` for the `canAssignToMe()` data sets.*

![TC-UNIT-003_01_phpunit-execution](./screenshots/unit/TC-UNIT-003/TC-UNIT-003_01_phpunit-execution.png)
*Caption (`docs/sqe/evidence/screenshots/unit/TC-UNIT-003/TC-UNIT-003_01_phpunit-execution.png`): Corrected — **Not evidence of a pass.** The image shows `No tests executed!` because the filter named tests that do not exist. Corrected result: `OK (1 test, 13 assertions)`.*

![TC-UNIT-004_01_phpunit-execution](./screenshots/unit/TC-UNIT-004/TC-UNIT-004_01_phpunit-execution.png)
*Caption (`docs/sqe/evidence/screenshots/unit/TC-UNIT-004/TC-UNIT-004_01_phpunit-execution.png`): Corrected — **Not evidence of a pass.** The image shows `No tests executed!` because the filter named tests that do not exist. Corrected result: `OK (8 tests, 11 assertions)`.*

![TC-UNIT-004_02_full-suite-coverage](./screenshots/unit/TC-UNIT-004/TC-UNIT-004_02_full-suite-coverage.png)
*Caption (`docs/sqe/evidence/screenshots/unit/TC-UNIT-004/TC-UNIT-004_02_full-suite-coverage.png`): Full suite `OK (16 tests, 35 assertions)` + Xdebug coverage (`0.51%` overall class lines; `100%` of the 6 isolated pure BR methods).*

---

## D. Accessibility (`TC-A11Y-001`..`TC-A11Y-003`)

- **Requirement:** `PR-07`, `A23` | **Status:** **`PASS`** | **Raw Reports:** `tests/team/results/lighthouse-*.{json,html}`, `axe-wf1.json`, `axe-wf2.json`

![TC-A11Y-001_01_lighthouse-wf1](./screenshots/accessibility/TC-A11Y-001/TC-A11Y-001_01_lighthouse-wf1.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-001/TC-A11Y-001_01_lighthouse-wf1.png`): `TC-A11Y-001` — Lighthouse WF1 `/Form/Render/1` (`Accessibility: 87`, `Best Practices: 100`, `SEO: 36`).*

![TC-A11Y-002_01_lighthouse-wf2](./screenshots/accessibility/TC-A11Y-002/TC-A11Y-002_01_lighthouse-wf2.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-002/TC-A11Y-002_01_lighthouse-wf2.png`): `TC-A11Y-002` — Lighthouse WF2 `/front/ticket.php` (`Accessibility: 90`, `Best Practices: 100`, `SEO: 36`).*

![TC-A11Y-003_01_team-before-lh72](./screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_01_team-before-lh72.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_01_team-before-lh72.png`): Team HTML form BEFORE fix — Lighthouse Accessibility `72`.*

![TC-A11Y-003_02_team-after-lh100](./screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_02_team-after-lh100.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_02_team-after-lh100.png`): Team HTML form AFTER fix — Lighthouse Accessibility `100`.*

![TC-A11Y-003_03_team-form-before](./screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_03_team-form-before.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_03_team-form-before.png`): Rendered `team-ticket-form.before.html` in Chromium.*

![TC-A11Y-003_04_team-form-after](./screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_04_team-form-after.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_04_team-form-after.png`): Rendered `team-ticket-form.after.html` with `<main>`, `<label>`, and WCAG AA contrast.*

![TC-A11Y-003_05_axe-before-after-run](./screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_05_axe-before-after-run.png)
*Caption (`docs/sqe/evidence/screenshots/accessibility/TC-A11Y-003/TC-A11Y-003_05_axe-before-after-run.png`): `@axe-core/playwright` run confirming `5 -> 0` violations (`1 passed (3.3s)`) plus WF1 (`6`) & WF2 (`3`) violations.*

---

## E. Security, Performance & Recovery (`TC-SEC-001..002`, `TC-PERF-001..002`, `TC-REC-001`)

![TC-SEC-001_01_zap-summary](./screenshots/security/TC-SEC-001/TC-SEC-001_01_zap-summary.png)
*Caption (`docs/sqe/evidence/screenshots/security/TC-SEC-001/TC-SEC-001_01_zap-summary.png`): `TC-SEC-001` (`PASS`) — OWASP ZAP `2.17.0` Passive Scan summary (`1` High, `4` Medium, `6` Low, `4` Info rules / `367` total instances).*

![TC-SEC-001_02_zap-high-medium-alerts](./screenshots/security/TC-SEC-001/TC-SEC-001_02_zap-high-medium-alerts.png)
*Caption (`docs/sqe/evidence/screenshots/security/TC-SEC-001/TC-SEC-001_02_zap-high-medium-alerts.png`): `TC-SEC-001` — ZAP High/Medium alert list (`DOMPurify 3.4.12`, `Anti-CSRF`, `CSP`, `X-Frame-Options`).*

![TC-SEC-002_01_dependency-audits](./screenshots/security/TC-SEC-002/TC-SEC-002_01_dependency-audits.png)
*Caption (`docs/sqe/evidence/screenshots/security/TC-SEC-002/TC-SEC-002_01_dependency-audits.png`): Corrected — `composer audit --locked` reports `25` advisories in `9` packages (only the first is visible) and `npm audit` reports `13` moderate development advisories.*

![TC-PERF-001_01_k6-1vu-runs](./screenshots/performance/TC-PERF-001/TC-PERF-001_01_k6-1vu-runs.png)
*Caption (`docs/sqe/evidence/screenshots/performance/TC-PERF-001/TC-PERF-001_01_k6-1vu-runs.png`): `TC-PERF-001` (`FAIL` on latency) — k6 `1 VU × 2` runs (`0.00%` fail PASS; `p95 = 8511.96` / `8647.65 ms` > `1000 ms` -> `DEF-PERF-01`).*

![TC-PERF-002_01_k6-5vu-runs](./screenshots/performance/TC-PERF-002/TC-PERF-002_01_k6-5vu-runs.png)
*Caption (`docs/sqe/evidence/screenshots/performance/TC-PERF-002/TC-PERF-002_01_k6-5vu-runs.png`): `TC-PERF-002` (`FAIL` on latency) — k6 `5 VUs × 2` runs (`0.00%` fail PASS; `p95 = 8389.61` / `8353.87 ms` > `1000 ms` -> `DEF-PERF-01`).*

![TC-REC-001_01_recovery-no-duplicate](./screenshots/recovery/TC-REC-001/TC-REC-001_01_recovery-no-duplicate.png)
*Caption (`docs/sqe/evidence/screenshots/recovery/TC-REC-001/TC-REC-001_01_recovery-no-duplicate.png`): Corrected — **Superseded.** The test shown changed status only and did not count tickets; the "0 duplicates" lines were appended by the capture script.*

---

## F. SonarQube, Mutation Testing & CI Quality Gates (`TC-SA-001`, `TC-MUT-001..002`, `TC-CI-001..002`)

![TC-SA-001_01_sonarqube-results](./screenshots/static-analysis/TC-SA-001/TC-SA-001_01_sonarqube-results.png)
*Caption (`docs/sqe/evidence/screenshots/static-analysis/TC-SA-001/TC-SA-001_01_sonarqube-results.png`): `TC-SA-001` (`PASS`) — SonarQube `26.11.0.134175` metrics (`QualityGate: OK`, `16,425` NCLOC, `2,919` complexity, `1` Bug `php:S4824`, `10` Vulns `php:S2245`).*

![TC-MUT-001_01_mutation-custom-and-msi](./screenshots/mutation/TC-MUT-001/TC-MUT-001_01_mutation-custom-and-msi.png)
*Caption (`docs/sqe/evidence/screenshots/mutation/TC-MUT-001/TC-MUT-001_01_mutation-custom-and-msi.png`): `TC-MUT-001` (`PASS`) — `3/3` custom `nikic/php-parser` AST mutators `KILLED` + Infection `77/78` (`98.72%` MSI, 1 equivalent `ceil` survivor).*

![TC-MUT-002_01_surviving-mutants-sample](./screenshots/mutation/TC-MUT-002/TC-MUT-002_01_surviving-mutants-sample.png)
*Caption (`docs/sqe/evidence/screenshots/mutation/TC-MUT-002/TC-MUT-002_01_surviving-mutants-sample.png`): `TC-MUT-002` (`PASS`) — Infection `--with-uncovered` sample (`35` uncovered sibling mutants, `16` analyzed in `MUTATION_TESTING_REPORT.md`).*

![TC-CI-001_01_ci-gate-blocked-and-pass](./screenshots/ci/TC-CI-001/TC-CI-001_01_ci-gate-blocked-and-pass.png)
*Caption (`docs/sqe/evidence/screenshots/ci/TC-CI-001/TC-CI-001_01_ci-gate-blocked-and-pass.png`): `TC-CI-001` (`PASS` local) — Strict thresholds `--max-bugs=0` & `--min-msi=99` fail (`exit 1`); configured policy passes (`exit 0`); YAML valid. Remote GitHub Actions PR (`TC-CI-002`) is **`NOT EXECUTED`** pending push approval.*
