# Team SQE Tests (`tests/team/`)

This directory contains **all team-authored tests and fixtures** for SE3002 Software Quality Engineering (Fall 2026) on GLPI `12.0.2`.

> **Separation Rule:** Upstream GLPI tests under `tests/functional/`, `tests/unit/`, and `tests/e2e/` are never counted as team work and must not be modified or copied here.

## Directory Layout

- `unit/` — PHPUnit (`12.5.42` + Xdebug `3.5.3`) white-box unit tests for `BR-01`..`BR-04` and MC/DC pairs (`phpunit.team.xml`)
- `api/` — Python `3.13.5` + `pytest` + `requests` API tests consuming OpenAPI-generated EP & 3-point BVA data
- `integration/` — Cross-workflow & DB persistence integration checks
- `e2e/` — Playwright (`1.63.0`) use-case, keyboard, and role-access tests
- `accessibility/` — Lighthouse & `@axe-core/playwright` scans and before/after comparisons
- `security/` — OWASP ZAP passive scan & dependency audit notes/scripts
- `recovery/` — Controlled failure-and-recovery / idempotency tests
- `fixtures/` — Deterministic synthetic test fixtures (no real user data)

## Windows PowerShell Commands

From `E:\S5\SQE\Project\glpi` (with `E:\Docker\Docker\resources\bin` in `$env:PATH`):

- **Seed synthetic data:** `.\scripts\team\seed\seed_sqe.ps1`
- **Reset synthetic test data:** `.\scripts\team\reset\reset_sqe.ps1`
- **Run team PHPUnit suite:** `docker exec glpi-sqe-app vendor/bin/phpunit -c tests/team/phpunit.team.xml`
