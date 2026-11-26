# Defensive Security Assessment & Dependency Audit — GLPI 12.0.2 (P09)

**Target:** Local SQE instance `http://127.0.0.1:8080` (GLPI `12.0.2`, baseline `5b02409c08589067f90f6f1c82c274ab5077b173`)  
**Mode:** Passive HTTP inspection, source-code corroboration, Playwright role-access checks, and lockfile dependency audits (no active exploitation).

---

## 1. Attack Surface & Role Access Matrix

| Surface / Route | Method | `Self-Service` (`id=1`) | `Technician` (`id=6`) | Verified Evidence |
| :--- | :---: | :--- | :--- | :--- |
| `/Form/Render/1` | `GET` / `POST` | **Allowed** (Create ticket) | Allowed | Playwright (`P07`) |
| `/front/ticket.php` | `GET` | Own tickets only | **Allowed** (All tickets) | Playwright (`P07`) |
| `/front/ticket.form.php?id={id}` | `POST` | No status/assign controls | **Allowed** (Update status `1->2`) | Playwright (`P07`) |
| `/front/config.form.php` | `GET` | **Denied** (`don't have permission`) | Denied (non-admin) | Playwright (`P07`) |
| `/api.php/v2.1/Assistance/Ticket` | `POST` | **Allowed** (`201`) | Allowed | API Suite (`P06`) |
| `/api.php/v2.1/Assistance/Ticket/{id}` | `PATCH` | **Denied** (`500`, state unchanged; `DEF-API-02`) | **Allowed** (`200`, `1->2`) | API Suite (`P06`) |

---

## 2. Security Controls Reviewed & Corroborated

1. **Session Cookie & HTTP Response Headers (Observed on `GET /index.php`):**
   - `Set-Cookie`: `glpi_...=...; path=/; HttpOnly` — `HttpOnly` is enforced (protects session cookie from `document.cookie` JS access).
   - **Observations:** `SameSite` and `Secure` attributes are not set on `http://127.0.0.1:8080`; `X-Powered-By: PHP/8.4.28` and `X-Debug-Token` (`/_profiler/`) are exposed because `glpi-sqe-app` uses `glpi-development-env`. Recommendation: disable `APP_ENV=development` profiler and `expose_php=Off` in production.
2. **Server-Side Role & Status-Matrix Enforcement (`src/Ticket.php:581-595`, `src/CommonITILObject.php:3879-3900`):**
   - `Ticket::canUpdateItem()` explicitly denies `helpdesk` (`Self-Service`) updates unless `canRequesterUpdateItem()` holds, and `glpi_profiles.ticket_status` sets `0` for all cross-status transitions for `Self-Service`.
   - Corroborated via `P06` API tests (`PATCH` by `sqe_selfservice` failed and left `status = 1` unchanged) and `P07` Playwright role tests.

---

## 3. Dependency Audit Results

- **PHP (`composer audit --locked` inside `glpi-sqe-app`, saved in `tests/team/results/composer-audit.txt`):**
  - **10 security advisories affecting 2 packages:**
    1. `twig/twig` (`< 3.31.1`): 9 advisories (`CVE-2026-133763`..`CVE-2026-133768`, `CVE-2026-133770`..`CVE-2026-133772` — Twig sandbox policy bypasses & macro autoescaping). **Triage:** Medium/High; upgrade `twig/twig` to `>= 3.31.1` via upstream GLPI patch.
    2. `twig/markdown-extra` (`< 3.31.1`): 1 advisory (`CVE-2026-133773` — unbounded converter memoisation). **Triage:** Low/Medium; upgrade with `twig/twig`.
- **JavaScript (`npm audit --package-lock-only`, saved in `tests/team/results/npm-audit.json`):**
  - **13 moderate severity vulnerabilities** in dev-only tooling (`@typescript-eslint/eslint-plugin`, `@typescript-eslint/utils`, `editorconfig` -> `minimatch`). **Triage:** Low runtime risk (devDependencies only, not shipped to browser); update devDependencies in future maintenance.

---

## 4. OWASP ZAP Passive Scan Status

- **Status:** OWASP ZAP is not installed locally on this Windows host. Passive HTTP header/cookie inspection and Playwright role-access verification were executed and recorded above.
- **Reproducible ZAP Passive Command (when `ghcr.io/zaproxy/zaproxy:stable` is pulled):**
  ```powershell
  docker run --rm --network host ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://127.0.0.1:8080 -J zap-passive-report.json
  ```
