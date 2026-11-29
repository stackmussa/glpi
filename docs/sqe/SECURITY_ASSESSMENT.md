# Defensive Security Assessment, OWASP ZAP Passive Scan & Dependency Audit — GLPI 12.0.2 (P09)

**Target:** Local SQE instance `http://127.0.0.1:8080` (`http://glpi-sqe-app` on `glpi_sqe_net`, GLPI `12.0.2`, baseline `5b02409c08589067f90f6f1c82c274ab5077b173`)  
**Mode:** OWASP ZAP `2.17.0` passive HTTP scan (`ghcr.io/zaproxy/zaproxy:stable`), passive header/cookie inspection, source-code corroboration, Playwright role-access checks, and lockfile dependency audits (no active exploitation).

---

## 1. Attack Surface & Role Access Matrix

| Surface / Route | Method | `Self-Service` (`id=1`) | `Technician` (`id=6`) | Verified Evidence |
| :--- | :---: | :--- | :--- | :--- |
| `/front/helpdesk.public.php?create_ticket=1` | `GET` / `POST` | **Allowed** (Create ticket) | Allowed | Playwright (`P07`) |
| `/front/ticket.php` | `GET` | **Denied** (Own / no central list) | **Allowed** (All tickets) | Playwright (`P07`) |
| `/front/ticket.form.php?id={id}` | `POST` | No status/assign controls | **Allowed** (Update status `1->2`) | Playwright (`P07`) |
| `/front/config.form.php` | `GET` | **Denied** (`don't have permission`) | Denied (non-admin) | Playwright (`P07`) |
| `/api.php/v2.1/Assistance/Ticket` | `POST` | **Allowed** (`201`) | Allowed | API Suite (`P06`) |
| `/api.php/v2.1/Assistance/Ticket/{id}` | `PATCH` | **Denied** (`500`, state unchanged; `DEF-API-02`) | **Allowed** (`200`, `1->2`) | API Suite (`P06`) |

---

## 2. OWASP ZAP `2.17.0` Passive Scan Results

Executed via containerized ZAP daemon (`glpi-sqe-zap` on Docker network `glpi_sqe_net`) driven by an authenticated Playwright walkthrough ([`zap-passive-walkthrough.mjs`](../../tests/team/security/zap-passive-walkthrough.mjs)) across login, `/Form/Render/1`, and `/front/ticket.php` (before timing out on `select[name="status"]` on `/front/ticket.form.php?id=2`). Raw outputs archived in `tests/team/results/zap-passive-alerts.json` and `tests/team/results/zap-passive-report.html`.

- **Total Alert Instances:** `367` (`High`: `1`, `Medium`: `23`, `Low`: `227`, `Informational`: `116`) — across **15 distinct rule types**:

