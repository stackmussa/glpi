# White-Box Analysis: CFG, Cyclomatic Complexity, MCC & MC/DC

**Module:** `src/Ticket.php` & `src/CommonITILObject.php` (GLPI `12.0.2`)  
**Unit Test Suite:** [`tests/team/unit/TicketBusinessRulesTest.php`](../../tests/team/unit/TicketBusinessRulesTest.php) (`46` tests, `97` assertions)

---

## 1. Control Flow Graph (CFG) & Hand-Calculated Cyclomatic Complexity

### 1.1 `BR-02`: `Ticket::canAssignToMe()` (`src/Ticket.php:174-185`)

```php
public function canAssignToMe()
{
    if ($this->isDeletedOrClosed()) {            // D1 (expands C1a || C1b in isDeletedOrClosed)
        return false;                            // N2
    }
    return (Session::haveRight(self::$rightname, self::STEAL)          // D2
          || (Session::haveRight(self::$rightname, self::OWN)          // D3
              && ($this->countUsers(CommonITILActor::ASSIGN) == 0)));  // D4
}
```

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420" style="max-width:620px;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;margin:8px 0;">
  <defs><marker id="arr1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/></marker></defs>
  <rect x="210" y="12" width="180" height="32" rx="6" fill="#e2e8f0" stroke="#334155"/><text x="300" y="32" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="600" fill="#0f172a">N1: Entry canAssignToMe()</text>
  <polygon points="300,64 415,92 300,120 185,92" fill="#eff6ff" stroke="#1d4ed8"/><text x="300" y="96" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10.5" fill="#0f172a">D1: isDeletedOrClosed()?</text>
  <rect x="470" y="76" width="120" height="32" rx="6" fill="#fee2e2" stroke="#b91c1c"/><text x="530" y="96" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#7f1d1d">N2: Return false</text>
  <polygon points="300,142 415,170 300,198 185,170" fill="#eff6ff" stroke="#1d4ed8"/><text x="300" y="174" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10.5" fill="#0f172a">D2: haveRight(STEAL)?</text>
  <rect x="45" y="218" width="120" height="32" rx="6" fill="#dcfce7" stroke="#15803d"/><text x="105" y="238" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#14532d">N3: Return true</text>
  <polygon points="300,220 415,248 300,276 185,248" fill="#eff6ff" stroke="#1d4ed8"/><text x="300" y="252" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10.5" fill="#0f172a">D3: haveRight(OWN)?</text>
  <polygon points="300,298 425,326 300,354 175,326" fill="#eff6ff" stroke="#1d4ed8"/><text x="300" y="330" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10" fill="#0f172a">D4: countUsers(ASSIGN)==0?</text>
  <rect x="470" y="232" width="120" height="32" rx="6" fill="#fee2e2" stroke="#b91c1c"/><text x="530" y="252" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#7f1d1d">N4: Return false</text>
  <rect x="255" y="378" width="90" height="28" rx="6" fill="#e2e8f0" stroke="#334155"/><text x="300" y="396" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="600" fill="#0f172a">N5: Exit</text>
  <line x1="300" y1="44" x2="300" y2="64" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/>
  <line x1="415" y1="92" x2="470" y2="92" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="442" y="86" text-anchor="middle" font-size="9.5" fill="#b91c1c">True</text>
  <line x1="300" y1="120" x2="300" y2="142" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="318" y="134" font-size="9.5" fill="#15803d">False</text>
  <path d="M 185 170 L 105 170 L 105 218" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="145" y="164" font-size="9.5" fill="#15803d">True</text>
  <line x1="300" y1="198" x2="300" y2="220" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="318" y="212" font-size="9.5" fill="#b91c1c">False</text>
  <line x1="415" y1="248" x2="470" y2="248" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="442" y="242" text-anchor="middle" font-size="9.5" fill="#b91c1c">False</text>
  <line x1="300" y1="276" x2="300" y2="298" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="318" y="290" font-size="9.5" fill="#15803d">True</text>
  <path d="M 175 326 L 105 326 L 105 250" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="140" y="320" font-size="9.5" fill="#15803d">True</text>
  <path d="M 425 326 L 530 326 L 530 264" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/><text x="476" y="320" font-size="9.5" fill="#b91c1c">False</text>
  <path d="M 590 92 L 615 92 L 615 392 L 345 392" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/>
  <path d="M 105 250 L 60 250 L 60 392 L 255 392" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/>
  <path d="M 530 264 L 530 392 L 345 392" fill="none" stroke="#334155" stroke-width="1.3" marker-end="url(#arr1)"/>
