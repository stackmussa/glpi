# Requirements Traceability Matrix — GLPI 12.0.2

**Latest runs (2026-11-29, Linux stack, combined branches):** unit 46 tests, 97 assertions, all pass ([output](./evidence/rerun-2026-11-29/phpunit-full.txt)); API 13 tests, 10 pass and 3 expected failures for known defects ([output](./evidence/rerun-2026-11-29/api-suite.txt)); Playwright 30 flows and 4 access specs, all pass ([output](./evidence/rerun-2026-11-29/e2e/flows-and-access-through-zap-run.txt)).

**Status meanings:** *Verified* — every part of the requirement has a passing check. *Partial* — some parts are untested or fail. *Not verified* — no test performs the required behaviour.

| Req | Behaviour | Rules | Risks | Unit | API | Playwright | Status and gaps |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| FR-01 | Self-Service creates a ticket | — | PR-04, PR-05 | — | `test_03` | `UC-01 Main`, `Alt-1`, `Exc-1` | **Verified** |
| FR-02 | Priority computed from urgency and impact | BR-01, BR-04 | PR-03 | `testComputePriorityMatrixAndFallback` | `test_07` (5 and 5 gives 5) | `UC-02 Main`, `Alt-1` (default impact 3) | **Verified** |
| FR-03 | Out-of-range urgency or impact is rejected or defaulted | BR-01 | PR-03 | — | `test_05` (3-point BVA, both fields), `test_13` | — | **Partial:** 0 and 6 default to 3, which the requirement allows, but the API accepts them with HTTP 201 ([`DEF-API-01`](https://github.com/stackmussa/glpi/issues/4)); a non-integer value returns HTTP 500 ([`DEF-API-05`](https://github.com/stackmussa/glpi/issues/8)) |
| FR-04 | Self-Service reads its own ticket | — | PR-04 | — | `test_03` | `UC-02 Main`, `UC-05 Alt-2`, `UC-06 Alt-2` | **Verified** |
| FR-05 | Technician reads the ticket | — | PR-04 | — | `test_03` | `UC-03 Alt-1`, `Alt-2`, `UC-05 Main` | **Verified** |
| FR-06 | Supervisor (Central with `ASSIGN` right) assigns a technician | BR-02, BR-04 | PR-01, PR-02 | `testCanAssignToMeTruthTable`, `testCanAssignToUser`, `testCanAssignChecksDeletedClosedAndRight` | `test_08` (Supervisor assigns and reassigns; Technician gets 403), `test_06` (closed ticket gets 403) | ACC-08 (Technician: disabled), ACC-13 (Supervisor: enabled), ACC-14 (Supervisor assigns) | **Verified:** [REQUIREMENTS.md](./REQUIREMENTS.md) and [WORKFLOW_SCOPE.md](./WORKFLOW_SCOPE.md) aligned with stock GLPI `12.0.2` Supervisor (`523295` with `ASSIGN`) vs Technician (`429063`, `OWN`/`STEAL` only) |
| FR-07 | Technician changes status (`1->2`, `2->5`, `5->6`) | BR-03 | PR-04, PR-06 | `testIsAllowedStatusAndAllowedStatusArray` | `test_06` (`1->2->3->4->5->6`), `test_11` (`99`, expected failure: [`DEF-API-03`](https://github.com/stackmussa/glpi/issues/6)) | `UC-03 Main`, `UC-04 Main`, `Alt-1` | **Partial:** the direct `2->5` step is not run; invalid status 99 is accepted |
| FR-08 | Self-Service cannot assign or change status | BR-03, BR-04 | PR-01, PR-06 | `testCanRequesterUpdateItem`, `testIsAllowedStatusAndAllowedStatusArray` | `test_07` (status change refused: [`DEF-API-02`](https://github.com/stackmussa/glpi/issues/5)), `test_08` (assignment gets 403) | `UC-02 Exc-2`, ACC-05 | **Partial:** closed tickets are not tested for Self-Service; the refused status change returns 500, not 403 |

**Non-use-case coverage:** access control (ACC-01 to ACC-15, PR-01), recovery (`TC-REC-001`, PR-05), performance (`TC-PERF-001`/`002`, PR-08), accessibility (`TC-A11Y-001` to `003`, PR-07), security and dependencies (`TC-SEC-001`/`002`, PR-09, PR-10).

## Coverage

| Measure | Count | Share of 8 |
| :--- | :---: | :---: |
| Requirements with at least one test of the required behaviour | 8 | 100% |
| Verified | 5 (FR-01, FR-02, FR-04, FR-05, FR-06) | 62.5% |
| Partial | 3 (FR-03, FR-07, FR-08) | 37.5% |
| Not verified | 0 | 0% |
