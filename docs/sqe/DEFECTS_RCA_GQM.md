# Defect Management, RCA, Pareto & GQM Report (P14)

**Note:** Remote GitHub Issues/PRs are not created yet because remote writes require explicit user approval; all genuine runtime defects (`P06`, `P10`) and static/security/accessibility findings (`P08`, `P09`, `P11`) are logged below and mapped directly to [RISK_REGISTER.md](./RISK_REGISTER.md).

---

## 1. Genuine Runtime Defect Log (`P06`, `P10`)

| ID | Summary | Severity | Priority | Linked Risk | Root Cause | Proposed Fix | Evidence |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- |
| **DEF-API-01** | `POST /Assistance/Ticket` accepts out-of-range `urgency` (`0`, `6`) with HTTP `201` and silently defaults to `3` | Medium | P2 | `PR-03` | `urgency_mask` falls back to `3` instead of API `400` enum validation | Reject `urgency ∉ [1..5]` at HL schema boundary | `API_TEST_REPORT.md` |
| **DEF-API-02** | `PATCH /Assistance/Ticket/{id}` by `Self-Service` returns HTTP `500` (`Failed to update item(s)`) instead of `403` | Major | P2 | `PR-01`, `PR-06` | Unhandled failed `canUpdateItem()` inside HL update handler | Return HTTP `403 Forbidden` cleanly before persistence | `API_TEST_REPORT.md` |
| **DEF-API-03** | `PATCH /Assistance/Ticket/{id}` by `Technician` accepts non-existent `status=99` with HTTP `200` and persists `status.id=99` | **Critical** | **P1** | `PR-01`, `PR-06` | Missing server-side `isStatusExists()` enforcement in `ITILController` / `prepareInputForUpdate()` | Enforce `CommonITILObject::isStatusExists($status)` and return `400` | `API_TEST_REPORT.md` |
| **DEF-API-04** | `POST /Assistance/Ticket` accepts empty/missing required `name` and `content` with HTTP `201` | Major | P2 | `PR-03`, `PR-04` | Required schema constraints not strictly aborted on `POST` payload | Enforce non-empty `name` & `content` validation in HL API | `API_TEST_REPORT.md` |
| **DEF-PERF-01** | `POST /Assistance/Ticket` `p95` latency (`8353–8647 ms`) exceeds `1000 ms` threshold in all 4 k6 runs | Major | P2 | `PR-08`, `PJ-01` | `APP_ENV=development` profiler + Windows NTFS → WSL2 9p bind-mount I/O overhead | Benchmark in `APP_ENV=production` with container-local cache volume | `PERFORMANCE_AND_RECOVERY.md` |

## 2. Static Analysis, Security & Accessibility Findings Linked to Risks (`P08`, `P09`, `P11`)

| ID | Tool / Source | Finding Summary | Severity / Risk | Linked Risk | Root Cause & Proposed Fix | Evidence |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| **SA-SONAR-01** | SonarQube (`php:S4824`) | Un-unset `foreach (... as &$...)` reference in `src/Glpi/Api/HL/Controller/ITILController.php:2346` (`1` bug) | Critical (Sonar) | `PR-04` | Loop variable reference stays bound after loop; add `unset($ref)` after `foreach` | `SONARQUBE_REPORT.md` |
| **SA-SONAR-02** | SonarQube (`php:S2245`) | `10` weak PRNG calls (`CommonITILObject.php` ×6, `Ticket.php` ×4) | Major (Sonar) | `PR-01` | Legacy `mt_rand`/`rand` usage; audit callers and switch security tokens to `random_int()` | `SONARQUBE_REPORT.md` |
| **SEC-ZAP-01** | OWASP ZAP `2.17.0` + `composer audit` | `1` High JS lib alert (`DOMPurify 3.4.12`), `10` Composer `twig` CVEs (`twig/twig < 3.31.1`), `13` dev `npm` advisories, missing `CSP` / `X-Frame-Options` / `SameSite`, exposed `X-Debug-Token` (`367` total alerts) | High / Medium | `PR-01`, `PR-07` | Upstream vendor versions (`twig`, `TinyMCE/DOMPurify`) + dev-mode Apache/PHP defaults; upgrade `twig` via upstream GLPI patch, enforce Apache `CSP`/`X-Frame-Options`/`nosniff`, disable `APP_ENV=development` profiler & set `expose_php=Off` | `SECURITY_ASSESSMENT.md` |
| **A11Y-GLPI-01** | Lighthouse + `@axe-core` | Upstream `/Form/Render/1` (`6` axe violations, Lighthouse `87`) & `/front/ticket.php` (`3` axe violations, Lighthouse `90`) | Moderate / Serious | `PR-07` | Missing accessible names/contrast/heading order & small tap targets in GLPI templates; resolved in isolated team page (`72->100`, `5->0` axe), proposed upstream Twig template aria/contrast patches | `ACCESSIBILITY_REPORT.md` |