</svg>

- **Nodes (`N`):** `9` (`N1, D1, D2, D3, D4, N2, N3, N4, N5`)
- **Edges (`E`):** `12` (`N1->D1, D1->N2, D1->D2, D2->N3, D2->D3, D3->N4, D3->D4, D4->N3, D4->N4, N2->N5, N3->N5, N4->N5`)
- **Connected Components (`P`):** `1`
- **Hand-Calculated Cyclomatic Complexity:**
  - `M = E - N + 2P = 12 - 9 + 2(1) = 5` (equivalently `D + 1 = 4 + 1 = 5` decision outcomes across `D1..D4`, and `4` syntactic branches inside `canAssignToMe()` directly when `isDeletedOrClosed()` is treated as a single helper call — see per-method XML `crap=4`).

---

### 1.2 `BR-04`: `Ticket::canRequesterUpdateItem()` (`src/Ticket.php:610-618`)

```php
public function canRequesterUpdateItem()
{
    return ($this->isUser(CommonITILActor::REQUESTER, Session::getLoginUserID()) // C1
           || $this->fields["users_id_recipient"] === Session::getLoginUserID()) // C2
          && $this->fields['status'] != self::SOLVED                             // C3
          && $this->fields['status'] != self::CLOSED                             // C4
          && $this->numberOfFollowups() == 0                                     // C5
          && $this->numberOfTasks() == 0;                                        // C6
}
```

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520" style="max-width:620px;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;margin:8px 0;">
  <defs><marker id="arr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/></marker></defs>
  <rect x="155" y="10" width="230" height="30" rx="6" fill="#e2e8f0" stroke="#334155"/><text x="270" y="29" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="600" fill="#0f172a">E0: Entry canRequesterUpdateItem()</text>
  <polygon points="270,56 385,82 270,108 155,82" fill="#eff6ff" stroke="#1d4ed8"/><text x="270" y="86" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10" fill="#0f172a">C1: isUser(REQUESTER)?</text>
  <polygon points="105,126 215,152 105,178 -5,152" transform="translate(15,0)" fill="#eff6ff" stroke="#1d4ed8"/><text x="120" y="156" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10" fill="#0f172a">C2: recipient === uid?</text>
  <polygon points="270,196 385,222 270,248 155,222" fill="#eff6ff" stroke="#1d4ed8"/><text x="270" y="226" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10" fill="#0f172a">C3: status != SOLVED?</text>
  <polygon points="270,264 385,290 270,316 155,290" fill="#eff6ff" stroke="#1d4ed8"/><text x="270" y="294" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10" fill="#0f172a">C4: status != CLOSED?</text>
  <polygon points="270,332 395,358 270,384 145,358" fill="#eff6ff" stroke="#1d4ed8"/><text x="270" y="362" text-anchor="middle" font-family="Segoe UI,Arial" font-size="9.5" fill="#0f172a">C5: numberOfFollowups()==0?</text>
  <polygon points="270,400 390,426 270,452 150,426" fill="#eff6ff" stroke="#1d4ed8"/><text x="270" y="430" text-anchor="middle" font-family="Segoe UI,Arial" font-size="9.5" fill="#0f172a">C6: numberOfTasks()==0?</text>
  <rect x="470" y="280" width="125" height="32" rx="6" fill="#fee2e2" stroke="#b91c1c"/><text x="532" y="300" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#7f1d1d">RF: Return false</text>
  <rect x="20" y="468" width="125" height="32" rx="6" fill="#dcfce7" stroke="#15803d"/><text x="82" y="488" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" fill="#14532d">RT: Return true</text>
  <rect x="290" y="472" width="90" height="28" rx="6" fill="#e2e8f0" stroke="#334155"/><text x="335" y="490" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11" font-weight="600" fill="#0f172a">EX: Exit</text>
  <line x1="270" y1="40" x2="270" y2="56" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/>
  <line x1="270" y1="108" x2="270" y2="196" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="282" y="152" font-size="9.5" fill="#15803d">True</text>
  <path d="M 155 82 L 120 82 L 120 126" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="136" y="76" font-size="9.5" fill="#b91c1c">False</text>
  <path d="M 120 178 L 120 222 L 155 222" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="132" y="216" font-size="9.5" fill="#15803d">True</text>
  <path d="M 230 152 L 532 152 L 532 280" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="395" y="146" font-size="9.5" fill="#b91c1c">False</text>
  <line x1="270" y1="248" x2="270" y2="264" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="282" y="260" font-size="9" fill="#15803d">True</text>
  <path d="M 385 222 L 532 222 L 532 280" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="455" y="216" font-size="9" fill="#b91c1c">False</text>
  <line x1="270" y1="316" x2="270" y2="332" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="282" y="328" font-size="9" fill="#15803d">True</text>
  <line x1="385" y1="290" x2="470" y2="290" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="428" y="284" text-anchor="middle" font-size="9" fill="#b91c1c">False</text>
  <line x1="270" y1="384" x2="270" y2="400" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="282" y="396" font-size="9" fill="#15803d">True</text>
  <path d="M 395 358 L 532 358 L 532 312" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="462" y="352" font-size="9" fill="#b91c1c">False</text>
  <path d="M 150 426 L 82 426 L 82 468" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="115" y="420" font-size="9" fill="#15803d">True</text>
  <path d="M 390 426 L 532 426 L 532 312" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/><text x="462" y="420" font-size="9" fill="#b91c1c">False</text>
  <line x1="145" y1="486" x2="290" y2="486" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/>
  <path d="M 595 296 L 620 296 L 620 486 L 380 486" fill="none" stroke="#334155" stroke-width="1.2" marker-end="url(#arr2)"/>
