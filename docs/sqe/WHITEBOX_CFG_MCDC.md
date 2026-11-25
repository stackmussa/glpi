# White-Box Analysis: CFG, Cyclomatic Complexity, MCC & MC/DC

**Module:** `src/Ticket.php` & `src/CommonITILObject.php` (GLPI `12.0.2`)  
**Unit Test Suite:** [TicketBusinessRulesTest.php](../../tests/team/unit/TicketBusinessRulesTest.php)

---

## 1. Control Flow Graph (CFG) & Hand-Calculated Cyclomatic Complexity

### Target Function: `Ticket::canAssignToMe()` (`src/Ticket.php:174-185`)

```php
public function canAssignToMe()
{
    if ($this->isDeletedOrClosed()) {            // D1
        return false;                            // N2
    }
    return (Session::haveRight(self::$rightname, self::STEAL)          // D2
          || (Session::haveRight(self::$rightname, self::OWN)          // D3
              && ($this->countUsers(CommonITILActor::ASSIGN) == 0)));  // D4
}
```

```mermaid
flowchart TD
    N1["Entry: canAssignToMe()"] --> D1{"D1: isDeletedOrClosed()?"}
    D1 -->|True| N2["Return false"]
    D1 -->|False| D2{"D2: haveRight(STEAL)?"}
    D2 -->|True| N3["Return true"]
    D2 -->|False| D3{"D3: haveRight(OWN)?"}
    D3 -->|False| N4["Return false"]
    D3 -->|True| D4{"D4: countUsers(ASSIGN) == 0?"}
    D4 -->|True| N3
    D4 -->|False| N4
    N2 --> N5["Exit"]
    N3 --> N5
    N4 --> N5
```

- **Nodes (`N`):** `8` (`N1`, `D1`, `N2`, `D2`, `N3`, `D3`, `N4`, `D4`, `N5` — wait: counting explicitly: `N1`, `D1`, `D2`, `D3`, `D4`, `N2`, `N3`, `N4`, `N5` = **9 nodes**).
- **Edges (`E`):** `12` (`N1->D1`, `D1->N2`, `D1->D2`, `D2->N3`, `D2->D3`, `D3->N4`, `D3->D4`, `D4->N3`, `D4->N4`, `N2->N5`, `N3->N5`, `N4->N5` = **12 edges**).
- **Connected Components (`P`):** `1`.
- **Cyclomatic Complexity:**
  - Graph formula: `M = E - N + 2P = 12 - 9 + 2(1) = 5`
  - Decision-point formula: `M = D + 1 = 4 + 1 = 5` (`D1`, `D2`, `D3`, `D4`)
- This hand-calculated `M = 5` will be compared against SonarQube's complexity metric in **P11**.

---

## 2. Multiple Condition Coverage (MCC) Truth Table — `BR-02`

Decision: `Outcome = C1 && (C2 || (C3 && C4))`
- `C1`: `!isDeletedOrClosed()`
- `C2`: `haveRight(STEAL)`
- `C3`: `haveRight(OWN)`
- `C4`: `countUsers(ASSIGN) == 0`

| Row | `C1` | `C2` | `C3` | `C4` | Outcome | Short-Circuit / Notes |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | F | F | F | F | **F** | `C1=F` short-circuits |
| 2 | F | F | F | T | **F** | `C1=F` short-circuits |
| 3 | F | F | T | F | **F** | `C1=F` short-circuits |
| 4 | F | F | T | T | **F** | `C1=F` short-circuits |
| 5 | F | T | F | F | **F** | `C1=F` short-circuits |
| 6 | F | T | F | T | **F** | `C1=F` short-circuits |
| 7 | F | T | T | F | **F** | `C1=F` short-circuits |
| 8 | F | T | T | T | **F** | `C1=F` short-circuits |
| 9 | T | F | F | F | **F** | `open_no_rights_unassigned` (with `C4=F/T`) |
| 10 | T | F | F | T | **F** | `open_no_rights_unassigned` |
| 11 | T | F | T | F | **F** | `open_own_fails_when_assigned` |
| 12 | T | F | T | T | **T** | `open_own_when_unassigned` |
| 13 | T | T | F | F | **T** | `open_steal_when_assigned` |
| 14 | T | T | F | T | **T** | `C2=T` short-circuits |
| 15 | T | T | T | F | **T** | `C2=T` short-circuits |
| 16 | T | T | T | T | **T** | `C2=T` short-circuits |

---

## 3. MC/DC Independence Pairs Derived from MCC (`N + 1 = 5` Test Cases)

| Condition | Pair (Row A vs Row B) | Only Condition Varying | Outcome A → B | Mapped Test Case |
| :---: | :---: | :---: | :---: | :--- |
| **`C1`** | Row 13 (`T,T,F,F`) vs Row 5 (`F,T,F,F`) | `C1` (`T` vs `F`) | `T` → `F` | `open_steal_when_assigned` vs `deleted_blocks_even_with_steal` / `closed_blocks_even_with_steal` |
| **`C2`** | Row 13 (`T,T,F,F`) vs Row 9/11 (`T,F,T,F`) | `C2` (`T` vs `F`) | `T` → `F` | `open_steal_when_assigned` vs `open_own_fails_when_assigned` |
| **`C3`** | Row 12 (`T,F,T,T`) vs Row 10 (`T,F,F,T`) | `C3` (`T` vs `F`) | `T` → `F` | `open_own_when_unassigned` vs `open_no_rights_unassigned` |
| **`C4`** | Row 12 (`T,F,T,T`) vs Row 11 (`T,F,T,F`) | `C4` (`T` vs `F`) | `T` → `F` | `open_own_when_unassigned` vs `open_own_fails_when_assigned` |