---

## 3. Root Cause Analysis (2 Major/Critical Runtime Defects)

### RCA-01: `DEF-API-03` — HL API Accepts Invalid `status=99`
- **5 Whys:**
  1. Why did `PATCH /Assistance/Ticket/{id}` return `200` for `status=99`? → `ResourceAccessor::updateBySchema()` passed `status=99` to `Ticket::update()`.
  2. Why didn't `ITILController` reject `status=99`? → HL API request validation did not reject out-of-enum integer values before calling `CommonITILObject::prepareInputForUpdate()`.
  3. Why didn't `CommonITILObject::prepareInputForUpdate()` reject `status=99`? → `isAllowedStatus()` is not strictly enforced as a hard abort on API `PATCH` when `ticket_status` is `[]` (Technician) unless checked against `isStatusExists()`.
  4. Why wasn't `isStatusExists()` enforced? → Legacy UI dropdowns restrict options client-side, assuming valid enum values.
  5. **Root Cause:** Missing strict server-side enum/status validation in HL API schema/controller & `prepareInputForUpdate()`.
- **Fishbone Categories:** *Code/Validation* (no strict enum check), *Architecture* (reliance on UI dropdowns), *Testing* (no negative BVA/enum API tests upstream).
- **Corrective Action:** Enforce `CommonITILObject::isStatusExists($input['status'])` in API validation. **Preventive Action:** Add OpenAPI 3-point BVA & invalid-enum tests in CI (`P05`/`P06`).

### RCA-02: `DEF-PERF-01` — High `p95` Latency (`8.35s–8.65s`)
- **5 Whys:**
  1. Why was `p95` 8.35s–8.65s? → Each PHP request took ~5–8s to boot Symfony/GLPI and write to MariaDB.
  2. Why did booting take ~5–8s? → `glpi-sqe-app` runs `glpi-development-env` (`APP_ENV=development` with Symfony profiler) over a Windows NTFS → WSL2 9p bind mount (`E:\S5\SQE\Project\glpi`).
  3. Why is 9p slow? → Cross-OS `stat`/file-read overhead for thousands of PHP files in `vendor/` and `files/_cache/`.
  4. **Root Cause:** Development container configuration + Windows NTFS bind mount I/O overhead.
- **Corrective Action:** Use `APP_ENV=production` / container-local cache volume for load testing. **Preventive Action:** Separate dev bind-mount profiling from production-like performance benchmarking.

---

## 4. Pareto Analysis (Runtime Defects by Category)

| Category | Count | % of Total | Cumulative % |
| :--- | :---: | :---: | :---: |
| **API Input / State Validation (`DEF-API-01, 03, 04`)** | 3 | 60% | 60% |
| **API Authorization Error Handling (`DEF-API-02`)** | 1 | 20% | 80% |
| **Performance / Environment (`DEF-PERF-01`)** | 1 | 20% | 100% |

---

## 5. GQM Metrics (Measured)

- **Runtime Defect Density:** `5 defects / 8 functional requirements = 0.625 defects/FR` (scope: `FR-01`–`FR-08`).
- **Requirements Coverage:** `8 / 8` (`100%`) of `FR-01`–`FR-08` have executed unit, API, and/or Playwright tests.
- **Mutation Adequacy (`P12`):** `98.72%` Covered Code MSI (`77/78` Infection + `3/3` custom AST killed).
- **Reopen Rate:** `0 / 0` (`N/A` — baseline GLPI `12.0.2` frozen unmodified; no upstream defects closed/reopened yet).