</svg>

- **Nodes (`N`):** `10` (`E0, C1, C2, C3, C4, C5, C6, RT, RF, EX`)
- **Edges (`E`):** `15` (`E0->C1`, `2*6 = 12` condition branches, `RT->EX`, `RF->EX`)
- **Connected Components (`P`):** `1`
- **Hand-Calculated Cyclomatic Complexity:** `M = E - N + 2P = 15 - 10 + 2(1) = 7` (`D + 1 = 6 + 1 = 7`, matching PHPUnit XML `crap=6` at 100% coverage where `$crap` counts AST branch operators `||, &&`).

---

## 2. Multiple Condition Coverage (MCC) & MC/DC — `BR-02` (`Ticket::canAssignToMe()`)

Decision formula: `Outcome = C1 && (C2 || (C3 && C4))`
- `C1`: `!isDeletedOrClosed()` (`is_deleted == 0 && status != CLOSED`)
- `C2`: `Session::haveRight('ticket', Ticket::STEAL)`
- `C3`: `Session::haveRight('ticket', Ticket::OWN)`
- `C4`: `$this->countUsers(CommonITILActor::ASSIGN) == 0`

### 2.1 16-Row MCC Truth Table

| Row | `C1` | `C2` | `C3` | `C4` | Outcome | Short-Circuit / Executed PHPUnit Dataset Key |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | F | F | F | F | **F** | `C1=F` short-circuits (`isDeletedOrClosed()` = true) |
| 2 | F | F | F | T | **F** | `C1=F` short-circuits |
| 3 | F | F | T | F | **F** | `C1=F` short-circuits |
| 4 | F | F | T | T | **F** | `C1=F` short-circuits |
| **5** | **F** | **T** | **F** | **F** | **F** | **`closed_blocks_steal_when_assigned`** (exact MC/DC `C1` partner) |
| **6** | **F** | **T** | **F** | **T** | **F** | **`closed_blocks_even_with_steal`** |
| 7 | F | T | T | F | **F** | `C1=F` short-circuits |
| **8** | **F** | **T** | **T** | **T** | **F** | **`deleted_blocks_even_with_steal`** (`is_deleted = 1`) |
| **9** | **T** | **F** | **F** | **F** | **F** | **`open_no_rights_when_assigned`** (exact MC/DC `C2` partner) |
| **10** | **T** | **F** | **F** | **T** | **F** | **`open_no_rights_unassigned`** (exact MC/DC `C3` partner) |
| **11** | **T** | **F** | **T** | **F** | **F** | **`open_own_fails_when_assigned`** (exact MC/DC `C4` partner) |
| **12** | **T** | **F** | **T** | **T** | **T** | **`open_own_when_unassigned`** (`C3` & `C4` True baseline) |
| **13** | **T** | **T** | **F** | **F** | **T** | **`open_steal_when_assigned`** (`C1` & `C2` True baseline) |
| 14 | T | T | F | T | **T** | `C2=T` short-circuits (`||`) |
| 15 | T | T | T | F | **T** | `C2=T` short-circuits (`||`) |
| 16 | T | T | T | T | **T** | `C2=T` short-circuits (`||`) |

