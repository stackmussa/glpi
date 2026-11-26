# SonarQube (P11) & Mutation Testing (P12) Status

## P11 — SonarQube Static Analysis
- **Status:** `BLOCKED` (Disk space constraint: `E:` has `2.76 GB` free and `C:` has `1.75 GB` free; pulling `sonarqube:community` + Elasticsearch storage risks exhausting disk space).
- **Prepared Config:** [sonar-project.properties](../../sonar-project.properties)
- **Hand-Calculated Complexity Ready for Comparison:** `Ticket::canAssignToMe()` (`M = E - N + 2P = 12 - 9 + 2 = 5`), documented in [WHITEBOX_CFG_MCDC.md](./WHITEBOX_CFG_MCDC.md).
- **Reproducible Command (once >= 5 GB free on `E:`):**
  ```powershell
  docker run -d --name glpi-sqe-sonar -p 127.0.0.1:9000:9000 sonarqube:community
  docker run --rm --network host -v "E:\S5\SQE\Project\glpi:/usr/src" sonarsource/sonar-scanner-cli
  ```

## P12 — Mutation Testing & Custom Operators
- **Status:** `BLOCKED` (`infection/infection` is not installed in `vendor/bin/infection`, and modifying `composer.json`/`composer.lock` is avoided to keep baseline dependencies clean).
- **Designed Custom Mutation Operators (for `BR-02` & `BR-03`):**
  1. **`StealVsOwnSwap`:** Mutates `Ticket::STEAL` ↔ `Ticket::OWN` in `Ticket::canAssignToMe()` (`src/Ticket.php:182-183`) to verify MC/DC tests distinguish stealing an assigned ticket from owning an unassigned ticket.
  2. **`ClosedGuardBypass`:** Negates `$this->isDeletedOrClosed()` in `Ticket::canAssignToMe()` (`src/Ticket.php:178`) to verify closed/deleted tickets cannot be assigned.
