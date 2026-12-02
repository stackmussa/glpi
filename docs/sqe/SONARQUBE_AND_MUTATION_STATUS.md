# SonarQube (P11) & Mutation Testing (P12) Status

**Status: `PASS` (Verified Locally in Docker & Remotely on GitHub Actions `Run #13` + SonarCloud)**

- **P11 — SonarQube Static Analysis (Local + Cloud):**
  - Executed local `sonarqube:community` (`26.11.0.134175`) + `sonarsource/sonar-scanner-cli` (`8.5.0.16571`) on `glpi-sqe-tickets` (`11` targeted issues, `16,425` NCLOC, `2,919` cyclomatic complexity).
  - Configured and verified **SonarQube Cloud** ([`stackmussa_glpi`](https://sonarcloud.io/project/overview?id=stackmussa_glpi), org `stackmussa`) via GitHub Actions `SQE Quality Gate` Run `#13` ([`46274537846`](https://github.com/stackmussa/glpi/actions/runs/46274537846) on `sqe-final` `59f6fcfdce`), Quality Gate `OK`, `0.1%` project-wide line coverage `145/136,695` imported from `unit-clover.xml`, `12.0/bugfixes` baseline `1,485,068` NCLOC / `1,207` issues.
  - Full report & complexity comparison (`M = 5` CFG vs `Ticket.php` complexity `884`): [SONARQUBE_REPORT.md](./SONARQUBE_REPORT.md).
  - Raw local outputs: `tests/team/results/sonarqube-metrics.json`, `tests/team/results/sonarqube-issues-and-files.json`.

- **P12 — Mutation Testing & Custom AST Operators:**
  - Executed **Infection `0.35.12`** (`.sqe-tools/infection.phar`) achieving **`192 / 193` killed (`99.48%` Covered Code MSI, `100.00%` mutation coverage across `19` targeted methods, `1` equivalent `RoundingFamily` `ceil`)** + `60` uncovered `canViewItem()` mutants sampled in `tests/team/results/infection-survivors-sample.txt`.
  - Executed **`4 / 4` custom `nikic/php-parser` AST operators KILLED** (`CM-01-StealVsOwnSwap`, `CM-02-ClosedGuardBypass`, `CM-03-StatusMatrixAllowAll`, `CM-04-RequesterFollowupBypass`).
  - Full report & 17-mutant triage: [MUTATION_TESTING_REPORT.md](./MUTATION_TESTING_REPORT.md).
