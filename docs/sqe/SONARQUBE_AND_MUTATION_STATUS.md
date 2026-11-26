# SonarQube (P11) & Mutation Testing (P12) Status

**Status: `PASS` (Previously Blocked by Disk Space / Missing Runner — Now Executed & Archived)**

- **P11 — SonarQube Static Analysis:**
  - Executed `sonarqube:community` (`26.11.0.134175`) + `sonarsource/sonar-scanner-cli` (`8.5.0.16571`) on `glpi-sqe-tickets`.
  - Full report & complexity comparison (`M = 5` CFG vs `Ticket.php` complexity `884`): [SONARQUBE_REPORT.md](./SONARQUBE_REPORT.md).
  - Raw outputs: `tests/team/results/sonarqube-metrics.json`, `tests/team/results/sonarqube-issues-and-files.json`.

- **P12 — Mutation Testing & Custom AST Operators:**
  - Executed **Infection `0.35.12`** (`.sqe-tools/infection.phar`) achieving **`77 / 78` killed (`98.72%` Covered Code MSI, `100.00%` coverage)** plus `35` uncovered sibling mutants analyzed in `tests/team/results/infection-survivors-sample.txt`.
  - Executed **`3 / 3` custom `nikic/php-parser` AST operators KILLED** (`CM-01-StealVsOwnSwap`, `CM-02-ClosedGuardBypass`, `CM-03-StatusMatrixAllowAll`).
  - Full report & 16-mutant analysis: [MUTATION_TESTING_REPORT.md](./MUTATION_TESTING_REPORT.md).
