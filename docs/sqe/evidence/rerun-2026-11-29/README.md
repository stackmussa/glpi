# Rerun evidence, 2026-11-29

Raw outputs from one local Linux stack (environment table in [PERFORMANCE_AND_RECOVERY.md](../../PERFORMANCE_AND_RECOVERY.md#3-test-environments)), run on `sqe-final` `75e493f43c` plus the changes on `zain/sqe-final` before they were committed. ANSI colour codes were removed from text logs, local directory prefixes were shortened, and session cookie values matching the GLPI cookie pattern were redacted. These are raw tool outputs and Playwright screenshots; no image was composed or edited.

| Path | Produced by |
| :--- | :--- |
| `e2e/flows-and-access-through-zap-run.txt`, `e2e/playwright-report.html` | 30 use case flows and 4 access specs through ZAP (34 passed) |
| `access/` | `access-matrix.spec.mjs` (15 decisions) |
| `accessibility/` | `a11y-*.spec.mjs`, `run_lighthouse.mjs` |
| `security/` | ZAP passive scan, `composer audit`, `npm audit`. `packages-checked.csv` is copied from 2026-11-28 because both lockfiles are unchanged |
| `performance/` | `performance/k6/run_perf.py` |
| `recovery.txt` | `test_recovery_no_duplicate.py` |
| `phpunit-full.txt` | `phpunit -c tests/team/phpunit.team.xml --testdox` |
| `api-suite.txt` | `tests/team/api/test_ticket_workflows_api.py` |
