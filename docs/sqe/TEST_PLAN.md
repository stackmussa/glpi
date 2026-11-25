# Test Plan — GLPI 12.0.2 Assistance / Tickets

**Baseline:** GLPI `12.0.2` (`5b02409c08589067f90f6f1c82c274ab5077b173`)  
**Branch:** `sqe-work`

---

## 1. Scope
- **In Scope:** Assistance / Tickets module — **Workflow 1** (Self-Service ticket creation, `FR-01`..`FR-04`) and **Workflow 2** (Technician assignment & status processing, `FR-05`..`FR-08`), covering `BR-01`..`BR-04` and shared `glpi_tickets` / `glpi_tickets_users` records.
- **Out of Scope:** Unrelated GLPI modules (Assets, Inventory, Plugins, Knowledge Base, Billing/Contracts, Keycloak/LDAP).

## 2. Risk-Based Test Approach
- **High/Critical Risks (`L×I >= 12`):** Full white-box unit coverage (100% statement/branch on selected logic + MCC/MC/DC on `BR-02`/`BR-04`), API EP + 3-point BVA + negative/rejection/read-back checks, Playwright role-access & end-to-end checks, and ZAP passive security checks.
- **Medium Risks (`6 <= L×I <= 11`):** Targeted API integration checks, accessibility (Lighthouse + axe-core), and k6 performance + recovery testing.
- **Low Risks (`L×I <= 5`):** Baseline smoke checks and documentation verification.

## 3. Roles & Environment
- **Roles:** `Self-Service` (`id=1`, `helpdesk`) and `Technician` (`id=6`, `central`), using synthetic test accounts only.
- **Environment:** Windows 11 Pro, PowerShell 5.1, Docker Desktop (`glpi-sqe-app` PHP `8.4.28` + `glpi-sqe-db` MariaDB `11.8.9`), `http://127.0.0.1:8080`.

## 4. Test Data & Reset Strategy
- Synthetic records only (no real personal/university data).
- Deterministic seed & safe reset scripts scoped to `glpi_sqe` (`scripts/team/seed/`, `scripts/team/reset/`).

## 5. Provisional Schedule (Milestone-Based)
- **M0–M2 (15%):** Environment, source reconnaissance, test management (`P00`–`P02`).
- **M3–M6 (40%):** Harness/seed, unit/MC-DC, OpenAPI/generator, API/Playwright (`P03`–`P07`).
- **M7–M11 (25%):** Accessibility, security, k6/recovery, SonarQube, mutation & CI (`P08`–`P13`).
- **M12–M13 (20%):** Defect RCA/Pareto/GQM, completion report, final package (`P14`–`P16`).

## 6. Entry, Suspension, Resumption & Exit Criteria
- **Entry:** Baseline refs verified; `glpi-sqe-app` and `glpi-sqe-db` healthy; `WORKFLOW_SCOPE.md` frozen; synthetic seed/reset ready.
- **Suspension:** Suspend if DB/app becomes unstable, baseline identity is uncertain, or non-synthetic data appears.
- **Resumption:** Resume only after root cause is fixed and `system:status` + smoke check pass.
- **Exit:** Defined in [EXIT_CRITERIA.md](./EXIT_CRITERIA.md).
