# Final SQE Audit (`A01`–`A37`) — GLPI 12.0.2 (Section A, P16)

**Team:** `1. Nisar Ahmad (24I-3131)`, `2. Mussa Raza (24I-3022)`, `3. Muhammad Zain (24I-3126)` | **Section:** `A`

| ID | Requirement | Status | Evidence & Audit Justification |
| :--- | :--- | :---: | :--- |
| **A01** | Open-source web MIS with UI, HTTP API, DB, testable source | **PASS** | `http://127.0.0.1:8080`, `/api.php/v2.1`, MariaDB `11.8.9` |
| **A02** | Upstream URL, licence, exact commit, Git baseline | **PASS** | [BASELINE.md](./BASELINE.md), `sqe-baseline`, `sqe-baseline-2026-11-26` (`5b02409c08589067f90f6f1c82c274ab5077b173`) |
| **A03** | Two related workflows in one module | **PASS** | [WORKFLOW_SCOPE.md](./WORKFLOW_SCOPE.md) |
| **A04** | >=8 functional requirements (>=3 per workflow) | **PASS** | [REQUIREMENTS.md](./REQUIREMENTS.md) (`FR-01`..`FR-08`) |
| **A05** | 4 business rules (boundary, 2+ Boolean, state change) | **PASS** | [BUSINESS_RULES.md](./BUSINESS_RULES.md) (`BR-01`..`BR-04`) |
| **A06** | 2 roles with different permissions | **PASS** | `Self-Service` (`id=1`) vs `Technician` (`id=6`) |
| **A07** | Shared record changed in WF1 and used in WF2 | **PASS** | `glpi_tickets.id` verified in `P06` & `P07` |
| **A08** | Test basis from docs/source + labelled assumptions | **PASS** | [TEST_BASIS.md](./TEST_BASIS.md) |
| **A09** | Install/start/seed/reset commands | **PASS** | [SETUP.md](./SETUP.md), `seed_sqe.ps1`, `reset_sqe.ps1` |
| **A10** | Team tests separate from upstream | **PASS** | `tests/team/` |
| **A11** | Sonar metrics & hand-calculated complexity | **PASS** | CFG `M=5` ([WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md)) + SonarQube (`16,425` NCLOC, `2,919` complexity, `1` bug, `10` vulns) ([SONARQUBE_REPORT.md](./SONARQUBE_REPORT.md)) |
| **A12** | Test plan | **PASS** | [TEST_PLAN.md](./TEST_PLAN.md) |
| **A13** | Three-point estimates vs actual | **PARTIAL** | [ESTIMATION.md](./ESTIMATION.md) (PERT + milestone status verified; personal human hours marked pending team confirmation) |
| **A14** | >=8 product + >=2 project risks (5x5) | **PASS** | [RISK_REGISTER.md](./RISK_REGISTER.md) |
| **A15** | >=3 measurable exit criteria (>=2 tied to highest risks) | **PASS** | [EXIT_CRITERIA.md](./EXIT_CRITERIA.md) (`EC-01`..`EC-04`) |
| **A16** | Traceability matrix | **PASS** | [TRACEABILITY.md](./TRACEABILITY.md) |
| **A17** | Unit & branch coverage of selected logic (`100%` or justified exclusions) | **PARTIAL** | `TicketBusinessRulesTest.php` (`16/16` pass, `35` assertions) covers `100%` of the 6 isolated pure business-rule methods (`98.72%` Infection MSI); overall `Ticket` + `CommonITILObject` line coverage is `0.51%` (`54/10563`) because DB/`Profile`-coupled methods (`canAssignToUser`, `ownItem`, `canReopen`) are verified at API/E2E level (`P06`/`P07`, documented in `MUTATION_TESTING_REPORT.md`). |
| **A18** | MCC & MC/DC pairs on critical module | **PASS** | [WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md) (`BR-02` 16-row MCC & `N+1=5` MC/DC pairs executed) |
| **A19** | API EP & 3-point BVA + read-back + idempotency | **PASS** | `test_ticket_workflows_api.py` (`Ran 6 tests, OK (expected failures=2)`), [API_TEST_REPORT.md](./API_TEST_REPORT.md) |
| **A20** | OpenAPI spec, generator, 2-constraint change | **PASS** | [OPENAPI_GENERATOR.md](./OPENAPI_GENERATOR.md) |
| **A21** | Playwright use cases (2 per member × 3 members = 6, alt & exc flows) | **PASS** | [USE_CASES.md](./USE_CASES.md) (`UC-01..UC-06`), `ticket-workflows.spec.mjs` (`9/9` pass in `27.8m`, `16` live UI screenshots `#152..#157`) |
| **A22** | Rejected->corrected->success & keyboard test | **PASS** | `UC-01 Exc-1` & `UC-01 Alt-1` passing |
| **A23** | Lighthouse, axe-core, 1 fix before/after | **PASS** | Lighthouse (`72->100`, `WF1: 87`, `WF2: 90`) + `@axe-core` (`WF1: 6`, `WF2: 3`, team fix `5->0`) ([ACCESSIBILITY_REPORT.md](./ACCESSIBILITY_REPORT.md)) |
| **A24** | >=4 role access decisions | **PASS** | `ticket-workflows.spec.mjs` & `USE_CASES.md` (`5` role decisions verified) |
| **A25** | ZAP passive + >=2 controls corroborated | **PASS** | OWASP ZAP `2.17.0` (`367` passive alerts) + server-side/cookie controls ([SECURITY_ASSESSMENT.md](./SECURITY_ASSESSMENT.md)) |
| **A26** | Open-source dependency audit | **PASS** | `composer audit` (10 CVEs) & `npm audit` (13 dev) ([SECURITY_ASSESSMENT.md](./SECURITY_ASSESSMENT.md)) |
| **A27** | k6 (1 VU x2, 5 VU x2, 60s each) | **PASS** | `k6-1vu-run1..5vu-run2.json` ([PERFORMANCE_AND_RECOVERY.md](./PERFORMANCE_AND_RECOVERY.md)) |
| **A28** | Controlled failure & recovery (no duplicates) | **PASS** | `test_recovery_no_duplicate.py` (`1/1` pass) |
| **A29** | Mutation testing & >=2 custom operators | **PASS** | Infection `0.35.12` (`77/78`, `98.72%` MSI, `16` survivors analyzed) + `3/3` custom AST killed ([MUTATION_TESTING_REPORT.md](./MUTATION_TESTING_REPORT.md)) |
| **A30** | GitHub Actions quality gates & PR evidence | **PARTIAL** | `.github/workflows/sqe-quality-gate.yml` PyYAML-valid + local `verify_sqe_gate.php` blocked/pass runs ([CI_QUALITY_GATE.md](./CI_QUALITY_GATE.md)); live remote PR blocked/passing run pending user GitHub push approval |
| **A31** | Defects, 5 Whys/fishbone RCA, Pareto | **PASS** | [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) |
| **A32** | Progress & GQM metrics | **PASS** | [PROGRESS.md](./PROGRESS.md), [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) |
| **A33** | Test completion report & release/hold | **PASS** | [TEST_COMPLETION_REPORT.md](./TEST_COMPLETION_REPORT.md) (`HOLD`) |
| **A34** | Final PDF + ZIP (`Project_24I-3131_24I-3022_24I-3126_A.pdf/.zip`, incl. `.git`) | **PASS** | Generated Section `A` PDF (with `46` embedded screenshots, [SCREENSHOT_REGISTER.md](./evidence/SCREENSHOT_REGISTER.md), [EXECUTION_LOG.md](./evidence/EXECUTION_LOG.md)) & ZIP containing functional shallow `.git/` (`sqe-baseline`, `sqe-work`, `12.0.2`), verified extractable & secret-free |
| **A35** | Individual member commits | **PARTIAL** | [TEAM_OWNERSHIP.md](./TEAM_OWNERSHIP.md) (initial commits recorded under local Git config `Mussa Raza`; Nisar Ahmad & Muhammad Zain individual commits/hours pending team completion) |
| **A36** | Group size 2–3 & ownership | **PASS** | [TEAM_OWNERSHIP.md](./TEAM_OWNERSHIP.md) (`Nisar Ahmad 24I-3131`, `Mussa Raza 24I-3022`, `Muhammad Zain 24I-3126`) |
| **A37** | AI use disclosed & prompts retained | **PASS** | [AI_USE_LOG.md](./AI_USE_LOG.md) |