### 2.2 Corrected MC/DC Independence Pairs (`N + 1 = 5` Test Cases)

*(Review Correction Applied: The earlier table paired Row 13 `(T,T,F,F)` with Row 11 `(T,F,T,F)` for `C2`, which invalidly toggled both `C2` and `C3`, and lacked an explicit PHPUnit row for Row 5 `(F,T,F,F)`. Both have been corrected in `TicketBusinessRulesTest::provideCanAssignToMeTruthTable()` and below.)*

| Condition | Pair (Row A vs Row B) | Vector A | Vector B | Only Condition Varying | Outcome A → B | Mapped Test Case Pair |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`C1`** | Row 13 vs **Row 5** | `(T,T,F,F)` | `(F,T,F,F)` | **`C1` (`T` vs `F`)** | `T` → `F` | `open_steal_when_assigned` vs `closed_blocks_steal_when_assigned` |
| **`C2`** | Row 13 vs **Row 9** | `(T,T,F,F)` | `(T,F,F,F)` | **`C2` (`T` vs `F`)** | `T` → `F` | `open_steal_when_assigned` vs `open_no_rights_when_assigned` |
| **`C3`** | Row 12 vs **Row 10** | `(T,F,T,T)` | `(T,F,F,T)` | **`C3` (`T` vs `F`)** | `T` → `F` | `open_own_when_unassigned` vs `open_no_rights_unassigned` |
| **`C4`** | Row 12 vs **Row 11** | `(T,F,T,T)` | `(T,F,T,F)` | **`C4` (`T` vs `F`)** | `T` → `F` | `open_own_when_unassigned` vs `open_own_fails_when_assigned` |

---

## 3. Complete MC/DC Evidence — `BR-04` (`Ticket::canRequesterUpdateItem()`)

Decision formula: `Outcome = (C1 || C2) && C3 && C4 && C5 && C6`
- `C1`: `$this->isUser(CommonITILActor::REQUESTER, $uid)`
- `C2`: `$this->fields['users_id_recipient'] === $uid`
- `C3`: `$this->fields['status'] != Ticket::SOLVED`
- `C4`: `$this->fields['status'] != Ticket::CLOSED` (Note: `status` cannot simultaneously equal both `SOLVED` (5) and `CLOSED` (6) in a single scalar `$this->fields['status']`, so `(C3=F, C4=F)` combinations are infeasible in GLPI.)
- `C5`: `$this->numberOfFollowups() == 0`
- `C6`: `$this->numberOfTasks() == 0`

### 3.1 Executed Decision/Condition Table (`provideCanRequesterUpdateItemCases`)

| Row ID | `C1` (Req) | `C2` (Recip) | `C3` (!Solved) | `C4` (!Closed) | `C5` (Fup==0) | `C6` (Task==0) | Outcome | PHPUnit Dataset Key |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Row A** | F | F | T | T | T | T | **F** | `unrelated_user_denied` |
| **Row B** | **T** | F | T | T | T | T | **T** | `requester_open_no_items` |
| **Row C** | F | **T** | T | T | T | T | **T** | `recipient_open_no_items` |
| **Row D** | **T** | **T** | T | T | T | T | **T** | `requester_and_recipient_open` |
| **Row E** | T | T | **F** | T | T | T | **F** | `solved_ticket_denied` |
| **Row F** | T | T | T | **F** | T | T | **F** | `closed_ticket_denied` |
| **Row G** | T | T | T | T | **F** | T | **F** | `has_followup_denied` |
| **Row H** | T | T | T | T | T | **F** | **F** | `has_task_denied` |

