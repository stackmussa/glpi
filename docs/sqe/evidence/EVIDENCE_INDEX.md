# Master SQE Evidence Index — GLPI 12.0.2 (Section A)

This index maps every testing activity (`P00`–`P18`) on `sqe-final` to its documentation, runnable scripts, raw CLI/tool outputs, and visual evidence: **`48` clean `1280×800` browser/Web UI PNGs** in [`docs/sqe/evidence/screenshots/`](./screenshots/) plus **`20` labeled PowerShell CLI execution slots** in [`EVIDENCE_GALLERY.md`](./EVIDENCE_GALLERY.md) (`68` total registered slots `SS-01`..`SS-68`), alongside **`24` preserved rerun PNGs** (`9` in [`rerun-2026-11-28/`](./rerun-2026-11-28/) and `15` in [`rerun-2026-11-29/`](./rerun-2026-11-29/)).

> **Visual Evidence Policy:** Prior 2026-11-26 Pillow-composited overlays (`compose_browser_screenshots.py`, `evidence_capture_lib.py`) were replaced. Every browser screenshot in `screenshots/` is a clean `1280×800` capture showing the test case view only, while the `20` CLI/PowerShell test cases provide dedicated drop-in slots (`[PASTE POWERSHELL SCREENSHOT HERE — TC-XXX]`) in `EVIDENCE_GALLERY.md` and `Project_24I-3131_24I-3022_24I-3126_A.docx`.

---

## 1. Evidence Management Registers
- **Chronological Execution Log:** [`EXECUTION_LOG.md`](./EXECUTION_LOG.md)
- **Screenshot Register (`48` browser PNGs + `20` CLI slots = `68`):** [`SCREENSHOT_REGISTER.md`](./SCREENSHOT_REGISTER.md)
- **Visual Evidence Gallery (`48` PNGs + `20` CLI slots):** [`EVIDENCE_GALLERY.md`](./EVIDENCE_GALLERY.md)
- **Linux Rerun Archives (`9` + `15` PNGs):** [`rerun-2026-11-28/`](./rerun-2026-11-28/) & [`rerun-2026-11-29/README.md`](./rerun-2026-11-29/README.md)
- **Final Audit (`A01`–`A37`):** [`../FINAL_AUDIT.md`](../FINAL_AUDIT.md)
- **Test Completion & HOLD Decision:** [`../TEST_COMPLETION_REPORT.md`](../TEST_COMPLETION_REPORT.md)
- **Defect & Risk Linkage (`DEF-API-01..05`, `DEF-PERF-01`, Issues `#4`–`#10`):** [`../DEFECTS_RCA_GQM.md`](../DEFECTS_RCA_GQM.md)

---

## 2. Activity-by-Activity Artifact & Output Map

