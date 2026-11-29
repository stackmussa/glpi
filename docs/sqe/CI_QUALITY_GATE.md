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
   - Verified green on `sqe-final` across Run `#9` (`9d94a9c670`, [`46264740535`](https://github.com/stackmussa/glpi/actions/runs/46264740535)), Run `#10` (`d614a371af`, [`46270085684`](https://github.com/stackmussa/glpi/actions/runs/46270085684)), and Run `#12` (`f3b3f32cac`, [`46272293029`](https://github.com/stackmussa/glpi/actions/runs/46272293029)): all `3` jobs passed (`unit-whitebox-and-mutation`, `openapi-generator-check`, `sonarqube-quality-gate`) and uploaded `sqe-final` to [`stackmussa_glpi`](https://sonarcloud.io/project/overview?id=stackmussa_glpi) (`Quality Gate: OK`).

---

## 3. Branch & PR Check Recovery Summary (Phase A–G)

| Branch / PR | Previous Checks | Root Cause & Resolution | Owner / Status |
| :--- | :---: | :--- | :--- |
| **`sqe-final`** (`f3b3f32cac`) | `4/4` | Updated `vars.SONAR_HOST_URL` + `@v8.5.1` (`9d94a9c670`), added `3` `#` licence headers (`d614a371af`), merged PR #11 (`f3b3f32cac`). | **Fixed on `sqe-final`** (`Run #12` `4/4` green) |
| **`zain/sqe-final` — PR #11** (`53fd75be10`) | `12/15` -> **`15/15`** | Merged `origin/sqe-final` (`d614a371af`), cleared `sonarqube-quality-gate` and `Lint on PHP 8.3/8.5`, merged into `sqe-final` (`f3b3f32cac`). | **Fixed & Merged** (`15/15` PASS) |
| **`sqe-mussa` — PR #3** (`7231dd05a3`) | `11/14` *(closed)* | Historical PR #3 failed pre-PR #11 ESLint, pre-Phase-B licence headers, and pre-`vars.SONAR_HOST_URL`; all resolved on `sqe-final` and synced via fast-forward. | **Fixed on `sqe-final`; `sqe-mussa` synced (`--ff-only`)** |
| **`sqe-nisar` — PR #2** (`9b34275e50`) | `11/15` *(closed)* | Historical PR #2 lacked Mussa's `generate_from_openapi.py`, `php-cs-fixer` (`5` files), licence headers, and SonarCloud vars; all resolved on `sqe-final` and synced via fast-forward. | **Fixed on `sqe-final`; `sqe-nisar` synced (`--ff-only`)** |
| **`zain/review-fixes` — PR #1** (`ad1d9ae4bd`) | `9/12` *(open)* | Fails `.github/workflows/commit-authorship.yml` (`Claude Sonnet 5.5 <noreply@anthropic.com>` matching `@anthropic\.com`) plus pre-PR #11 lint/headers. Preserved **100% untouched** (superseded by PR #11). | **Still Failing / Untouched** |

- **`.github/workflows/ci.yml` (`Lint on PHP 8.3 / 8.5` → `tools:licence_headers_check`):** Fixed exact `tools/HEADER` `#` headers on `docker-compose.sqe.yml`, `openapi/glpi-tickets-sqe.openapi.yaml`, and `scripts/team/mutation/run_infection.sh` (`d614a371af`), verified cleanly in PR #11 (`Lint on PHP 8.3` & `Lint on PHP 8.5` **PASS**). Local Windows in-container Docker re-run was blocked by `0.12 GB` free space on `C:` (`pagefile.sys = 8.44 GB`), while native Windows checks (`PyYAML`, `generate_from_openapi.py`, `tools/HEADER` parity) and GitHub Actions Linux checks (`15/15` PR #11, `4/4` `Run #12`) all passed.

---

## 4. Local Gate Verification (`verify_sqe_gate.php`)

- **YAML Syntax Validation:** `PyYAML` `yaml.safe_load` passes cleanly (`jobs: ['unit-whitebox-and-mutation', 'openapi-generator-check', 'sonarqube-quality-gate']`, `branches: ['sqe-final', 'sqe-mussa', 'main', '12.0/bugfixes']`).
- **Local Gate Policy Checks:** Enforces `4/4` custom AST mutators killed, Infection Covered MSI `>= 80%`, valid OpenAPI generated vectors, and SonarQube bug/quality-gate bounds (`--max-bugs=0` blocks with `exit 1`; `--min-msi=99` verified against measured MSI).