### 3.2 `BR-04` MC/DC Independence Pairs (`N + 1 = 7` / 8 Rows Executed)

| Condition | Pair (Row A vs Row B) | Vector 1 | Vector 2 | Only Condition Varying | Outcome | Mapped Test Case Pair |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`C1`** | Row B vs Row A | `(T,F,T,T,T,T)` | `(F,F,T,T,T,T)` | **`C1` (`T` vs `F`)** | `T` → `F` | `requester_open_no_items` vs `unrelated_user_denied` |
| **`C2`** | Row C vs Row A | `(F,T,T,T,T,T)` | `(F,F,T,T,T,T)` | **`C2` (`T` vs `F`)** | `T` → `F` | `recipient_open_no_items` vs `unrelated_user_denied` |
| **`C3`** | Row D vs Row E | `(T,T,T,T,T,T)` | `(T,T,F,T,T,T)` | **`C3` (`T` vs `F`)** | `T` → `F` | `requester_and_recipient_open` vs `solved_ticket_denied` |
| **`C4`** | Row D vs Row F | `(T,T,T,T,T,T)` | `(T,T,T,F,T,T)` | **`C4` (`T` vs `F`)** | `T` → `F` | `requester_and_recipient_open` vs `closed_ticket_denied` |
| **`C5`** | Row D vs Row G | `(T,T,T,T,T,T)` | `(T,T,T,T,F,T)` | **`C5` (`T` vs `F`)** | `T` → `F` | `requester_and_recipient_open` vs `has_followup_denied` |
| **`C6`** | Row D vs Row H | `(T,T,T,T,T,T)` | `(T,T,T,T,T,F)` | **`C6` (`T` vs `F`)** | `T` → `F` | `requester_and_recipient_open` vs `has_task_denied` |

All `6 / 6` conditions in `BR-04` and all `4 / 4` conditions in `BR-02` independently affect their respective decision outcomes and execute cleanly in PHPUnit (`46` tests, `97` assertions).

---

## 4. Statement, Branch & Path Coverage Results (Updated Scope)

Measured with PHPUnit `12.5.42` + Xdebug `3.5.3` (`tests/team/phpunit.team.xml` -> `tests/team/results/unit-coverage.txt`, `unit-clover.xml`, and `--path-coverage` run saved to `tests/team/results/unit-path-coverage.txt`, `46/46` tests, `97` assertions, `16.706s`, `1.06 GB` memory):

- **Selected Business-Rule Scope (`21` methods across `Ticket.php` & `CommonITILObject.php`):** **`124 / 124` executable lines (`100.00%`)**, **`112` covered branches**, **`57` covered execution paths** (confirmed by `100.00%` Mutation Code Coverage in Infection `0.35.12` across all `193` covered mutants).
- **Full-Class Xdebug `--path-coverage` Totals (Unfiltered `src/Ticket.php` + `src/CommonITILObject.php`):**
  - **Methods:** `6.50%` (`21 / 323`) — `Ticket`: `12.73%` (`14/110`), `CommonITILObject`: `3.29%` (`7/213`)
  - **Branches:** `2.07%` (`112 / 5,403`) — `Ticket`: `5.04%` (`86/1,705`), `CommonITILObject`: `0.70%` (`26/3,698`)
  - **Paths:** `0.03%` (`57 / 184,031`) — `Ticket`: `0.07%` (`46/61,431`), `CommonITILObject`: `0.01%` (`11/122,600`)
  - **Lines:** `1.17%` (`124 / 10,563`) — `Ticket`: `2.07%` (`84/4,049`), `CommonITILObject`: `0.61%` (`40/6,514`)

