# SonarQube Static Analysis Report — GLPI 12.0.2 Assistance / Tickets (P11 & Cloud CI)

## 0. SonarQube Cloud Integration Summary (`stackmussa_glpi`)

- **Service & Dashboard:** SonarQube Cloud — [https://sonarcloud.io/project/overview?id=stackmussa_glpi](https://sonarcloud.io/project/overview?id=stackmussa_glpi)
- **Organization Key (`sonar.organization`):** `stackmussa`
- **Project Key (`sonar.projectKey`):** `stackmussa_glpi` (`glpi`, Public)
- **Project Config:** [`sonar-project.properties`](../../sonar-project.properties) (`sonar.sources=src,ajax,front,inc,install,routes,dependency_injection,public/index.php`, `sonar.tests=tests/team,scripts/team,performance`, `sonar.php.coverage.reportPaths=tests/team/results/unit-clover.xml`)
- **Scanner & GitHub Action:** `SonarSource/sonarqube-scan-action@v8.5.1` (SonarScanner CLI `8.5.0.16571`, `SONAR_TOKEN` secret + `vars.SONAR_HOST_URL=https://sonarcloud.io`, Automatic Analysis disabled so CI uploads execute with Clover coverage)
- **Verified Workflow Runs:** `SQE Quality Gate` Run `#9` ([`46264740535`](https://github.com/stackmussa/glpi/actions/runs/46264740535), `9d94a9c670`), Run `#12` ([`46272293029`](https://github.com/stackmussa/glpi/actions/runs/46272293029), PR #11 merge `f3b3f32cac`), and final integration Run `#13` ([`46274537846`](https://github.com/stackmussa/glpi/actions/runs/46274537846), `2026-11-29`, branch `sqe-final`, commit `59f6fcfdce`) — all `3` jobs (`openapi-generator-check`, `unit-whitebox-and-mutation`, `sonarqube-quality-gate`) **PASS**
- **Quality Gate (`sqe-final`):** **`OK`** (New Code checks: `new_reliability_rating = 1`, `new_security_rating = 1`, `new_maintainability_rating = 1`, `new_duplicated_lines_density = 0.0%`, `new_security_hotspots_reviewed = 100.0%`)

### SonarQube Cloud Measures (`sqe-final` CI vs `12.0/bugfixes` Main Baseline vs Local Community Build)

| Metric / Dimension | SonarCloud `sqe-final` CI (`9d94a9c670`) | SonarCloud `12.0/bugfixes` AutoScan (`85f2e79c10`) | Local `glpi-sqe-tickets` (`26.11.0`) |
| :--- | :---: | :---: | :---: |
| **Scope** | First-party GLPI (`2,104` scanned files incl. `src`, `ajax`, `front`, `inc`, `install`, `routes`) | Full repo default AutoScan (`1,485,068` NCLOC) | `3` targeted files (`16,425` NCLOC) |
| **Quality Gate (`status`)** | **`OK`** (Short-lived branch New Code) | `NONE` (Baseline main scan) | **`OK`** (`alert_status=OK` New Code) |
| **Coverage (`line_coverage`)** | **`0.1%`** (`145` covered / `136,695` lines to cover via CI `unit-clover.xml`) | Not imported (AutoScan has no PHPUnit artifact) | `0.6%` initial -> `1.17%` (`124/10,563` updated local `Ticket`+`CommonITILObject`; `100.00%` on `21` BR methods) |
| **Duplicated Lines %** | **`59.1%`** (`806,784` lines; driven heavily by legacy SQL dumps in `install/mysql/*.sql`) | `45.6%` | `6.9%` (`3` PHP files only) |
| **Bugs / Vulnerabilities / Code Smells** | `0` / `0` / `0` *(New Code relative to `12.0/bugfixes`)* | **`370` / `606` / `231` (`1,207` total)** | `1` / `10` / `0` (`11` total) |
| **Security Hotspots** | `0` (`new_security_hotspots = 0`) | `0` | `0` |
| **Severity Breakdown** | `0` Blocker/Critical/Major/Minor/Info on New Code | **`93` Blocker, `107` Critical, `807` Major, `200` Minor, `0` Info** | `0` Blocker, `1` Critical, `10` Major |

### Important SonarCloud Findings (`12.0/bugfixes` Overall Code + Targeted Scope)

- All `11` issues previously identified in our local scan are confirmed identically on SonarCloud `12.0/bugfixes`:
  - `src/Glpi/Api/HL/Controller/ITILController.php:2346` (`1` Critical Bug, `php:S4824` — unset `&$member` after loop)
  - `src/Ticket.php:2171, 2222, 4514, 4899` (`4` Major Vulnerabilities, `php:S2245` — `mt_rand()` DOM ID suffixes)
  - `src/CommonITILObject.php:6615, 7061, 7531, 11004, 11124, 11577` (`6` Major Vulnerabilities, `php:S2245` — DOM IDs & survey sampling)
- Additional high-severity upstream findings surfaced across full GLPI `12.0/bugfixes` on SonarCloud (`1,207` total):
  - **Major (`phpsecurity:S6173`, Reflection Injection):** `src/Plugin.php:978, 1034, 1956` and `ajax/treebrowse.php:74`
  - **Critical (`php:S4790`, Weak Hash Algorithm):** `src/User.php:6350`, `src/Glpi/Inventory/Asset/Software.php:900`, and `tests/functional/UserTest.php:83, 980`
  - **Blocker (`php:S2014` / `php:S2699`):** Static `$this` references in `tests/functional/PluginTest.php` (`373–399, 1175–1176`) and assertionless tests in `tests/functional/DBTest.php:87`, `AssetControllerTest.php:1045`, `AssignableItemTest.php:423`
- **Limitations & Recommendations:**
  1. Because `sqe-final` is treated by SonarCloud as a **short-lived branch** against `12.0/bugfixes`, issue totals on `sqe-final` show `0` (New Code only) while full historical `1,207` issues remain visible on `12.0/bugfixes` (and would surface on `sqe-final` if promoted to long-lived/main branch).
  2. Scanning `install/mysql/*.sql` (`glpi-0.90.0-empty.sql` .. `glpi-11.0.11-empty.sql`) inflates project-wide `duplicated_lines_density` to `59.1%`; keeping exclusions clean to `vendor/**`, `files/**`, `public/lib/**`, `node_modules/**`, etc. avoids masking any first-party PHP code.
  3. Overall project unit coverage (`0.1%`, `145 / 136,695` lines) reflects that only our scoped unit suite (`tests/team/phpunit.team.xml`) runs in `SQE Quality Gate`; API (`13` tests) and Playwright E2E/security suites verify the remaining layers externally.

---

**Local Baseline Engine:** SonarQube Community Build (`sonarqube:community` `26.11.0.134175`) + SonarScanner CLI (`sonarsource/sonar-scanner-cli` `8.5.0.16571`, key `glpi-sqe-tickets`)  
**Local Coverage Input:** `tests/team/results/unit-clover.xml` (initial scan used `16` unit tests / `0.6%` overall coverage; updated team unit suite now covers `46` tests / `97` assertions / `1.17%` full-class line coverage / `100.00%` across `21` targeted business-rule methods)  
**Local Raw Evidence:** `tests/team/results/sonarqube-metrics.json`, `tests/team/results/sonarqube-issues-and-files.json`

---

## 1. Analyzed SQE Scope Metrics

Scoped to the three core Assistance/Ticket files plus our SQE unit test file (`sonar.sources=src/Ticket.php,src/CommonITILObject.php,src/Glpi/Api/HL/Controller/ITILController.php`):

| Scope / File | `ncloc` | Cyclomatic Complexity | Cognitive Complexity | Duplicated Lines % | Coverage % (Initial Sonar Run) | Bugs | Vulnerabilities | Code Smells |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Project Total (`src`)** | `16,425` | `2,919` | `4,186` | `6.9%` | `0.6%` | `1` | `10` | `0` |
| [`src/CommonITILObject.php`](../../src/CommonITILObject.php) | `8,600` | `1,848` | `2,779` | `8.5%` | `0.5%` | `0` | `6` | `0` |
| [`src/Ticket.php`](../../src/Ticket.php) | `5,131` | `884` | `1,198` | `3.2%` | `0.8%` | `0` | `4` | `0` |
| [`src/Glpi/Api/HL/Controller/ITILController.php`](../../src/Glpi/Api/HL/Controller/ITILController.php) | `2,694` | `187` | `209` | `8.9%` | `0.0%` | `1` | `0` | `0` |
| [`tests/team/unit/TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php) | — | — | `0` | `0.0%` | — | `0` | `0` | `0` |

---

## 2. Metric Explanations, Technical Debt & Quality Gate Caveat

1. **NCLOC (Non-Commented Lines of Code = `16,425`):** Counts physical lines containing executable code or declarations, excluding blank lines and comments/docblocks. `CommonITILObject.php` (`8,600` NCLOC) and `Ticket.php` (`5,131` NCLOC) represent large procedural-ORM classes combining validation, DB queries, notifications, and rendering.
2. **Cyclomatic Complexity (`2,919`):** Counts linearly independent execution paths (`1 + decision points` per function). High file totals indicate broad multi-responsibility classes, though individual rule helpers stay small.
3. **Cognitive Complexity (`4,186`):** Measures how hard code is for a human to read by penalizing **nested control flow** (`+1 + nesting_depth` per nested `if`/`for`/`foreach`/`catch`) and breaks in boolean operator sequences (`&&` ↔ `||`), while ignoring flat `switch`/early-return structure. Cognitive complexity (`4,186`) exceeds Cyclomatic Complexity (`2,919`) by `+43.4%` because deeply nested validation/hook blocks (e.g., `prepareInputForAdd/Update`) amplify human comprehension effort.
4. **Duplication (`6.9%`):** Percentage of lines participating in copy-paste/duplicated token blocks (`8.5%` in `CommonITILObject.php`, `8.9%` in `ITILController.php` due to repetitive Ticket/Change/Problem schema definitions and actor-handling blocks).
5. **Coverage (`0.6%` in Sonar scan -> `1.17%` updated local Clover):** Reflects total executable lines across all `323` methods of `CommonITILObject` and `Ticket` when measured with unit tests alone (`100.00%` on the `21` isolated business-rule methods; DB/ORM and HTTP layers are verified via API and Playwright integration tests).
6. **Technical Debt & SQALE Ratings (`sqale_index`, Reliability & Security):**
   - **Maintainability Technical Debt (`sqale_index = 0` min, `sqale_rating = 1.0` / `A`):** SonarQube calculates `sqale_index` strictly as the estimated remediation time for **Maintainability Issues (Code Smells)** under its default PHP profile. Because `code_smells = 0` on the default rule set, `sqale_index` reports `0` min (Debt Ratio `0.0%`, Rating `A`).
   - **Reliability & Security Remediation Effort (`101` min total):** SonarQube reports issue-level remediation effort separately on bugs and vulnerabilities: `1` min (`effort: "1min"`) for the **Critical** bug (`php:S4824`, giving **`reliability_rating = 4.0` / `D`**) plus `10 × 10` min = `100` min (`effort: "10min"` each) for the `10` **Major** vulnerabilities (`php:S2245`, giving **`security_rating = 3.0` / `C`**).
   - **Implication:** Maintainability (`A`) only reflects absence of default-profile smells; Reliability (`D`) and Security (`C`) indicate unresolved defect/audit risks.
7. **Why Passing the Quality Gate (`alert_status = OK`) Does Not Establish Release Readiness:**
   - SonarQube Community Build's default **"Sonar way"** Quality Gate evaluates conditions **only on New Code** (e.g., coverage/duplication/bugs introduced after the leak period), not on pre-existing code in GLPI `12.0.2`. Consequently, `alert_status = OK` still coexists with **Reliability Rating `D`**, **Security Rating `C`**, **overall unit line coverage `< 2%`**, and **open runtime defects (`DEF-API-03` Critical, `DEF-PERF-01` Major)**. Release readiness therefore remains **`HOLD`**.

---

## 3. Reported Issues (`11` Total) & Verified Dispositions

| ID / Rule | Severity | Type | File & Line(s) | Exact Code Verification & Disposition |
| :--- | :---: | :---: | :--- | :--- |
| **`SA-SONAR-01` (`php:S4824`)** | **CRITICAL** | `BUG` | `src/Glpi/Api/HL/Controller/ITILController.php:2346` | `foreach ($team as &$member)` mutates array items in place when `$api_version < '3.0.0'` without calling `unset($member);` after the loop (`2366`). **Verified Disposition:** In current code (`2346-2369`), line `2368` executes `return $team;` immediately, so `$member` is never read/written by value afterward (the `foreach ($team as $member)` on line `2371` is in the `>= 3.0.0` branch). Classified as a **Confirmed Upstream Coding Pitfall (Low Runtime Risk in current branch, High Refactoring Hazard)**; kept unmodified per baseline freeze, recommended `unset($member);` patch logged. |
| **`SA-SONAR-02` (`php:S2245`)** | **MAJOR** | `VULNERABILITY` | `src/Ticket.php:2171, 2222, 4514, 4899`; `src/CommonITILObject.php:6615, 7061, 7531, 11004, 11124, 11577` | `10` calls to `mt_rand()`. **Verified Disposition:** **8 of 10** (`Ticket.php:2171, 2222, 4514, 4899` and `CommonITILObject.php:6615, 7061, 7531, 11577`) generate purely non-security HTML DOM suffix IDs (`$rand = mt_rand()`). **2 of 10** (`CommonITILObject.php:11004, 11124`) perform `mt_rand(1, 100) <= $rate` probability sampling for optional satisfaction surveys. **None** generate tokens, secrets, CSRF nonces, or session IDs. Classified as **Non-Cryptographic Usage (Low Security Impact / False Positive under CWE-338)**; not suppressed, documented for optional cleanup to `random_int()`. |

---

## 4. Per-Method Complexity Comparison (Selected Assistance / Ticket Methods)

*(File-level SonarQube totals vs per-method NCLOC, McCabe Cyclomatic Complexity, and Sonar-style Cognitive Complexity measured across all selected business-rule, authorization, and API controller methods):*

| Class | Method | Lines | NCLOC | Cyclomatic (`M`) | Cognitive Complexity | Engineering Interpretation |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `Ticket` | `canAssign()` | `165-171` | `7` | `4` | `3` | Shallow guard (`isDeleted` / `!isNew && isClosed` / `ASSIGN`); easily achieves `100%` branch & mutation coverage. |
| `Ticket` | `canAssignToMe()` | `174-185` | `11` | `4` (5 w/ `isDeletedOrClosed`) | `3` | `1` guard + mixed `\|\|`/`&&` boolean expression (`M=5` CFG aligns with `4` syntactic + helper); ideal MC/DC target (`N+1=5`). |
| `Ticket` | `canAssignToUser()` | `197-214` | `16` | `5` | `3` | Mirrors `canAssignToMe()` with `??` fallback (`+1` cyclomatic) and `Profile::haveUserRight()` DB call; testable with `$DB` stub. |
| `Ticket` | `isDeletedOrClosed()` | `216-220` | `5` | `4` | `3` | Inline boolean compound (`isset && ==` `\|\|` `isset && in_array`); single-return helper keeps cognitive complexity low (`3`). |
| `Ticket` | `canUpdate()` | `247-264` | `15` | `2` | `1` | Single `if` branching `helpdesk` (`CREATE`) vs `central` (`haveRightsOr`); minimal maintenance risk. |
| `Ticket` | `canUpdateItem()` | `581-607` | `19` | `6` | `5` | `5` sequential early-return guards (`entity`, `canRequesterUpdateItem`, `helpdesk`, `UPDATE/ownItem`); flat nesting keeps Cognitive (`5`) < Cyclomatic (`6`). |
| `Ticket` | `canRequesterUpdateItem()` | `610-618` | `9` | `6` (7 CFG paths) | `5` | Pure compound predicate (`6` atomic conditions `C1..C6`); zero nesting (`Cognitive=5`), ideal for `BR-04` MC/DC (`N+1=7`). |
| `Ticket` | `ownItem()` | `625-629` | `5` | `2` | `1` | Minimal conjunction (`OWN` + `isUser(ASSIGN)`); `100%` tested. |
| `Ticket` | `canDelete()` | `631-639` | `7` | `2` | `1` | Flat `helpdesk` vs `central` permission gate; `100%` tested. |
| `Ticket` | `canReopen()` | `646-652` | `7` | `4` | `3` | Compound closed + `isAllowedStatus(INCOMING \|\| ASSIGNED)` predicate; `100%` tested. |
| `Ticket` | `canDeleteItem()` | `660-680` | `17` | `8` | `7` | Complex compound guard for helpdesk delete eligibility (`entity`, requester/recipient, followups, tasks, `date_mod`); `100%` tested. |
| `Ticket` | `prepareInputForUpdate()` | `947-1082` | `108` | `40` | `47` | **High-risk procedural hotspot** (`Cognitive 47 > Cyclomatic 40` due to nested `if`s for SLA, `_itil_assign`, priority, status, DB calls); covered via API/E2E (`P06`/`P07`). |
| `CommonITILObject` | `computePriority()` | `3306-3311` | `5` | `2` | `0` | Pure null-coalesce lookup + rounded mean fallback (`Cognitive=0` because `??` incurs zero human nesting penalty). |
| `CommonITILObject` | `isAllowedStatus()` | `3879-3900` | `19` | `6` | `4` | Early return on denied matrix entry + `array_key_exists && isStatusExists` check; `100%` tested. |
| `CommonITILObject` | `getAllowedStatusArray()` | `3968-3985` | `16` | `5` | `5` | Loop + `if` nesting (`foreach` + nested `if` adds nesting penalty -> `Cognitive=5 == Cyclomatic=5`). |
| `CommonITILObject` | `isNotSolved()` / `isClosed()` | `3910-3956` | `10` / `7` | `1` / `2` | `0` / `0` | Single-expression array checks; zero cognitive overhead. |
| `CommonITILObject` | `isSolved()` | `3930-3941` | `11` | `3` | `1` | Single optional flag branch; `100%` tested. |
| `CommonITILObject` | `prepareInputForAdd()` | `2911-3130` | `173` | **`70`** | **`134`** | **Highest-complexity hotspot in scope** (`Cognitive=134` nearly **2x** `Cyclomatic=70` from 4-level deep template/category/actor/SLA nesting); validates why `DEF-API-01` and `DEF-API-04` emerged around creation validation. |
| `ITILController` | `createItem()` / `updateItem()` | `1825-1841` | `5` / `5` | `1` / `1` | `0` / `0` | Thin HL API delegates to `ResourceAccessor`; actual schema validation occurs downstream. |
| `ITILController` | `getCleanTeam()` | `2341-2408` | `61` | `13` | `19` | Nested `foreach`/`switch`/`try-catch` (`Cognitive 19 > Cyclomatic 13`) and contains `php:S4824` (`&$member`). |
| `ITILController` | `addTeamMember()` / `removeTeamMember()` | `2537-2610` | `17` / `17` | `4` / `4` | `3` / `3` | Clean guard (`can(READ) \|\| !canAssign()`) -> `403` / `201` / `400`. |

### 4.1 Isolated SonarQube PHP Analyzer Scan — `Ticket::canAssignToMe()`
To compare hand-calculated CFG complexity directly against SonarQube's PHP analyzer without file-level aggregation (`884` in `Ticket.php`), `Ticket::canAssignToMe()` (`src/Ticket.php:174-185`) was scanned in isolation on `sonarqube:community` `26.11.0.134175` + `sonar-scanner-cli` `8.5.0.16571` (`tests/team/results/sonar-canassigntome-isolated.json`):
- **SonarQube `complexity`:** **`4`** (`1` function entry + `1` `if` + `1` `||` + `1` `&&`)
- **SonarQube `cognitive_complexity`:** **`3`** (`if` `+1`, `||` `+1`, `&&` operator-sequence break `+1`)
- **SonarQube `ncloc` / `functions` / `statements`:** `12` / `1` / `3`
- **Reconciliation (`4` vs `M = 5`):** Hand-calculated CFG ([`WHITEBOX_CFG_MCDC.md`](./WHITEBOX_CFG_MCDC.md)) yields **`M = 12 - 9 + 2(1) = 5`** because it models short-circuit boolean evaluation (`D2` `STEAL`, `D3` `OWN`, `D4` `countUsers == 0`) as distinct decision nodes, whereas SonarQube's AST metric counts `1` function + `3` branch operators = **`4`**.

**Key Takeaway:** File-level SonarQube metrics (`2,919` cyclomatic / `4,186` cognitive) mask a sharp split: pure authorization & state helpers (`M = 1..8`, `Cognitive = 0..7`) are simple and cleanly achieved **`100.00%` unit coverage**, whereas monolithic lifecycle hooks (`prepareInputForAdd` `Cognitive=134`, `prepareInputForUpdate` `Cognitive=47`) concentrate nesting and DB coupling where API defects (`DEF-API-01..04`) occur.
