# CI Quality Gate & Merge Enforcement Report (P13)

**Workflow Definition:** [`.github/workflows/sqe-quality-gate.yml`](../../.github/workflows/sqe-quality-gate.yml)  
**Local Gate Verifier:** [`scripts/team/ci/verify_sqe_gate.php`](../../scripts/team/ci/verify_sqe_gate.php)  
**Raw Verification Log:** `tests/team/results/ci-gate-verification.txt`

---

## 1. CI Quality Gate Architecture

The pull-request workflow targets `[sqe-work, main, 12.0/bugfixes]` with zero `continue-on-error` and zero `|| true` bypasses across three jobs:

1. **`unit-whitebox-and-mutation`** (PHP `8.4` + Xdebug):
   - Runs PHPUnit team white-box suite (`tests/team/phpunit.team.xml`) and outputs `--coverage-clover` (`unit-clover.xml`) + `--coverage-xml` + JUnit XML.
   - Executes [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) and fails (`exit 1`) unless `killed === total` and `total >= 3`.
   - Runs Infection `0.35.12` on the scoped `Ticket` / `CommonITILObject` business rules with hard exit thresholds **`--min-msi=80 --min-covered-msi=80`**.
2. **`openapi-generator-check`** (Python `3.13`):
   - Validates `docs/sqe/openapi_tickets_sqe.yaml` / spec and regenerates EP/BVA test vectors (`scripts/team/generate_api_data/generate_from_openapi.py`).
3. **`sonarqube-quality-gate`** (`needs: unit-whitebox-and-mutation`):
   - Runs `SonarSource/sonarqube-scan-action@v4` with `-Dsonar.qualitygate.wait=true` when `SONAR_TOKEN` and `SONAR_HOST_URL` repository secrets are configured.

---

## 2. Local Gate Verification (Failing / Blocked vs Passing)

Verified locally inside `glpi-sqe-app` (`php /var/www/glpi/scripts/team/ci/verify_sqe_gate.php`) and YAML-validated via Python `PyYAML`:

- **YAML Syntax Validation:**
  `python -c "import yaml; y=yaml.safe_load(open('.github/workflows/sqe-quality-gate.yml'))..."` → `YAML VALID jobs: ['unit-whitebox-and-mutation', 'openapi-generator-check', 'sonarqube-quality-gate']`
- **Test A (Blocked by Upstream Static Analysis Bug — `--max-bugs=0`):**
  - Observed: `SonarQube bugs 1 > allowed 0` (`src/Glpi/Api/HL/Controller/ITILController.php:2346` `php:S4824`) → **`GATE RESULT: BLOCKED / FAILED` (`exit 1`)**.
- **Test B (Blocked by Strict Mutation Threshold — `--min-msi=99`):**
  - Observed: `Infection MSI 98.72% < 99.00% threshold` (1 domain-equivalent `round->ceil` survivor) → **`GATE RESULT: BLOCKED / FAILED` (`exit 1`)**.
- **Test C (Configured SQE Baseline Policy — `--min-msi=80 --min-custom=3 --max-bugs=1`):**
  - `[1/4]` Custom AST Mutators: **`3/3 KILLED`**
  - `[2/4]` Infection Covered MSI: **`98.72%`** (`>= 80.00%`), Mutation Coverage: **`100.00%`**
  - `[3/4]` OpenAPI EP/BVA Generated File: valid JSON (`3` top-level sections)
  - `[4/4]` SonarQube Quality Gate: **`OK`** (`Bugs: 1 (max 1) | Vulns: 10 | Code Smells: 0`)
  - Result: **`GATE RESULT: PASS` (`exit 0`)**.

---

## 3. Recommended GitHub Branch Protection & Remote PR Status

- **Branch Protection Rules (to apply on GitHub `stackmussa/glpi`):**
  1. Lock `sqe-baseline` (no force pushes, no direct commits — must stay at `5b02409c08589067f90f6f1c82c274ab5077b173`).
  2. Protect `sqe-work` and `main` with **Require a pull request before merging** (`>= 1` approving review) and **Require status checks to pass**: `unit-whitebox-and-mutation`, `openapi-generator-check`.
- **Remote Push & Live PR Status:** **Pending user approval** (per repository rules, nothing has been pushed to `origin` (`https://github.com/stackmussa/glpi`), so live GitHub-hosted runner execution is deferred until the group pushes `sqe-work` and opens a PR).
