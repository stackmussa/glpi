# Team Ownership Matrix (SE3002 — Fall 2026)

## 1. Group Members (3 Members)

| # | Name | Roll Number | Primary Owned Areas (Per Assignment Brief) | Deliverables |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Nisar Ahmad** | `24I-3131` | Static analysis (SonarQube), white-box unit testing (100% stmt/branch of selected logic), CFG & cyclomatic complexity, MCC/MC/DC, mutation testing & custom operators, GitHub Actions CI gates | `tests/team/unit/`, Sonar/CFG/MC-DC/Mutation reports, `.github/workflows/` |
| 2 | **Mussa Raza** | `24I-3022` | OpenAPI 3.x specification, constraint-driven test-data generator (EP & 3-point BVA), API/integration testing, shared-record read-back & idempotency | `openapi/`, `scripts/team/generate_api_data/`, `tests/team/api/` |
| 3 | **Muhammad Zain** | `24I-3126` | Playwright use-case E2E tests (2 use cases/member = 6 total across team), role-based access matrix, usability/accessibility (Lighthouse, axe-core, keyboard + 1 fix), defensive security (OWASP ZAP passive + dependency audit), k6 performance & recovery | `tests/team/e2e/`, `tests/team/accessibility/`, `tests/team/security/`, `performance/k6/`, `tests/team/recovery/` |
| — | **Shared (All 3)** | All | Baseline setup, scope, risk register, test plan, traceability, defect management (GitHub Issues, RCA, Pareto), weekly progress/GQM, completion report, AI-use log | `docs/sqe/*` |

---

## 2. Git Authorship & Verification Summary

- Initial repository setup (`sqe-baseline` `5b02409c08` -> `sqe-work`) and OpenAPI/API work were authored and pushed by **Mussa Raza (`24I-3022`, `stackmussa`)** on `sqe-mussa` (PR `#3`, merged `75e493f43c`) plus CI/licence recovery commits (`9d94a9c670`, `d614a371af`, `59f6fcfdce`).
- White-box unit tests, CFG/MC-DC, custom AST mutators, Infection mutation expansion (`46` tests, `99.48%` MSI), and SonarQube documentation were authored and pushed by **Nisar Ahmad (`24I-3131`)** on `sqe-nisar` (PR `#2`, merged `6b7db50045`).
- Playwright E2E (`30` use-case flows), `15`-check Access Matrix, Accessibility (Lighthouse + axe), OWASP ZAP + dependency audits, k6 performance, and controlled recovery were authored and pushed by **Muhammad Zain (`24I-3126`, `Zain-Shykh`)** on `zain/sqe-final` (PR `#11`, `15/15` passing, merged `f3b3f32cac`). Historical blocked PR `#1` (`zain/review-fixes`, `ad1d9ae4bd`) remains open/unmerged per Git preservation policy.
- Self-reported actual effort hours across `M0`–`M13` total **`57` hours** against **`60.1h` PERT expected** (`SD = 3.06h`) in [ESTIMATION.md](./ESTIMATION.md), alongside verified commit/PR history across all 3 members (`PR #2`, `PR #3`, `PR #11`).
