# Defect Management, RCA, Pareto & GQM Report (P14)

**Note:** Remote GitHub Issues/PRs are not created yet because remote writes require explicit user approval; all genuine defects observed during `P06` and `P10` are logged below as local issue drafts.

---

## 1. Genuine Defect Log

| ID | Summary | Severity | Priority | Status | Triage | Evidence |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| **DEF-API-01** | `POST /Assistance/Ticket` accepts out-of-range `urgency` (`0`, `6`) with HTTP `201` and silently defaults to `3` | Medium | P2 | Open | Validated in `P06` (`test_02`) | `API_TEST_REPORT.md` |
| **DEF-API-02** | `PATCH /Assistance/Ticket/{id}` by `Self-Service` returns HTTP `500` (`Failed to update item(s)`) instead of `403 Forbidden` | Major | P2 | Open | Validated in `P06` (`test_03`) | `API_TEST_REPORT.md` |
| **DEF-API-03** | `PATCH /Assistance/Ticket/{id}` by `Technician` accepts non-existent `status=99` with HTTP `200` and persists `status.id=99` | **Critical** | **P1** | Open | Validated in `P06` (`test_04`) | `API_TEST_REPORT.md` |
| **DEF-API-04** | `POST /Assistance/Ticket` accepts empty/missing required `name` and `content` with HTTP `201` | Major | P2 | Open | Validated in `P06` (`test_06`) | `API_TEST_REPORT.md` |
| **DEF-PERF-01** | `POST /Assistance/Ticket` `p95` latency (`8353–8647 ms`) exceeds `1000 ms` threshold in all 4 k6 runs | Major | P2 | Open | Validated in `P10` (`k6-*.json`) | `PERFORMANCE_AND_RECOVERY.md` |

---

## 2. Root Cause Analysis (2 Major/Critical Defects)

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

## 3. Pareto Analysis (By Category)

| Category | Count | % of Total | Cumulative % |
| :--- | :---: | :---: | :---: |
| **API Input / State Validation (`DEF-API-01, 03, 04`)** | 3 | 60% | 60% |
| **API Authorization Error Handling (`DEF-API-02`)** | 1 | 20% | 80% |
| **Performance / Environment (`DEF-PERF-01`)** | 1 | 20% | 100% |

---

## 4. GQM Metrics (Measured)

- **Defect Density:** `5 defects / 8 functional requirements = 0.625 defects/FR` (scope: `FR-01`–`FR-08`).
- **Requirements Coverage:** `8 / 8` (`100%`) of `FR-01`–`FR-08` have executed unit, API, and/or Playwright tests.
- **Reopen Rate:** `0 / 0` (`N/A` — no defects closed/reopened yet in this initial test cycle).
