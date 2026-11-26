# Final SQE Audit (`A01`–`A37`) — GLPI 12.0.2 (P16)

| ID | Requirement | Status | Evidence |
| :--- | :--- | :---: | :--- |
| **A01** | Open-source web MIS with UI, HTTP API, DB, testable source | **PASS** | `http://127.0.0.1:8080`, `/api.php/v2.1`, MariaDB `11.8.9` |
| **A02** | Upstream URL, licence, exact commit, Git baseline | **PASS** | [BASELINE.md](./BASELINE.md), `sqe-baseline`, `sqe-baseline-2026-11-26` |
| **A03** | Two related workflows in one module | **PASS** | [WORKFLOW_SCOPE.md](./WORKFLOW_SCOPE.md) |
| **A04** | >=8 functional requirements (>=3 per workflow) | **PASS** | [REQUIREMENTS.md](./REQUIREMENTS.md) (`FR-01`..`FR-08`) |
| **A05** | 4 business rules (boundary, 2+ Boolean, state change) | **PASS** | [BUSINESS_RULES.md](./BUSINESS_RULES.md) (`BR-01`..`BR-04`) |
| **A06** | 2 roles with different permissions | **PASS** | `Self-Service` (`id=1`) vs `Technician` (`id=6`) |
| **A07** | Shared record changed in WF1 and used in WF2 | **PASS** | `glpi_tickets.id` verified in `P06` & `P07` |
| **A08** | Test basis from docs/source + labelled assumptions | **PASS** | [TEST_BASIS.md](./TEST_BASIS.md) |
| **A09** | Install/start/seed/reset commands | **PASS** | [SETUP.md](./SETUP.md), `seed_sqe.ps1`, `reset_sqe.ps1` |
| **A10** | Team tests separate from upstream | **PASS** | `tests/team/` |
| **A11** | Sonar metrics & hand-calculated complexity | **PARTIAL** | CFG `M=5` done; Sonar server **BLOCKED** (`E: 2.76 GB` free) |
| **A12** | Test plan | **PASS** | [TEST_PLAN.md](./TEST_PLAN.md) |
| **A13** | Three-point estimates vs actual | **PARTIAL** | [ESTIMATION.md](./ESTIMATION.md) (actuals TBD by team) |
| **A14** | >=8 product + >=2 project risks (5x5) | **PASS** | [RISK_REGISTER.md](./RISK_REGISTER.md) |
| **A15** | >=3 measurable exit criteria (>=2 tied to highest risks) | **PASS** | [EXIT_CRITERIA.md](./EXIT_CRITERIA.md) |
| **A16** | Traceability matrix | **PASS** | [TRACEABILITY.md](./TRACEABILITY.md) |
| **A17** | Unit & branch coverage of selected logic | **PASS** | `TicketBusinessRulesTest.php` (`16/16` pass) |
| **A18** | MCC & MC/DC pairs on critical module | **PASS** | [WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md) |
| **A19** | API EP & 3-point BVA + read-back + idempotency | **PASS** | `test_ticket_workflows_api.py`, [API_TEST_REPORT.md](./API_TEST_REPORT.md) |
| **A20** | OpenAPI spec, generator, 2-constraint change | **PASS** | [OPENAPI_GENERATOR.md](./OPENAPI_GENERATOR.md) |
| **A21** | Playwright use cases (alt & exc flows) | **PASS** | [USE_CASES.md](./USE_CASES.md), `ticket-workflows.spec.mjs` (`7/7` pass) |
| **A22** | Rejected->corrected->success & keyboard test | **PASS** | `UC-01 Exc-1` & `UC-01 Alt-1` passing |
| **A23** | Lighthouse, axe-core, 1 fix before/after | **PARTIAL** | `@axe-core/playwright` + fix (`5->0`) PASS; Lighthouse CLI not run |
| **A24** | >=4 role access decisions | **PASS** | `ticket-workflows.spec.mjs` (`4` decisions verified) |
| **A25** | ZAP passive + >=2 controls corroborated | **PARTIAL** | Controls & headers verified; ZAP Docker not run |
| **A26** | Open-source dependency audit | **PASS** | `composer audit` (10 CVEs) & `npm audit` (13 dev) |
| **A27** | k6 (1 VU x2, 5 VU x2, 60s each) | **PASS** | `k6-1vu-run1..5vu-run2.json` |
| **A28** | Controlled failure & recovery (no duplicates) | **PASS** | `test_recovery_no_duplicate.py` (`1/1` pass) |
| **A29** | Mutation testing & >=2 custom operators | **BLOCKED** | Operators designed; `infection` not installed |
| **A30** | GitHub Actions quality gates & PR evidence | **PARTIAL** | `.github/workflows/sqe-quality-gate.yml` validated; PR pending push approval |
| **A31** | Defects, 5 Whys/fishbone RCA, Pareto | **PASS** | [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) |
| **A32** | Progress & GQM metrics | **PASS** | [PROGRESS.md](./PROGRESS.md), [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) |
| **A33** | Test completion report & release/hold | **PASS** | [TEST_COMPLETION_REPORT.md](./TEST_COMPLETION_REPORT.md) |
| **A34** | Final PDF + ZIP (`Project_<Rolls>_<Section>.zip`) | **NOT RUN** | Pending team roll numbers & PDF export |
| **A35** | Individual member commits | **PARTIAL** | [TEAM_OWNERSHIP.md](./TEAM_OWNERSHIP.md) |
| **A36** | Group size 2–3 & ownership | **PASS** | [TEAM_OWNERSHIP.md](./TEAM_OWNERSHIP.md) |
| **A37** | AI use disclosed & prompts retained | **PASS** | [AI_USE_LOG.md](./AI_USE_LOG.md), `prompts.txt` |
