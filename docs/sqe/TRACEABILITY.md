# Requirements Traceability Matrix — GLPI 12.0.2

| Req ID | Workflow | Business Rule(s) | Risk ID(s) | Executed Unit Test (`P04`) | Executed API Test (`P06`) | Executed E2E / Use Case (`P07`) | Latest Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | WF-1 (Create) | — | `PR-04`, `PR-05` | `TicketBusinessRulesTest` (BR coverage) | `test_01` (`POST /Assistance/Ticket` `201`) | `UC-01 Main`, `UC-05 Main` | **Verified** |
| **FR-02** | WF-1 (Create) | `BR-01`, `BR-04` | `PR-03` | `testComputePriorityBoundaryAndFallback` | `test_01`, `test_02` (BVA urgency `1..5`) | `UC-01 Alt-2`, `UC-02 Main/Alt-1` | **Verified** |
| **FR-03** | WF-1 (Create) | `BR-01` | `PR-03` | `testComputePriorityBoundaryAndFallback` | `test_02` (`0,6 -> 201 default=3`), `test_06` (`xfail`) | `UC-01 Exc-1`, `UC-02 Exc-1/2` | **Verified (Upstream `DEF-API-01,04` logged)** |
| **FR-04** | WF-1 (Create) | — | `PR-04` | — | `test_01` (`GET` read-back `id`) | `UC-02 Alt-2`, `UC-06 Alt-1` | **Verified** |
| **FR-05** | WF-2 (Assign/Process) | — | `PR-04` | — | `test_01` (Technician reads WF1 ticket) | `UC-03 Alt-1/2`, `UC-05 Main` | **Verified** |
| **FR-06** | WF-2 (Assign/Process) | `BR-02`, `BR-04` | `PR-01`, `PR-02` | `testCanAssignToMe*` (MC/DC `N+1` pairs + `canAssign`) | `test_01`, `test_05` (Idempotent `PATCH`) | `UC-03 Main`, `UC-05 Main` | **Verified (`98.72%` MSI, `3/3` AST killed)** |
| **FR-07** | WF-2 (Assign/Process) | `BR-03` | `PR-04`, `PR-06` | `testStatusTransitionsAndClosedLock`, `testAllowedStatusArray` | `test_01` (`1->2`), `test_04` (`status=99` `xfail`) | `UC-03 Main`, `UC-04 Main/Alt-1/Alt-2` | **Verified (Critical `DEF-API-03` logged)** |
| **FR-08** | WF-2 (Assign/Process) | `BR-03`, `BR-04` | `PR-01`, `PR-06` | `testCanRequesterUpdateItemAndClosedStatuses`, `testStatusTransitionsAndClosedLock` | `test_03` (`500` on `PATCH`, DB unchanged) | `UC-02 Exc-1`, `UC-03 Exc-1`, `UC-06 Exc-1/2` | **Verified (`DEF-API-02` logged)** |
