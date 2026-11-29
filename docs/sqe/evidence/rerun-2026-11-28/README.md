# Rerun evidence, 2026-11-28

Raw outputs from one local Linux stack (environment table in [PERFORMANCE_AND_RECOVERY.md](../../PERFORMANCE_AND_RECOVERY.md#3-test-environments)). Application code is unchanged from `sqe-work` `ab47af09e3`; only team test files, scripts and documents differ. ANSI colour codes were removed from text logs, and session cookie values from the ZAP files.

| Path | Produced by |
| :--- | :--- |
| `e2e/original-suite-run.txt` | The unchanged 2026-11-26 Playwright suite, as a baseline (9 passed) |
| `e2e/flows-run.txt` | The new suite run directly (30 passed) |
| `e2e/flows-and-access-through-zap-run.txt`, `e2e/playwright-report.html` | The new suite plus access specs through ZAP (32 passed) |
| `access/` | `access-matrix.spec.mjs` |
| `accessibility/` | `a11y-*.spec.mjs`, `run_lighthouse.mjs` |
| `security/` | ZAP passive scan, `composer audit`, `npm audit`, lockfile package list |
| `performance/` | `performance/k6/run_perf.py` |
| `recovery.txt` | `test_recovery_no_duplicate.py` |
| `phpunit-full.txt` | `phpunit -c tests/team/phpunit.team.xml --testdox` |
| `api-suite.txt` | `tests/team/api/test_ticket_workflows_api.py` |
