# Requirements Traceability Matrix — GLPI 12.0.2

| Req ID | Workflow | Business Rule(s) | Risk ID(s) | Planned Unit Test (`P04`) | Planned API Test (`P06`) | Planned E2E Test (`P07`) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | WF-1 (Create) | — | `PR-04`, `PR-05` | `TicketCreationTest` | `API-TC-01` | `E2E-UC1-Main` | Planned |
| **FR-02** | WF-1 (Create) | `BR-01`, `BR-04` | `PR-03` | `PriorityComputationTest` | `API-TC-02` | `E2E-UC1-Alt1` | Planned |
| **FR-03** | WF-1 (Create) | `BR-01` | `PR-03` | `UrgencyImpactBoundsTest` | `API-TC-03` (3-pt BVA) | `E2E-UC1-Exc1` | Planned |
| **FR-04** | WF-1 (Create) | — | `PR-04` | — | `API-TC-04` (Read-back) | `E2E-UC1-Post` | Planned |
| **FR-05** | WF-2 (Assign/Process) | — | `PR-04` | — | `API-TC-05` (Cross-WF read) | `E2E-UC2-Main` | Planned |
| **FR-06** | WF-2 (Assign/Process) | `BR-02`, `BR-04` | `PR-01`, `PR-02` | `CanAssignDecisionTest` (MC/DC) | `API-TC-06` | `E2E-UC2-Main` | Planned |
| **FR-07** | WF-2 (Assign/Process) | `BR-03` | `PR-04`, `PR-06` | `StatusTransitionTest` | `API-TC-07` | `E2E-UC2-Alt1` | Planned |
| **FR-08** | WF-2 (Assign/Process) | `BR-03`, `BR-04` | `PR-01`, `PR-06` | `RoleRestrictionTest` | `API-TC-08` (403/Read-back) | `E2E-UC2-Exc1` | Planned |
