# Exit Criteria — GLPI 12.0.2 Assistance / Tickets

At least 3 measurable exit criteria are defined below; **EC-01**, **EC-02**, and **EC-03** are directly tied to the highest-scoring product risks (`PR-01`, `PR-02`, `PR-03`, `PR-05`).

| ID | Criterion | Target Threshold | Linked Risks | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- |
| **EC-01** | White-box statement/branch coverage & MC/DC on selected business logic (`BR-01`–`BR-04`) | **100%** statement & branch coverage of selected team-tested methods (any uncovered lines explicitly justified) + **100%** MC/DC pairs passing | `PR-01`, `PR-02` | PHPUnit + Xdebug coverage report & MC/DC table (`P04`) |
| **EC-02** | Functional, API (EP/3-point BVA), & Role-Access correctness | **100%** of `FR-01`–`FR-08` passing; **0** unresolved Critical/High defects; **>= 4** role access decisions (allowed & denied) passing | `PR-01`, `PR-03`, `PR-05` | API test report + Playwright E2E/role report (`P06`, `P07`) |
| **EC-03** | Performance & Controlled Recovery | **p95 <= 1000 ms** and **unexpected failure rate < 1%** across all 4 k6 runs (1 VU ×2, >=5 VU ×2, >=60s each); **0** duplicate records on recovery retry | `PR-05`, `PR-08` | k6 raw JSON/summary outputs + recovery test log (`P10`) |
| **EC-04** | Quality Gate & Security/Accessibility Hygiene | CI quality gate green (no `continue-on-error` / `|| true`); ZAP passive & dependency audit triaged; Lighthouse/axe before-after documented | `PR-07` | GitHub Actions logs, ZAP/audit/Lighthouse/axe reports (`P08`, `P09`, `P13`) |
