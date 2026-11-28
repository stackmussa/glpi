# Requirements Traceability Matrix — GLPI 12.0.2

**Latest runs (2026-11-28, Linux stack):** unit 16 tests, 35 assertions, all pass ([output](./evidence/rerun-2026-11-28/phpunit-full.txt)); API 6 tests, 4 pass and 2 expected failures for known defects ([output](./evidence/rerun-2026-11-28/api-suite.txt)); Playwright 30 flows and 2 access specs, all pass ([output](./evidence/rerun-2026-11-28/e2e/flows-and-access-through-zap-run.txt)).

**Status meanings:** *Verified* — every part of the requirement has a passing check. *Partial* — some parts are untested or fail. *Not verified* — no test performs the required behaviour.

| Req | Behaviour | Rules | Risks | Unit | API | Playwright | Status and gaps |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| FR-01 | Self-Service creates a ticket | — | PR-04, PR-05 | — | `test_01` | `UC-01 Main`, `Alt-1`, `Exc-1` | **Verified** |
| FR-02 | Priority computed from urgency and impact | BR-01, BR-04 | PR-03 | `testComputePriorityMatrixAndFallback` | — | `UC-02 Main`, `Alt-1` (default impact 3) | **Verified** for urgency 1 and 5 with default impact |
| FR-03 | Out-of-range urgency or impact is rejected or defaulted | BR-01 | PR-03 | — | `test_02` | — | **Partial:** urgency 0 and 6 default to 3 (`DEF-API-01`); invalid impact is not tested |
| FR-04 | Self-Service reads its own ticket | — | PR-04 | — | `test_01` | `UC-02 Main`, `UC-05 Alt-2`, `UC-06 Alt-2` | **Verified** |
| FR-05 | Technician reads the ticket | — | PR-04 | — | `test_01` | `UC-03 Alt-1`, `Alt-2`, `UC-05 Main` | **Verified** |
| FR-06 | Technician assigns a technician | BR-02, BR-04 | PR-01, PR-02 | `testCanAssignToMeTruthTable`, `testCanAssignChecksDeletedClosedAndRight` (permission logic only) | — | ACC-08: assignee field is **disabled** | **Not verified:** no test performs an assignment. The stock Technician profile lacks `ASSIGN`; the requirement or the test profile needs review |
| FR-07 | Technician changes status (`1->2`, `2->5`, `5->6`) | BR-03 | PR-04, PR-06 | `testIsAllowedStatusAndAllowedStatusArray` | `test_01` (`1->2`), `test_04` (`99`, fails: `DEF-API-03`) | `UC-03 Main`, `UC-04 Main`, `Alt-1` | **Partial:** `2->5` and `5->6` are not run end to end; invalid status 99 is accepted |
| FR-08 | Self-Service cannot assign or change status | BR-03, BR-04 | PR-01, PR-06 | `testCanRequesterUpdateItem`, `testIsAllowedStatusAndAllowedStatusArray` | `test_03` (`1->5` refused with HTTP 500: `DEF-API-02`) | `UC-02 Exc-2`, ACC-05 | **Partial:** assignment attempts and closed tickets are not tested; requirement expects 403 |

**Non-use-case coverage:** access control (ACC-01 to ACC-09, PR-01), recovery (`TC-REC-001`, PR-05), performance (`TC-PERF-001`/`002`, PR-08), accessibility (`TC-A11Y-001` to `003`, PR-07), security and dependencies (`TC-SEC-001`/`002`, PR-09, PR-10).

## Coverage

| Measure | Count | Share of 8 |
| :--- | :---: | :---: |
| Requirements with at least one test of the required behaviour | 7 (all but FR-06) | 87.5% |
| Verified | 4 (FR-01, FR-02, FR-04, FR-05) | 50% |
| Partial | 3 (FR-03, FR-07, FR-08) | 37.5% |
| Not verified | 1 (FR-06) | 12.5% |
