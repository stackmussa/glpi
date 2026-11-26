# SonarQube Static Analysis Report — GLPI 12.0.2 Assistance / Tickets (P11)

**Engine:** SonarQube Community Build (`sonarqube:community` `26.11.0.134175`) + SonarScanner CLI (`sonarsource/sonar-scanner-cli` `8.5.0.16571`)  
**Project Config:** [`sonar-project.properties`](../../sonar-project.properties) (`sonar.projectKey=glpi-sqe-tickets`)  
**Coverage Input:** `tests/team/results/unit-clover.xml` (`16` unit tests, `35` assertions)  
**Raw Evidence:** `tests/team/results/sonarqube-metrics.json`, `tests/team/results/sonarqube-issues-and-files.json`

---

## 1. Analyzed SQE Scope Metrics

Scoped to the three core Assistance/Ticket files plus our SQE unit test file (`sonar.sources=src/Ticket.php,src/CommonITILObject.php,src/Glpi/Api/HL/Controller/ITILController.php`):

| Scope / File | `ncloc` | Cyclomatic Complexity | Cognitive Complexity | Duplicated Lines % | Coverage % | Bugs | Vulnerabilities | Code Smells |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Project Total (`src`)** | `16,425` | `2,919` | `4,186` | `6.9%` | `0.6%` | `1` | `10` | `0` |
| [`src/CommonITILObject.php`](../../src/CommonITILObject.php) | `8,600` | `1,848` | `2,779` | `8.5%` | `0.5%` | `0` | `6` | `0` |
| [`src/Ticket.php`](../../src/Ticket.php) | `5,131` | `884` | `1,198` | `3.2%` | `0.8%` | `0` | `4` | `0` |
| [`src/Glpi/Api/HL/Controller/ITILController.php`](../../src/Glpi/Api/HL/Controller/ITILController.php) | `2,694` | `187` | `209` | `8.9%` | `0.0%` | `1` | `0` | `0` |
| [`tests/team/unit/TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php) | — | — | `0` | `0.0%` | — | `0` | `0` | `0` |

- **SonarQube Ratings (Project):** `alert_status = OK` (default Quality Gate; see CI tightening in [CI_QUALITY_GATE.md](./CI_QUALITY_GATE.md)), `reliability_rating = 4.0` (D), `security_rating = 3.0` (C), `sqale_rating = 1.0` (A), `security_hotspots = 0`, `line_coverage = 0.6%`.

---

## 2. Reported Issues (`11` Total)

| Severity | Type | Rule | File & Line(s) | Description / Remediation Note |
| :---: | :---: | :---: | :--- | :--- |
| **CRITICAL** | `BUG` | `php:S4824` | `src/Glpi/Api/HL/Controller/ITILController.php:2346` | Referenced loop variable (`foreach (... as &$...)`) not `unset()` after loop (`pitfall`). Unsetting the reference prevents accidental mutation on subsequent variable reuse. |
| **MAJOR** | `VULNERABILITY` | `php:S2245` | `src/CommonITILObject.php` lines `6615, 7061, 7531, 11004, 11124, 11577` | Weak pseudorandom number generator (`cwe`, `cryptography`). Verify non-security context or replace with `random_int()` / `random_bytes()` if tokens/IDs are security-sensitive. |
| **MAJOR** | `VULNERABILITY` | `php:S2245` | `src/Ticket.php` lines `2171, 2222, 4514, 4899` | Same rule `php:S2245` in legacy/inherited Ticket routines. |

*Note on custom test quality:* `tests/team/unit/TicketBusinessRulesTest.php` reported `0` bugs, `0` vulnerabilities, `0` code smells, `0.0%` duplication, and `0` cognitive complexity.

---

## 3. Complexity Comparison: SonarQube vs Hand-Calculated CFG

In [WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md), we manually built the Control Flow Graph for `Ticket::canAssignToMe()` (`src/Ticket.php:174-185`):
- **Nodes (`N`):** `9`, **Edges (`E`):** `12`, **Connected Components (`P`):** `1`
- **Hand-Calculated Cyclomatic Complexity:** `M = E - N + 2P = 12 - 9 + 2(1) = 5` (equivalently `D + 1 = 4 + 1 = 5` from `isDeletedOrClosed()`, `STEAL`, `OWN`, and `countUsers == 0`).

**Comparison with SonarQube Metrics:**
1. **Granularity Difference:** SonarQube Community Build reports file-level aggregate **Cyclomatic Complexity = `884`** (and **Cognitive Complexity = `1,198`**) across all `110` methods / `5,131` NCLOC of `src/Ticket.php` (averaging `8.04` complexity per method, with `CommonITILObject.php` averaging `8.68` across `213` methods), rather than per-method complexity breakdown via API.
2. **Alignment & Divergence:**
   - Our hand-calculated `M = 5` for `Ticket::canAssignToMe()` (`4` predicate/short-circuit branches + `1`) aligns with PHP standard branch counting (where `if`, `||`, `&&` each add `1`), representing a modest, testable method inside a high-complexity `5,131`-line class (`complexity = 884`).
   - Meanwhile, SonarQube's **Cognitive Complexity** (`1,198` for `Ticket.php`, `2,779` for `CommonITILObject.php`) is significantly higher than Cyclomatic Complexity (`884` and `1,848` respectively) because nested conditionals and deep `CommonITILObject` inheritance add nesting penalties — confirming why isolating pure decision helpers (like `canAssignToMe`, `isAllowedStatus`, `computePriority`) into unit tests achieved `100%` covered mutation score (`98.72%` MSI) even while overall file coverage across DB-coupled methods stayed at `0.6%`.