| Risk | Rule Name | CWE / WASC | Count | Example URL & Evidence | Assessment / Mitigation |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **High** | Vulnerable JS Library | `CWE-1395` | 1 | `/lib/tinymce.js` (`DOMPurify.version = '3.4.12'`) | GLPI bundles TinyMCE/DOMPurify vendor build; verify patched GLPI 12.x release before production deployment. |
| **Medium** | Absence of Anti-CSRF Tokens | `CWE-352` / `WASC-9` | 12 | `/index.php` (`<form action="/front/login.php" method="post">`) | Login/rendered forms on visited routes rely on `_glpi_csrf_token` in hidden inputs or session headers on state-changing endpoints; verify CSRF tokens on all POST forms including `/front/login.php`. |
| **Medium** | Content Security Policy (CSP) Header Not Set | `CWE-693` / `WASC-15` | 6 | `/index.php` | Add strict `Content-Security-Policy` at Apache/reverse-proxy layer to mitigate XSS impact. |
| **Medium** | Missing Anti-clickjacking Header | `CWE-1021` / `WASC-15` | 4 | `/index.php` | Configure `X-Frame-Options: SAMEORIGIN` or CSP `frame-ancestors 'self'`. |
| **Medium** | Application Error Disclosure | `CWE-550` / `WASC-13` | 1 | `/front/locale.php?domain=glpi&lang=en_GB` (`Unknown table`) | Signature match inside localization JSON payload (false positive for runtime SQL error, though locale/error verbosity should be audited). |
| **Low** | X-Content-Type-Options Header Missing | `CWE-693` / `WASC-15` | 53 | `/lib/fuzzy.js`, static assets | Set `Header always set X-Content-Type-Options "nosniff"` in Apache config. |
| **Low** | Server Leaks Version Information via `Server` | `CWE-497` / `WASC-13` | 54 | `/lib/base.css` (`Apache/2.4.71 (Debian)`) | Set `ServerTokens Prod` and `ServerSignature Off`. |
| **Low** | `X-Debug-Token` Information Leak | `CWE-489` / `WASC-13` | 47 | `/index.php` (`/_profiler/f44c58`) | Caused by `APP_ENV=development` (`glpi-development-env` SQE container); switch to production env before release. |
| **Low** | Timestamp Disclosure - Unix | `CWE-497` / `WASC-13` | 42 | `/lib/base.css` (`1496062992`) | Numeric CSS/asset constants (informational noise / low impact). |
| **Low** | Server Leaks Information via `X-Powered-By` | `CWE-497` / `WASC-13` | 28 | `/index.php` (`PHP/8.4.28`) | Set `expose_php = Off` in `php.ini`. |
| **Low** | Cookie without `SameSite` Attribute | `CWE-1275` / `WASC-13` | 3 | `/index.php` (`Set-Cookie: glpi_...; path=/; HttpOnly`) | Configure `session.cookie_samesite=Lax` and `Secure` behind HTTPS. |
| **Info** | Suspicious Comments (`110`), Session Management (`3`), Auth Request (`2`), Modern Web App (`1`) | `CWE-615` (etc.) | 116 | `/lib/fuzzy.js`, `/front/login.php` | Informational baselines from ZAP passive rules; strip source comments from production JS bundles. |

---

## 3. Server-Side Security Controls Corroborated

1. **Session Cookie Attributes (`GET /index.php`):** `HttpOnly` is enforced on the `glpi_*` session cookie (protects from `document.cookie` JS access). `SameSite` and `Secure` require HTTPS + PHP session hardening.
2. **Server-Side Role & Status-Matrix Enforcement ([`src/Ticket.php:581-595`](../../src/Ticket.php#L581-L595), [`src/CommonITILObject.php:3879-3900`](../../src/CommonITILObject.php#L3879-L3900)):**
   - `Ticket::canUpdateItem()` denies `helpdesk` (`Self-Service`) updates unless `canRequesterUpdateItem()` holds, and `glpi_profiles.ticket_status` sets `0` for all cross-status transitions for `Self-Service`.
   - Verified dynamically via `P06` API tests (`PATCH` by `sqe_selfservice` failed and left `status = 1` unchanged) and `P07` Playwright role checks.

---

## 4. Dependency Audit Results

- **PHP (`composer audit --locked` inside `glpi-sqe-app`, saved in `tests/team/results/composer-audit.txt`):**
  - **10 security advisories affecting 2 packages:**
    1. `twig/twig` (`< 3.31.1`): 9 advisories (`CVE-2026-133763`..`CVE-2026-133768`, `CVE-2026-133770`..`CVE-2026-133772` — Twig sandbox policy bypasses & macro autoescaping). **Triage:** Medium/High; upgrade `twig/twig` to `>= 3.31.1` via upstream GLPI patch.
    2. `twig/markdown-extra` (`< 3.31.1`): 1 advisory (`CVE-2026-133773` — unbounded converter memoisation). **Triage:** Low/Medium; upgrade with `twig/twig`.
- **JavaScript (`npm audit --package-lock-only`, saved in `tests/team/results/npm-audit.json`):**
  - **13 moderate severity vulnerabilities** in dev-only tooling (`@typescript-eslint/eslint-plugin`, `@typescript-eslint/utils`, `editorconfig` -> `minimatch`). **Triage:** Low runtime risk (`devDependencies` only, not shipped to browser); update `devDependencies` in future maintenance.