| Activity | Test Case IDs | Runnable Script / Config | Raw Execution Output(s) | Visual Captures / Slots (`docs/sqe/evidence/`) |
| :--- | :--- | :--- | :--- | :--- |
| **Unit & White-Box** | `TC-UNIT-001`..`004` | `tests/team/unit/TicketBusinessRulesTest.php`, `phpunit.team.xml` | `phpunit-final.txt`, `unit-coverage.txt`, `unit-path-coverage.txt`, `unit-clover.xml`, `per-method-coverage.txt`, `rerun-2026-11-29/phpunit-full.txt` | PowerShell CLI slots (`SS-33`..`SS-36` in `EVIDENCE_GALLERY.md`) |
| **OpenAPI & Generator** | `TC-GEN-001` | `openapi/glpi-tickets-sqe.openapi.yaml`, `scripts/team/generate_api_data/generate_from_openapi.py` | `tests/team/fixtures/generated_api_data.json`, `results/ci_generated_api_data.json`, `results/generated_api_data_after_demo.json` | PowerShell CLI slot (`SS-39`) |
| **API Testing & Integration** | `test_01`..`test_13`, `TC-API-001`..`006`, `TC-INT-001` | `tests/team/api/test_ticket_workflows_api.py`, `scripts/team/reporting/run_api_live_showcase.py` | `rerun-2026-11-29/api-suite.txt` (`Ran 13 tests, OK expected failures=3`), `results/api-workflows.log`, `results/integration-db-final.txt` | PowerShell CLI slots (`SS-40`..`SS-46`) |
| **Playwright UI E2E** | `UC-01`..`UC-06` (`30` flows) | `tests/team/e2e/ticket-workflows.spec.mjs`, `helpers.mjs`, `scripts/team/reporting/capture_headed_desktop_steps.spec.mjs` | `rerun-2026-11-29/e2e/flows-and-access-through-zap-run.txt`, `playwright-report.html` (`34/34` pass) | `screenshots/playwright/UC-01..UC-06/*.png` (`16` PNGs, `SS-01`..`SS-16`) + `screenshots/playwright/E2E_playwright_34_report.png` (`SS-32`) |
| **Access Control Matrix** | `ACC-01`..`ACC-15` (`15` decisions) | `tests/team/e2e/access-matrix.spec.mjs` | `rerun-2026-11-29/access/access-matrix.json` (`15/15` match) | `screenshots/access/ACC-01..15.png` (`15` PNGs, `SS-17`..`SS-31`) |
| **Accessibility** | `TC-A11Y-001`..`003` | `tests/team/accessibility/{run_lighthouse.mjs, a11y-scan.spec.mjs, a11y-fix-verify.spec.mjs}` | `rerun-2026-11-29/accessibility/{axe-*, lighthouse-*}`, `results/a11y-fix-verify-final.txt` | `screenshots/accessibility/TC-A11Y-*.png` (`9` browser PNGs, `SS-47`..`SS-55`) + CLI slot (`SS-56`) |
| **Security & Audits** | `TC-SEC-001`..`002` | OWASP ZAP `2.17.0` passive proxy + `composer audit --locked` + `npm audit --package-lock-only` | `rerun-2026-11-29/security/*`, `results/composer-audit-final.txt`, `results/npm-audit-final.json` | `screenshots/security/TC-SEC-001_*.png` (`2` browser PNGs, `SS-57`..`SS-58`) + CLI slot (`SS-59`) + `screenshots/access/ACC-01..15.png` |
| **Performance (k6)** | `TC-PERF-001`..`002` | `performance/k6/{ticket_create_load.js, run_perf.py}` | `rerun-2026-11-29/performance/k6-*` (Linux PASS), `results/k6-*` (Windows `DEF-PERF-01`) | PowerShell CLI slots (`SS-60`..`SS-61`) |
| **Failure & Recovery** | `TC-REC-001` | `tests/team/recovery/test_recovery_no_duplicate.py` | `results/recovery-final.txt` (`114.355s` / live `87.355s` Windows OK), `rerun-2026-11-29/recovery.txt` (`4.318s` Linux OK) | PowerShell CLI slot (`SS-62`) |
| **SonarQube (Local + Cloud)** | `TC-SA-001`..`002` | `sonar-project.properties`, SonarCloud `stackmussa_glpi`, local `sonarqube:community` | `tests/team/results/sonarqube-metrics.json`, `sonarqube-issues-and-files.json`, `sonar-canassigntome-isolated.json`, live SonarCloud API | `screenshots/static-analysis/TC-SA-001..002*.png` (`2` browser PNGs, `SS-63`..`SS-64`) |
| **Mutation Testing** | `TC-MUT-001`..`002` | `tests/team/infection.json5`, `scripts/team/mutation/{run_infection.sh, run_custom_mutators.php}` | `custom-mutators-final.txt`, `custom-mutators.json`, `infection-report.txt`, `infection-summary.json`, `infection-survivors-sample.txt` | PowerShell CLI slots (`SS-37`..`SS-38`) |
| **CI Quality Gates** | `TC-CI-001`, `TC-CI-002` | `.github/workflows/sqe-quality-gate.yml`, `scripts/team/ci/verify_sqe_gate.php` | `results/ci-gate-final.txt`, GitHub Actions `Run #13` (`46274537846`), PR `#11`, PR `#1` | CLI slot (`SS-65`) + `screenshots/ci/TC-CI-002_*.png` (`3` browser PNGs, `SS-66`..`SS-68`) |

---

## 3. Packaging & Verification Scripts
- [`scripts/team/reporting/build_final_report.mjs`](../../../scripts/team/reporting/build_final_report.mjs) — Compiles all SQE Markdown docs + `48` browser PNGs + `20` CLI drop-in slots into `SQE_Final_Report.html` and `FINAL_SUBMISSION_A/Project_24I-3131_24I-3022_24I-3126_A.pdf`.
- [`scripts/team/reporting/build_submission_zip.ps1`](../../../scripts/team/reporting/build_submission_zip.ps1) — Stages complete `.git` history (`sqe-baseline`, `sqe-final`, `sqe-mussa`, `sqe-nisar`, `zain/sqe-final`), excludes secrets (`config/oauth.*`, `config/glpicrypt.key`, `config/config_db.php`, `.env.sqe`, `tests/team/.auth`), and builds/verifies `FINAL_SUBMISSION_A/Project_24I-3131_24I-3022_24I-3126_A.zip`.
