# Final SQE Audit (`A01`–`A37`) — GLPI 12.0.2 (Section A, P18)

**Team:** `1. Nisar Ahmad (24I-3131)`, `2. Mussa Raza (24I-3022)`, `3. Muhammad Zain (24I-3126)` | **Section:** `A`  
**Final Integration Branch:** `sqe-final` (`59f6fcfdce6d9d732d8514fed71f28cbdca16fd3`)

| ID | Requirement | Status | Evidence & Audit Justification |
| :--- | :--- | :---: | :--- |
| **A01** | Open-source web MIS with UI, HTTP API, DB, testable source | **PASS** | `http://127.0.0.1:8080`, `/api.php/v2.1`, MariaDB `11.8.9` (`glpi_sqe`) |
| **A02** | Upstream URL, licence, exact commit, Git baseline | **PASS** | [BASELINE.md](./BASELINE.md), `sqe-baseline` & `sqe-baseline-2026-11-26` (`5b02409c08589067f90f6f1c82c274ab5077b173`), integration branch `sqe-final` |
| **A03** | Two related workflows in one module | **PASS** | [WORKFLOW_SCOPE.md](./WORKFLOW_SCOPE.md) (WF-1 Ticket Creation + WF-2 Assignment & Processing) |
| **A04** | `>=8` functional requirements (`>=3` per workflow) | **PASS** | [REQUIREMENTS.md](./REQUIREMENTS.md) (`FR-01`..`FR-08`, aligned `FR-06` Supervisor `ASSIGN`) |
| **A05** | `4` business rules (boundary, 2+ Boolean, state change) | **PASS** | [BUSINESS_RULES.md](./BUSINESS_RULES.md) (`BR-01`..`BR-04`) |
| **A06** | `2` roles with different permissions (+ Supervisor `ASSIGN` distinction) | **PASS** | `Self-Service` (`id=1`, `rights=5`) vs `Technician` (`id=6`, `rights=429063`) & `Supervisor` (`id=7`, `rights=523295`) |
| **A07** | Shared record changed in WF1 and used in WF2 | **PASS** | `glpi_tickets.id` created in WF1 & read/updated in WF2 across API (`test_03`) & Playwright (`UC-05`) |
| **A08** | Test basis from docs/source + labelled assumptions | **PASS** | [TEST_BASIS.md](./TEST_BASIS.md) |
| **A09** | Install/start/seed/reset commands | **PASS** | [SETUP.md](./SETUP.md), `seed_sqe.php/.ps1`, `reset_sqe.php/.ps1` |
| **A10** | Team tests separate from upstream | **PASS** | Isolated in `tests/team/`, `scripts/team/`, `openapi/`, `performance/`; zero upstream `src/` business-logic edits |
| **A11** | Sonar metrics & hand-calculated complexity | **PASS** | CFG `M=5` & `M=7` ([WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md)) + SonarCloud [`stackmussa_glpi`](https://sonarcloud.io/project/overview?id=stackmussa_glpi) (`sqe-final` `OK`), local `16,425` NCLOC / `2,919` complexity, and isolated `canAssignToMe()` scan (`complexity=4`, `cognitive=3`, `sonar-canassigntome-isolated.json`) ([SONARQUBE_REPORT.md](./SONARQUBE_REPORT.md)) |
| **A12** | Test plan | **PASS** | [TEST_PLAN.md](./TEST_PLAN.md) |
| **A13** | Three-point estimates vs actual | **PASS** | [ESTIMATION.md](./ESTIMATION.md) (`57h` self-reported actual vs `60.1h` PERT expected across `M0`–`M13`) |
| **A14** | `>=8` product + `>=2` project risks (`5x5`) | **PASS** | [RISK_REGISTER.md](./RISK_REGISTER.md) (`10` product + `2` project risks + residual risk evaluations) |
| **A15** | `>=3` measurable exit criteria (`>=2` tied to highest risks) | **PASS** | [EXIT_CRITERIA.md](./EXIT_CRITERIA.md) (`EC-01`..`EC-04`) |
| **A16** | Traceability matrix | **PASS** | [TRACEABILITY.md](./TRACEABILITY.md) (`8/8` covered: `5` Verified, `3` Partial) |
| **A17** | Unit & branch coverage of selected logic (`100%` or justified exclusions) | **PASS (Selected Logic)** | `TicketBusinessRulesTest.php` (`46/46` pass, `97` assertions) achieves `100%` line coverage across `21` targeted business-rule methods + Xdebug `--path-coverage` (`112/5,403` branches, `57/184,031` paths, `124/10,563` lines in `unit-path-coverage.txt`; UI/DB layers covered in `P06`/`P07`) |
| **A18** | MCC & MC/DC pairs on critical module | **PASS** | [WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md) (`BR-02` 16-row MCC & `N+1=5` MC/DC pairs + `BR-04`) |
| **A19** | API EP & 3-point BVA + read-back + idempotency | **PASS** | `test_ticket_workflows_api.py` (`13` tests, `10` pass + `3` `@expectedFailure` `DEF-API-03,04,05`), [API_TEST_REPORT.md](./API_TEST_REPORT.md) |
| **A20** | OpenAPI spec, generator, 2-constraint change | **PASS** | [OPENAPI_GENERATOR.md](./OPENAPI_GENERATOR.md) (`5` schemas, `generate_from_openapi.py`, 2-constraint regeneration verified in CLI & CI) |
| **A21** | Playwright use cases (`2` per member x `3` members = `6`, alt & exc flows) | **PASS** | [USE_CASES.md](./USE_CASES.md) (`UC-01..UC-06`, **`30/30` one-per-flow Playwright tests pass** in [`playwright-report.html`](./evidence/rerun-2026-11-29/e2e/playwright-report.html)) |
| **A22** | Rejected->corrected->success & keyboard test | **PASS** | `UC-01 Exc-1` & `UC-01 Alt-1` passing in Playwright |
| **A23** | Lighthouse, axe-core, 1 fix before/after | **PASS** | 5-screen GLPI Lighthouse (`73`–`96`) & `@axe-core` (`20` rule-screen violations) + isolated team form `72->100` & `5->0` (`a11y-fix-verify` live `4.5s`) ([ACCESSIBILITY_REPORT.md](./ACCESSIBILITY_REPORT.md)) |
| **A24** | `>=4` role access decisions | **PASS** | `access-matrix.spec.mjs` verifying **`15/15` role access decisions** (`ACC-01`..`ACC-15` across Self-Service, Technician, Supervisor, Unauthenticated) + `15` clean `1280×800` screenshots (`SS-17`..`SS-31`) |
| **A25** | ZAP passive + `>=2` controls corroborated | **PASS** | OWASP ZAP `2.17.0` passive walkthrough (`2,400` instances / `17` rules) + role/CSRF/session-cookie corroboration ([SECURITY_ASSESSMENT.md](./SECURITY_ASSESSMENT.md)) |
| **A26** | Open-source dependency audit | **PASS** | `composer audit --locked` (`25` advisories in `9` pkgs) & `npm audit --package-lock-only` (`13` dev advisories) re-verified `2026-11-29` |
| **A27** | k6 (`1 VU x2`, `5 VU x2`, `60s` each) | **PASS** | Linux `4/4` PASS (`331–638 ms`, `0%` fail) + Windows `4/4` `8354–8648 ms` `DEF-PERF-01` ([PERFORMANCE_AND_RECOVERY.md](./PERFORMANCE_AND_RECOVERY.md)) |
| **A28** | Controlled failure & recovery (no duplicates) | **PASS** | `test_recovery_no_duplicate.py` (`1/1` PASS: creates & updates after `503` fault, counts `matching_tickets=1`, `0` duplicates; verified on Windows `114.355s` + Linux `4.318s`) |
| **A29** | Mutation testing & `>=2` custom operators | **PASS** | Infection `0.35.12` (`172/173` = **`99.42%` CI MSI** / `192/193` = **`99.48%`** 19-method MSI, `16` uncovered `canViewItem` mutants analyzed) + **`4/4` custom AST mutators KILLED** ([MUTATION_TESTING_REPORT.md](./MUTATION_TESTING_REPORT.md)) |
| **A30** | GitHub Actions quality gates & PR evidence | **PASS** | `SQE Quality Gate` [`Run #13`](https://github.com/stackmussa/glpi/actions/runs/46274537846) (`3/3` green), merged PR `#11` (`15/15` checks), local `verify_sqe_gate.php` (`TEST A/B exit 1`, `TEST C exit 0`), and historical blocked PR `#1` (`9/12`) preserved ([CI_QUALITY_GATE.md](./CI_QUALITY_GATE.md)) |
| **A31** | Defects, 5 Whys/fishbone RCA, Pareto | **PASS** | [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) (`DEF-API-01..05`, `DEF-PERF-01`, `SA-SONAR-01` logged in GitHub Issues `#4`–`#10` with severity, priority & triage) |
| **A32** | Progress & GQM metrics | **PASS** | [PROGRESS.md](./PROGRESS.md) (including Weekly Progress Report & Control Actions), [DEFECTS_RCA_GQM.md](./DEFECTS_RCA_GQM.md) |
| **A33** | Test completion report & release/hold | **PASS** | [TEST_COMPLETION_REPORT.md](./TEST_COMPLETION_REPORT.md) (**`HOLD`** — justified against `EC-01..EC-04`) |
| **A34** | Final PDF + ZIP (`Project_24I-3131_24I-3022_24I-3126_A.pdf/.zip`, incl. `.git`) | **PASS** | Consolidated Section `A` PDF/DOCX (`48` clean `1280×800` browser captures + `20` labeled PowerShell execution slots) & secret-free ZIP containing full `.git/` history (`sqe-baseline`, `sqe-final`, `sqe-mussa`, `sqe-nisar`, `zain/sqe-final`) in `E:\S5\SQE\Project\FINAL_SUBMISSION_A\` |
| **A35** | Individual member commits | **PASS** | Verified GitHub PRs/branches by all 3 members: **Nisar Ahmad** (`sqe-nisar`, PR #2), **Mussa Raza** (`sqe-mussa`, PR #3 + `sqe-final` CI/integration), **Muhammad Zain** (`zain/sqe-final`, PR #11) |
| **A36** | Group size `2–3` & ownership | **PASS** | [TEAM_OWNERSHIP.md](./TEAM_OWNERSHIP.md) (`24I-3131`, `24I-3022`, `24I-3126`) |
| **A37** | AI use disclosed & prompts retained | **PASS** | [AI_USE_LOG.md](./AI_USE_LOG.md) (updated through `2026-12-02` + tracked `prompts.txt`) |
