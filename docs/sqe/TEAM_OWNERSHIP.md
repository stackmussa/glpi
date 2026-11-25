# Team Ownership Matrix (Provisional 3-Member Structure)

> **Note:** Student names and roll numbers are intentionally left as placeholders (`Member A`, `Member B`, `Member C`) until confirmed by the team. Every member must configure their own Git identity (`git config user.name` / `user.email`) and commit their own work.

| Role / Slot | Primary Owned Areas (Per Assignment Brief) | Deliverables |
| :--- | :--- | :--- |
| **Member A** | Static analysis (SonarQube), white-box unit testing (100% stmt/branch), CFG & cyclomatic complexity, MCC/MC/DC, mutation testing & custom operators, GitHub Actions CI gates | `tests/team/unit/`, Sonar/CFG/MC-DC/Mutation reports, `.github/workflows/` |
| **Member B** | OpenAPI 3.x specification, constraint-driven test-data generator (EP & 3-point BVA), API/integration testing, shared-record read-back & idempotency | `openapi/`, `scripts/team/generate_api_data/`, `tests/team/api/` |
| **Member C** | Playwright use-case E2E tests, role-based access matrix, usability/accessibility (Lighthouse, axe-core, keyboard + 1 fix), defensive security (OWASP ZAP passive + dependency audit), k6 performance & recovery | `tests/team/e2e/`, `tests/team/accessibility/`, `tests/team/security/`, `performance/k6/`, `tests/team/recovery/` |
| **Shared (All)** | Baseline setup, scope, risk register, test plan, traceability, defect management (GitHub Issues, RCA, Pareto), weekly progress/GQM, completion report, AI-use log | `docs/sqe/*` |