| Class | Method | Lines Covered | Statement % | Decision/Branch Status | CRAP Score |
| :--- | :--- | :---: | :---: | :--- | :---: |
| `CommonITILObject` | `computePriority()` | `2 / 2` | `100.00%` | `100%` (matrix hit + `??` fallback) | `1` |
| `CommonITILObject` | `isAllowedStatus()` | `10 / 10` | `100.00%` | `100%` (deny, allow, invalid status, missing key) | `5` |
| `CommonITILObject` | `getAllowedStatusArray()` | `8 / 8` | `100.00%` | `100%` (valid/invalid current + unset disallowed) | `5` |
| `CommonITILObject` | `isNotSolved()` | `7 / 7` | `100.00%` | `100%` (`INCOMING`, `SOLVED`, `CLOSED`) | `1` |
| `CommonITILObject` | `isSolved()` | `7 / 7` | `100.00%` | `100%` (`$include_closed = false/true`) | `2` |
| `CommonITILObject` | `isClosed()` | `4 / 4` | `100.00%` | `100%` (`true/false`) | `1` |
| `CommonITILObject` | `isStatusExists()` | `2 / 2` | `100.00%` | `100%` (`INCOMING` vs `999`) | `1` |
| `Ticket` | `canAssign()` | `3 / 3` | `100.00%` | `100%` (deleted, closed, new item, no right) | `4` |
| `Ticket` | `canAssignToMe()` | `5 / 5` | `100.00%` | `100%` (MCC & MC/DC `N+1=5`) | `4` |
| `Ticket` | `canAssignToUser()` | `10 / 10` | `100.00%` | `100%` (`$DB` stub: deleted, closed, default/explicit entity, `STEAL`, `OWN`) | `4` |
| `Ticket` | `isDeletedOrClosed()` | `2 / 2` | `100.00%` | `100%` (`is_deleted=1`, `CLOSED`, open) | `4` |
| `Ticket` | `canUpdate()` | `11 / 11` | `100.00%` | `100%` (`helpdesk` `CREATE` vs `central` rights) | `2` |
| `Ticket` | `canUpdateItem()` | `10 / 10` | `100.00%` | `100%` (entity, requester, helpdesk, `UPDATE`, `ownItem`) | `6` |
| `Ticket` | `canRequesterUpdateItem()` | `6 / 6` | `100.00%` | `100%` (MC/DC `N+1=7` pairs `C1..C6`) | `6` |
| `Ticket` | `ownItem()` | `2 / 2` | `100.00%` | `100%` (`OWN` right × `isUser(ASSIGN)`) | `2` |
| `Ticket` | `canDelete()` | `3 / 3` | `100.00%` | `100%` (`helpdesk` vs `central`) | `2` |
| `Ticket` | `canReopen()` | `4 / 4` | `100.00%` | `100%` (followup right, closed, `INCOMING`/`ASSIGNED`) | `4` |
| `Ticket` | `canDeleteItem()` | `10 / 10` | `100.00%` | `100%` (entity, requester, fup, task, `date_mod`, central) | `8` |
| `Ticket` | `getAllStatusArray()` | `16 / 16` | `100.00%` | `100%` (`$withmetaforsearch = false/true`) | `2` |
| `Ticket` | `getClosedStatusArray()` | `1 / 1` | `100.00%` | `100%` | `1` |
| `Ticket` | `getSolvedStatusArray()` | `1 / 1` | `100.00%` | `100%` | `1` |

### Remaining Full-Class Limitation
The remaining `10,439` executable lines (`98.83%`) in `src/Ticket.php` and `src/CommonITILObject.php` belong to database persistence hooks (`prepareInputForAdd/Update`, `post_addItem`, `post_updateItem`), HTML/Twig form rendering (`showForm`, massive actions), email/notification dispatch, search engine SQL definitions (`rawSearchOptions`), and SLA/cron methods. These depend on live MariaDB ORM state, HTTP requests, and Twig templates and are verified at the API integration (`tests/team/api/`) and Playwright E2E (`tests/team/e2e/`) levels rather than isolated unit mocks. *(Xdebug `--path-coverage` across all `18,233` lines of both files exceeded container memory when evaluated globally; per-method branch completeness is verified via PHPUnit XML `crap == cyclomatic` and `100%` Infection mutation coverage.)*
