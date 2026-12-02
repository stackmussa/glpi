# Test Plan — GLPI 12.0.2 Assistance / Tickets

**Baseline:** GLPI `12.0.2` (`5b02409c08589067f90f6f1c82c274ab5077b173`)  
**Integration Branch:** `sqe-final` (`59f6fcfdce6d9d732d8514fed71f28cbdca16fd3`)

---

## 1. Scope
- **In Scope:** Assistance / Tickets module — **Workflow 1** (Self-Service ticket creation, `FR-01`..`FR-04`) and **Workflow 2** (Technician assignment & status processing, `FR-05`..`FR-08`), covering `BR-01`..`BR-04` and shared `glpi_tickets` / `glpi_tickets_users` records.
- **Out of Scope:** Unrelated GLPI modules (Assets, Inventory, Plugins, Knowledge Base, Billing/Contracts, Keycloak/LDAP).

## 2. Risk-Based Test Approach
- **High/Critical Risks (`L×I >= 12`):** Full white-box unit coverage (100% statement/branch on selected logic + MCC/MC/DC on `BR-02`/`BR-04`), API EP + 3-point BVA + negative/rejection/read-back checks, Playwright role-access & end-to-end checks, and ZAP passive security checks.
- **Medium Risks (`6 <= L×I <= 11`):** Targeted API integration checks, accessibility (Lighthouse + axe-core), and k6 performance + recovery testing.
- **Low Risks (`L×I <= 5`):** Baseline smoke checks and documentation verification.

## 3. Roles & Environment
- **GLPI Test Personas:** `Self-Service` (`id=1`, `helpdesk`, `uid=7`), `Technician` (`id=6`, `central`, `uid=8`), and `Supervisor` (`id=7`, `ASSIGN`, `uid=9`), using synthetic test accounts only.
- **Team Ownership:** Nisar Ahmad (`24I-3131` — White-box/Mutation/CI/Sonar, `UC-01..02`), Mussa Raza (`24I-3022` — OpenAPI/API/Integration, `UC-03..04`), Muhammad Zain (`24I-3126` — Playwright/A11Y/Security/Perf, `UC-05..06`).
- **Environments:** Windows 11 Pro (`Docker glpi-sqe-app` PHP `8.4.28` + `glpi-sqe-db` MariaDB `11.8.9`, `http://127.0.0.1:8080`) + Linux CI/Verification (`Ubuntu 24.04`, `ubuntu-latest`).

## 4. Test Data & Reset Strategy
- Synthetic records only (no real personal/university data).
- Deterministic seed & safe reset scripts scoped to `glpi_sqe` (`scripts/team/seed/seed_sqe.ps1`, `scripts/team/reset/reset_sqe.ps1`).

## 5. Execution Schedule (Completed Milestones)
- **M0–M2 (2026-11-26):** Environment setup, source reconnaissance, test management (`P00`–`P02`).
- **M3–M6 (2026-11-26..2026-11-29):** Harness/seed, unit/MC-DC, OpenAPI/generator, API/Playwright (`P03`–`P07`).
- **M7–M11 (2026-11-26..2026-11-29):** Accessibility, security, k6/recovery, SonarQube, mutation & CI (`P08`–`P13`).
- **M12–M14 (2026-11-29..2026-12-02):** Defect RCA/Pareto/GQM, branch integration (`sqe-final`), `48` clean `1280x800` browser captures + `20` CLI PowerShell slots (`SS-01..SS-68`), & final `FINAL_SUBMISSION_A` package (`P14`–`P18`).

## 6. Entry, Suspension, Resumption & Exit Criteria
- **Entry:** Baseline refs verified; `glpi-sqe-app` and `glpi-sqe-db` healthy; `WORKFLOW_SCOPE.md` frozen; synthetic seed/reset ready.
- **Suspension:** Suspend if DB/app becomes unstable, baseline identity is uncertain, or non-synthetic data appears.
- **Resumption:** Resume only after root cause is fixed and `system:status` + smoke check pass.
- **Exit:** Defined in [EXIT_CRITERIA.md](./EXIT_CRITERIA.md).
