# CI Quality Gate & Merge Enforcement Report (P13)

**Workflow Definition:** [`.github/workflows/sqe-quality-gate.yml`](../../.github/workflows/sqe-quality-gate.yml)  
**Local Gate Verifier:** [`scripts/team/ci/verify_sqe_gate.php`](../../scripts/team/ci/verify_sqe_gate.php)  
**Raw Verification Log:** `tests/team/results/ci-gate-verification.txt`

---

## 1. Reviewer Defect Fixed in `.github/workflows/sqe-quality-gate.yml` (Line 55)

Earlier GitHub Actions runs (`#1`–`#4`) failed immediately at workflow parse time with:
`Invalid workflow file: .github/workflows/sqe-quality-gate.yml#L55 — Unrecognized named-value: 'secrets'. Located at position 1 within expression: secrets.SONAR_TOKEN != '' && secrets.SONAR_HOST_URL != ''`

**Corrections Applied:**
1. **Removed invalid job-level `secrets` condition (line 55):** GitHub Actions forbids `secrets.*` in job-level `if:`. Moved secret validation into a step inside `sonarqube-quality-gate` using `env: SONAR_TOKEN / SONAR_HOST_URL`.
2. **No silent SonarQube bypass:** Instead of skipping `sonarqube-quality-gate`, the validation step explicitly fails (`::error::` + `exit 1`) if `SONAR_TOKEN` or `SONAR_HOST_URL` is unconfigured, guaranteeing missing credentials are surfaced loudly rather than producing a false green status.
3. **Updated PR target branches:** Added `sqe-final` and `sqe-mussa` alongside `[main, 12.0/bugfixes]` (replacing stale `sqe-work`), plus `workflow_dispatch`.
4. **Fixed CI workspace portability:** Updated `run_custom_mutators.php` to stage its temp workspace dynamically (`sys_get_temp_dir()`) when `/tmp/sqe-mut` is absent (for GitHub Actions `ubuntu-latest`), fixed Infection's `--coverage=results/coverage-xml` relative path in `sqe-quality-gate.yml`, and expanded Infection targets to all covered `Ticket` / `CommonITILObject` methods.

---

## 2. Workflow Architecture (Zero `continue-on-error` / Zero `|| true`)

1. **`unit-whitebox-and-mutation`** (PHP `8.4` + Xdebug):
   - Runs PHPUnit team suite (`tests/team/phpunit.team.xml`) with Clover XML, Coverage XML, and JUnit XML.
   - Executes [`scripts/team/mutation/run_custom_mutators.php`](../../scripts/team/mutation/run_custom_mutators.php) and fails (`exit 1`) unless `killed === total` and `total >= 4`.
   - Runs Infection `0.35.12` across all `21` covered methods (`--min-msi=80 --min-covered-msi=80`).
2. **`openapi-generator-check`** (Python `3.13`):
   - Validates [`openapi/glpi-tickets-sqe.openapi.yaml`](../../openapi/glpi-tickets-sqe.openapi.yaml) and regenerates EP/BVA vectors into `tests/team/results/ci_generated_api_data.json`.
3. **`sonarqube-quality-gate`** (`needs: unit-whitebox-and-mutation`):
   - Downloads `sqe-unit-mutation-reports` artifact (`unit-clover.xml`).
   - Validates `secrets.SONAR_TOKEN` and `vars.SONAR_HOST_URL` (`https://sonarcloud.io`) explicitly at step level (fails with `::error::` if missing), then executes `SonarSource/sonarqube-scan-action@v8.5.1` with `-Dsonar.qualitygate.wait=true`.
   - Verified green on `sqe-final` commit `9d94a9c670` in Run `#9` ([46264740535](https://github.com/stackmussa/glpi/actions/runs/46264740535)): all `3` jobs (`unit-whitebox-and-mutation`, `openapi-generator-check`, `sonarqube-quality-gate`) passed and uploaded `sqe-final` to [`stackmussa_glpi`](https://sonarcloud.io/project/overview?id=stackmussa_glpi).

---

## 3. Investigation of PR #1 & Lint / Licence Header Fixes

Inspection of PR #1 (`zain/review-fixes` → `sqe-mussa` by `Zain-Shykh`, left **Open / NOT merged**) showed two upstream GLPI workflow failures:
1. **`.github/workflows/commit-authorship.yml` (`Commit authorship gate / Verify commit authorship`):** Upstream GLPI enforces human-only commit authorship/co-authorship on `pull_request_target` using a regex denylist (`@anthropic\.com`, `^claude`, etc.). Commits `e1d1b2d`–`ad1d9ae` on `zain/review-fixes` (and `sqe-zain`) include `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`, causing `commit-authorship.yml` to fail in 4 seconds. Per branch-protection rules, `sqe-zain` and `zain/review-fixes` are preserved untouched without silently rewriting history.
2. **`.github/workflows/ci.yml` (`Lint on PHP 8.3 / 8.5` → `tools:licence_headers_check`):** Checked `tools/HEADER` compliance across custom files and flagged missing/outdated `#` headers on `docker-compose.sqe.yml`, `openapi/glpi-tickets-sqe.openapi.yaml`, and `scripts/team/mutation/run_infection.sh` (alongside team PHP files). Exact GLPI GPLv3 headers matching `tools/HEADER` have now been applied to all three files on `sqe-final`.

---

## 4. Local Gate Verification (`verify_sqe_gate.php`)

- **YAML Syntax Validation:** `PyYAML` `yaml.safe_load` passes cleanly (`jobs: ['unit-whitebox-and-mutation', 'openapi-generator-check', 'sonarqube-quality-gate']`, `branches: ['sqe-final', 'sqe-mussa', 'main', '12.0/bugfixes']`).
- **Local Gate Policy Checks:** Enforces `4/4` custom AST mutators killed, Infection Covered MSI `>= 80%`, valid OpenAPI generated vectors, and SonarQube bug/quality-gate bounds (`--max-bugs=0` blocks with `exit 1`; `--min-msi=99` verified against measured MSI).
