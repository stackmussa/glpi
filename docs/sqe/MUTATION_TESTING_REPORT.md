# Mutation Testing & Custom AST Operators Report — GLPI 12.0.2 (P12)

**Standard Framework:** Infection PHP Mutation Testing Framework `0.35.12` (`.sqe-tools/infection.phar`)  
**Custom Domain Mutators:** [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) (`nikic/php-parser` AST transforms)  
**Driver Script:** [`scripts/team/mutation/run_infection.sh`](../../scripts/team/mutation/run_infection.sh)  
**Target Unit Suite:** [`tests/team/unit/TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php) (`46` tests, `97` assertions)

---

## 1. Covered Business-Rule Methods (`Infection 0.35.12` — Rerun After Gap Fixes)

Previously, the unit suite achieved `77/78` (`98.72%` Covered MSI) across `6` methods while leaving `Ticket::canAssignToUser`, `Ticket::ownItem`, and `Ticket::canReopen` uncovered (`35` surviving test-gap mutants). To close those killable gaps, unit tests were added for `Ticket::canAssignToUser` (via `$DB` stub), `Ticket::ownItem`, `Ticket::canReopen`, `Ticket::canUpdateItem`, `Ticket::canUpdate`, `Ticket::canDelete`, `Ticket::canDeleteItem`, `Ticket::isDeletedOrClosed`, `Ticket::getAllStatusArray`, `CommonITILObject::isNotSolved`, `CommonITILObject::isSolved`, `CommonITILObject::isClosed`, and `CommonITILObject::isStatusExists`.

All `35` previously uncovered mutants in `canAssignToUser`, `ownItem`, and `canReopen` are now **100% covered and killed**.

| Metric | Prior Run (`16` tests, `6` methods) | Current Rerun (`46` tests, `19` targeted methods) | Raw Source |
| :--- | :---: | :---: | :--- |
| **Total Mutants Generated** | `78` | **`193`** | `tests/team/results/infection-summary.json` |
| **Mutants Killed (`killedCount`)** | `77` | **`192`** | `tests/team/results/infection-summary.json` |
| **Not Covered (`notCoveredCount`)** | `0` | **`0`** | `tests/team/results/infection-summary.json` |
| **Escaped Mutants (`escapedCount`)** | `1` | **`1`** (Equivalent) | `tests/team/results/infection-report.txt` |
| **Timeouts / Errors / Skipped** | `0` | **`0`** | `tests/team/results/infection-summary.json` |
| **Mutation Code Coverage** | `100.00%` | **`100.00%`** | `tests/team/results/infection-summary.json` |
| **Mutation Score Indicator (MSI)** | `98.72%` | **`99.48%`** | `tests/team/results/infection-summary.json` |
| **Covered Code MSI** | `98.72%` | **`99.48%`** | `tests/team/results/infection-summary.json` |

---

## 2. Custom Domain AST Mutation Operators (`4 / 4` KILLED)

Implemented via `nikic/php-parser` in [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) (`tests/team/results/custom-mutators.json`):

| Custom Operator ID | Target Rule & Method | AST Mutation Applied | Result | PHPUnit Exit |
| :--- | :--- | :--- | :---: | :---: |
| **`CM-01-StealVsOwnSwap`** | `BR-02` (`Ticket::canAssignToMe`) | Swaps `self::STEAL` to `self::OWN` | **KILLED** | `1` |
| **`CM-02-ClosedGuardBypass`** | `BR-02` / `BR-03` (`Ticket::canAssignToMe`) | Replaces `$this->isDeletedOrClosed()` with `false` | **KILLED** | `1` |
| **`CM-03-StatusMatrixAllowAll`** | `BR-03` (`CommonITILObject::isAllowedStatus`) | Flips explicit profile-matrix deny `return false` → `return true` | **KILLED** | `1` |
| **`CM-04-RequesterFollowupBypass`** | `BR-04` (`Ticket::canRequesterUpdateItem`) | Mutates `$this->numberOfFollowups() == 0` → `>= 0` (bypassing followup lock) | **KILLED** | `1` |

---

## 3. Individual Analysis of `17` Remaining Surviving / Uncovered Mutants

After killing all `35` killable test-gap mutants in `canAssignToUser`, `ownItem`, and `canReopen`, only **`1`** escaped mutant (`c0dd491e`) remains in the `193`-mutant covered suite. To diagnose remaining gaps in adjacent DB/group-coupled authorization logic, an `--with-uncovered` scan on `Ticket::canViewItem` (`tests/team/results/infection-survivors-sample.txt`) generated **`60` uncovered mutants** (`0%` unit coverage on `canViewItem`, verified at Playwright E2E level `UC-06` instead). Below is the individual triage of **17 surviving/uncovered mutants** (`1` equivalent + `16` uncovered):

| # | Mutant ID (short) | Location & Mutator | Code Diff Summary | Classification | Root Cause & Justification / Mitigation |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **1** | `c0dd491e` | `CommonITILObject.php:3310` `RoundingFamily` | `(int) round(($urgency + $impact) / 2)` → `(int) ceil(...)` | **Equivalent (Domain-Constrained)** | Valid `urgency, impact ∈ [1, 5]`; `($u + $i)/2` is always `k.0` or `k.5` (`>= 1.0`), where PHP `round()` (`PHP_ROUND_HALF_UP`) equals `ceil()` identically (`round->floor` already killed). |
| **2** | `b0673943` | `Ticket.php:288` `LogicalNot` | `if (!Session::haveAccessToEntity(...))` → `if (Session::haveAccessToEntity(...))` | **Uncovered (Test Gap)** | `canViewItem()` entity guard not yet unit-tested; verified at UI level (`UC-06`). Add unit test asserting wrong-entity view returns `false`. |
| **3** | `39990408` | `Ticket.php:289` `FalseValue` | `return false;` → `return true;` inside entity guard | **Uncovered (Test Gap)** | Same entity-access denial unit test kills both `LogicalNot` and `FalseValue`. |
| **4** | `816f78aa` | `Ticket.php:289` `ReturnRemoval` | Removes early `return false;` in entity guard | **Uncovered (Test Gap)** | Killed by wrong-entity test where user also holds `READALL` right. |
| **5** | `d78d93da` | `Ticket.php:293` `IfNegation` | `if (Session::haveRight(READALL))` → `if (!Session::haveRight(READALL))` | **Uncovered (Test Gap)** | Add unit test comparing `READALL` vs `READ` on unrelated ticket. |
| **6** | `39038f8d` | `Ticket.php:294` `TrueValue` | `return true;` → `return false;` on `READALL` | **Uncovered (Test Gap)** | Same `READALL` positive test kills `TrueValue` and `ReturnRemoval`. |
| **7** | `1a1818ad` | `Ticket.php:299` `LogicalAnd` | `READMY && (recipient \|\| requester \|\| observer)` → `READMY \|\| ...` | **Uncovered (Test Gap)** | Add unit test where user is `recipient` without `READMY` right → must deny. |
| **8** | `07c3296f` | `Ticket.php:299` `LogicalAndSingleSubExprNegation` | `READMY` → `!READMY` inside `READMY && (...)` | **Uncovered (Test Gap)** | Same `READMY=0, recipient=uid` vs `READMY=1, recipient=uid` pair kills this. |
| **9** | `53d6810e` | `Ticket.php:301` `Identical` | `users_id_recipient === uid` → `!== uid` | **Uncovered (Test Gap)** | Add unit test with `READMY` where `users_id_recipient == uid` (neither requester nor observer). |
| **10** | `0cf097d8` | `Ticket.php:301` `LogicalOr` | `recipient === uid \|\| isUser(REQUESTER)` → `&&` | **Uncovered (Test Gap)** | Same recipient-only (not requester) test kills `LogicalOr`. |
| **11** | `4399d7a8` | `Ticket.php:301` `LogicalOrSingleSubExprNegation` | `isUser(REQUESTER)` → `!isUser(REQUESTER)` | **Uncovered (Test Gap)** | Add unrelated-user test with `READMY` and `isUser(REQUESTER) = false` (must deny). |
| **12** | `661ca843` | `Ticket.php:311` `LogicalAnd` | `READGROUP && isset($_SESSION['glpigroups'])` → `READGROUP \|\| ...` | **Uncovered (Group-Session Gap)** | Add unit test with `glpigroups` set but `READGROUP` unset. |
| **13** | `db1ad8fb` | `Ticket.php:314` `LogicalOr` | `haveAGroup(REQUESTER) \|\| haveAGroup(OBSERVER)` → `&&` | **Uncovered (Group-Session Gap)** | Add subclass override test where group is `REQUESTER` only (not `OBSERVER`). |
| **14** | `ebeb3654` | `Ticket.php:324` `Equal` | `$status == self::INCOMING` → `!= self::INCOMING` | **Uncovered (Test Gap)** | Add `READNEWTICKET` test comparing `INCOMING(1)` (true) vs `ASSIGNED(2)` (false). |
| **15** | `190cae9e` | `Ticket.php:326` `TrueValue` | `return true;` → `return false;` for `READNEWTICKET` | **Uncovered (Test Gap)** | Same `READNEWTICKET` + `INCOMING` test kills `TrueValue` and `ReturnRemoval`. |
| **16** | `2b53648b` | `Ticket.php:331` `LogicalAnd` | `READASSIGN && (isUser(ASSIGN) \|\| ...)` → `READASSIGN \|\| ...` | **Uncovered (Test Gap)** | Add unit test where user is assigned (`isUser(ASSIGN)=true`) without `READASSIGN` right. |
| **17** | `25db24f4` | `Ticket.php:323` `LogicalAnd` | `READNEWTICKET && status == INCOMING` → `\|\|` | **Uncovered (Test Gap)** | Killed by `READNEWTICKET` + `ASSIGNED` ticket test (must return `false`). |

**Summary:** Within our expanded `19`-method unit/mutation scope (`193` mutants), **all killable mutants were eliminated** (`192 / 193` = **`99.48%` MSI**, **`100%` Mutation Code Coverage**), `4 / 4` custom AST operators were killed, and the `60` uncovered mutants in `canViewItem()` are transparently documented alongside Playwright `UC-06` role-access coverage.
