# Master SQE Evidence Index — GLPI 12.0.2 (Section A)

This index maps every testing activity (`P00`–`P16`) to its documentation, scripts, raw outputs and the `46` images under `docs/sqe/evidence/screenshots/`. Outputs under `tests/team/results/` are gitignored, so they exist only in the 2026-11-26 submission ZIP. Committed raw outputs are in [`rerun-2026-11-28/`](./rerun-2026-11-28/). For what the images do and do not show, read the note at the top of the [Screenshot Register](./SCREENSHOT_REGISTER.md).

---

## 1. Evidence Management Registers
- **Chronological Execution Log:** [`EXECUTION_LOG.md`](./EXECUTION_LOG.md)
- **Screenshot Register (`46` captures):** [`SCREENSHOT_REGISTER.md`](./SCREENSHOT_REGISTER.md)
- **Final Audit (`A01`–`A37`):** [`../FINAL_AUDIT.md`](../FINAL_AUDIT.md)
- **Test Completion & HOLD Decision:** [`../TEST_COMPLETION_REPORT.md`](../TEST_COMPLETION_REPORT.md)
- **Defect & Risk Linkage (`DEF-API-01..04`, `DEF-PERF-01`, `SA/SEC/A11Y`):** [`../DEFECTS_RCA_GQM.md`](../DEFECTS_RCA_GQM.md)

---

## 2. Activity-by-Activity Artifact & Raw Output Map

| Activity | Test Case IDs | Runnable Script / Config | Raw Execution Output(s) (`tests/team/results/` & `fixtures/`) | Screenshot Folder (`docs/sqe/evidence/screenshots/`) |
| :--- | :--- | :--- | :--- | :--- |
| **Unit & White-Box** | `TC-UNIT-001`..`004` | `tests/team/unit/TicketBusinessRulesTest.php`, `phpunit.team.xml` | `tc-unit-001..004_phpunit.txt`, `unit-coverage.txt`, `unit-clover.xml` | `unit/TC-UNIT-001`..`TC-UNIT-004` (`5` PNGs) |
| **OpenAPI & Generator** | `TC-GEN-001` | `openapi/glpi-tickets-sqe.openapi.yaml`, `scripts/team/generate_api_data/generate_from_openapi.py` | `tests/team/fixtures/generated_api_data.json`, `results/generated_api_data_after_demo.json` | `api/TC-GEN-001` (`1` PNG) |
| **API Testing** | `TC-API-001`..`006` | `tests/team/api/test_ticket_workflows_api.py` | `api_test_run.txt`, `api_test_run_live.txt`, `api_http_trace.json` | `api/TC-API-001`..`TC-API-006` (`6` PNGs) |
| **Cross-WF Integration** | `TC-INT-001` | `glpi-sqe-db` MariaDB query (`scripts/team/reporting/capture_int_rec_axe.py`) | `integration_db_check.txt` | `integration/TC-INT-001` (`1` PNG) |
| **Playwright UI E2E** | `UC-01`..`UC-06` (`30` flows) + `ACC-01`..`09` | `tests/team/e2e/{ticket-workflows,access-matrix}.spec.mjs`, `helpers.mjs` | `rerun-2026-11-28/e2e/` (run logs, `playwright-report.html`), `rerun-2026-11-28/access/` | `playwright/UC-01`..`UC-06` (`16` PNGs, 2026-11-26 suite) |
| **Accessibility** | `TC-A11Y-001`..`003` | `tests/team/accessibility/{run_lighthouse.mjs, a11y-scan.spec.mjs, a11y-fix-verify.spec.mjs, screens.mjs}` | `rerun-2026-11-28/accessibility/` (axe JSON, Lighthouse HTML) | `accessibility/TC-A11Y-001`..`003` (`7` PNGs) |
| **Security & Audits** | `TC-SEC-001`..`002` | Playwright suite through ZAP (commands in `SECURITY_ASSESSMENT.md`), `composer.lock`, `package-lock.json` | `rerun-2026-11-28/security/` | `security/TC-SEC-001`..`002` (`3` PNGs) |
| **Performance (k6)** | `TC-PERF-001`..`002` | `performance/k6/{ticket_create_load.js, run_perf.py}` | `rerun-2026-11-28/performance/` (Linux); Windows summaries in the ZIP | `performance/TC-PERF-001`..`002` (`2` PNGs, Windows) |
| **Failure & Recovery** | `TC-REC-001` | `tests/team/recovery/test_recovery_no_duplicate.py` | `rerun-2026-11-28/recovery.txt` | `recovery/TC-REC-001` (`1` PNG, superseded) |
| **SonarQube** | `TC-SA-001` | `sonar-project.properties` (`glpi-sqe-tickets`) | `sonarqube-metrics.json`, `sonarqube-issues-and-files.json` | `static-analysis/TC-SA-001` (`1` PNG) |
| **Mutation Testing** | `TC-MUT-001`..`002` | `tests/team/infection.json5`, `scripts/team/mutation/{run_infection.sh, run_custom_mutators.php}` | `custom-mutators.json`, `infection-summary.json`, `infection-report.txt`, `infection-survivors-sample.txt` | `mutation/TC-MUT-001`..`002` (`2` PNGs) |
| **CI Quality Gates** | `TC-CI-001` (Local PASS), `TC-CI-002` (Remote PR NOT RUN) | `.github/workflows/sqe-quality-gate.yml`, `scripts/team/ci/verify_sqe_gate.php` | `ci-gate-verification.txt` | `ci/TC-CI-001` (`1` PNG) |

---

## 3. Packaging & Verification Scripts
- [`scripts/team/reporting/build_final_report.mjs`](../../../scripts/team/reporting/build_final_report.mjs) — Builds the consolidated Section A HTML & PDF (`Project_24I-3131_24I-3022_24I-3126_A.pdf`) embedding evidence tables and the images.
- [`scripts/team/reporting/build_submission_zip.ps1`](../../../scripts/team/reporting/build_submission_zip.ps1) — Stages functional shallow `.git` (`--depth=25` with `sqe-baseline`, `sqe-work`, `12.0.2`, `sqe-baseline-2026-11-26`), includes `docs/sqe/evidence/**` & `Project_24I-3131_24I-3022_24I-3126_A.pdf`, excludes secrets/vendor/node_modules, and builds `Project_24I-3131_24I-3022_24I-3126_A.zip`.
