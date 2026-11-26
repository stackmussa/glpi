# Mutation Testing & Custom AST Operators Report — GLPI 12.0.2 (P12)

**Standard Framework:** Infection PHP Mutation Testing Framework `0.35.12` (`.sqe-tools/infection.phar`)  
**Custom Domain Mutators:** [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) (`nikic/php-parser` AST transforms)  
**Driver Script:** [`scripts/team/mutation/run_infection.sh`](../../scripts/team/mutation/run_infection.sh)  
**Target Unit Suite:** [`tests/team/unit/TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php) (`16` tests, `35` assertions)

---

## 1. Covered Business-Rule Methods (`Infection 0.35.12`)

Targeted the six core business-rule decision methods in `src/Ticket.php` and `src/CommonITILObject.php` (`Ticket::canAssignToMe`, `Ticket::canAssign`, `Ticket::canRequesterUpdateItem`, `CommonITILObject::isAllowedStatus`, `CommonITILObject::getAllowedStatusArray`, `CommonITILObject::computePriority`):

| Metric | Value | Source |
| :--- | :---: | :--- |
| **Total Mutants Generated** | `78` | `tests/team/results/infection-summary.json` |
| **Mutants Killed (`killedCount`)** | `77` | `tests/team/results/infection-summary.json` |
| **Not Covered (`notCoveredCount`)** | `0` | `tests/team/results/infection-summary.json` |
| **Escaped Mutants (`escapedCount`)** | `1` | `tests/team/results/infection-report.txt` |
| **Timeouts / Errors / Skipped** | `0` | `tests/team/results/infection-summary.json` |
| **Mutation Code Coverage** | `100.00%` | `tests/team/results/infection-summary.json` |
| **Covered Code MSI** | **`98.72%`** | `tests/team/results/infection-summary.json` |

---

## 2. Custom Domain AST Mutation Operators (`3 / 3` KILLED)

Implemented via `nikic/php-parser` in [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) to model high-risk GLPI domain defects beyond generic operators (`tests/team/results/custom-mutators.json`):

| Custom Operator ID | Target Rule & Method | AST Mutation Applied | Result | PHPUnit Exit |
| :--- | :--- | :--- | :---: | :---: |
| **`CM-01-StealVsOwnSwap`** | `BR-02` (`Ticket::canAssignToMe`) | Swaps `self::STEAL` to `self::OWN` | **KILLED** | `1` |
| **`CM-02-ClosedGuardBypass`** | `BR-02` / `BR-03` (`Ticket::canAssignToMe`) | Replaces `$this->isDeletedOrClosed()` with `false` | **KILLED** | `1` |
| **`CM-03-StatusMatrixAllowAll`** | `BR-03` (`CommonITILObject::isAllowedStatus`) | Flips explicit profile-matrix deny `return false` → `return true` | **KILLED** | `1` |

---

## 3. Analysis of `16` Surviving Mutants (`1` Equivalent + `15` Uncovered Sample)

To diagnose mutation gaps rigorously, we combined the single escaped mutant from the covered run (`infection-report.txt`) with an `--with-uncovered` run across DB/Session-coupled sibling methods `Ticket::canAssignToUser`, `Ticket::ownItem`, and `Ticket::canReopen`, which yielded **`35` uncovered surviving mutants** (`tests/team/results/infection-survivors-sample.txt`). Below is the triage of **16 representative surviving mutants** (`1` equivalent + `15` uncovered):

| # | Mutant ID (short) | Location & Mutator | Code Diff Summary | Classification | Root Cause & Actionable Mitigation |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **1** | `c0dd491e` | `CommonITILObject.php:3310` `RoundingFamily` | `(int) round(($urgency + $impact) / 2)` → `(int) ceil(...)` | **Equivalent (Domain-Constrained)** | Valid `urgency, impact ∈ [1, 5]`; `($u + $i)/2` is always `k.0` or `k.5` (`>= 1.0`), where PHP `round()` (`PHP_ROUND_HALF_UP`) equals `ceil()` identically (`round->floor` already killed). Retain exclusion / mark equivalent. |
| **2** | `a04cc77f` | `Ticket.php:197` `PublicVisibility` | `public function canAssignToUser(...)` → `protected` | **Uncovered (Integration Gap)** | Requires static-DB/Profile integration test calling `canAssignToUser()`. |
| **3** | `4624699d` | `Ticket.php:199` `IfNegation` | `if ($this->isDeletedOrClosed())` → `if (!$this->isDeletedOrClosed())` | **Uncovered (Test Gap)** | Add unit/integration test asserting deleted/closed ticket rejects `canAssignToUser($techId)`. |
| **4** | `12a3cdfe` | `Ticket.php:202` `FalseValue` | `return false;` → `return true;` inside closed guard | **Uncovered (Test Gap)** | Same closed/deleted guard test kills both `FalseValue` and `IfNegation`. |
| **5** | `edbb1a46` | `Ticket.php:202` `ReturnRemoval` | Removes early `return false;` in `canAssignToUser()` | **Uncovered (Test Gap)** | Same test on closed ticket with `STEAL` right kills this fault. |
| **6** | `97029dfa` | `Ticket.php:205` `IncrementInteger` | `$entity_id = $this->fields['entities_id'] ?? 0;` → `?? 1` | **Uncovered (Test Gap)** | Add test with missing `entities_id` where user has right on entity `0` only. |
| **7** | `45565ece` | `Ticket.php:205` `Coalesce` | `entities_id ?? 0` → `0 ?? entities_id` | **Uncovered (Test Gap)** | Add multi-entity test where ticket is in entity `1` (`STEAL` on entity `1` only). |
| **8** | `ba810f4f` | `Ticket.php:208` `LogicalOr` | `STEAL \|\| (OWN && count == 0)` → `STEAL && OWN && count == 0` | **Uncovered (MC/DC Gap)** | Add MC/DC test for `canAssignToUser()` with `STEAL=1, OWN=0, assigned`. |
| **9** | `61d2e5d1` | `Ticket.php:208` `LogicalOrSingleSubExprNegation` | Negates `Profile::haveUserRight(..., STEAL, ...)` | **Uncovered (MC/DC Gap)** | Add `canAssignToUser()` test where user lacks `STEAL` and ticket is assigned. |
| **10** | `9978e6ae` | `Ticket.php:210` `LogicalAnd` | `OWN && count == 0` → `OWN \|\| count == 0` | **Uncovered (MC/DC Gap)** | Add `canAssignToUser()` test with `OWN=0, unassigned` → must return `false`. |
| **11** | `c4b24e1b` | `Ticket.php:211` `Equal` | `countUsers(ASSIGN) == 0` → `!= 0` | **Uncovered (Test Gap)** | Add `canAssignToUser()` test comparing unassigned vs assigned with `OWN` right. |
| **12** | `5dfc3144` | `Ticket.php:627` `LogicalAnd` | `ownItem()`: `haveRight(OWN) && isUser(ASSIGN)` → `\|\|` | **Uncovered (Test Gap)** | `ownItem()` ties `Session` + DB actors; test in containerized PHPUnit integration suite. |
| **13** | `fdce07e5` | `Ticket.php:627` `LogicalAndSingleSubExprNegation` | `isUser(ASSIGN)` → `!isUser(ASSIGN)` | **Uncovered (Test Gap)** | Test ticket assigned to different user vs logged-in user under `OWN` right. |
| **14** | `7df6e23f` | `Ticket.php:648` `LogicalAndSingleSubExprNegation` | `canReopen()`: `in_array(status, closed)` → `!in_array(...)` | **Uncovered (Test Gap)** | Test `canReopen()` returns `true` for `CLOSED(6)` and `false` for `ASSIGNED(2)`. |
| **15** | `081cc899` | `Ticket.php:650` `LogicalOr` | `isAllowedStatus(INCOMING) \|\| isAllowedStatus(ASSIGNED)` → `&&` | **Uncovered (Test Gap)** | Test profile allowing reopen to `INCOMING(1)` only (`ASSIGNED(2)` disallowed). |
| **16** | `da594b31` | `Ticket.php:650` `LogicalOrSingleSubExprNegation` | `!isAllowedStatus(..., INCOMING) \|\| isAllowedStatus(..., ASSIGNED)` | **Uncovered (Test Gap)** | Test profile denying both reopen targets (`false`) vs allowing `ASSIGNED(2)` only. |

**Conclusion:** Pure decision logic (`BR-01`..`BR-04`) achieved `98.72%` Covered Code MSI (`77/78` standard + `3/3` custom AST killed, with the lone survivor mathematically equivalent over `[1, 5]`). DB- and `Profile`-coupled helper methods (`canAssignToUser`, `ownItem`, `canReopen`) currently rely on integration/API tests (`P06`) rather than lightweight PHPUnit mocks, explaining the 35 uncovered mutants and motivating static-dependency decoupling in future refactoring.
