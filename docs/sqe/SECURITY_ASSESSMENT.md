# Defensive Security Assessment — GLPI 12.0.2 (P09)

**Target:** the team's local copy only, with synthetic data and test accounts. GLPI `12.0.2`, integrated on `sqe-final` (`59f6fcfdce`) (`15` ACC checks + ZAP passive walkthrough on Linux; Composer `25` / npm `13` lockfile audits re-verified `2026-11-29` on Windows).
**Method:** passive proxy inspection, source review and normal application actions. No active scan and no exploitation.
**Run:** 2026-11-29. **Raw evidence:** [evidence/rerun-2026-11-29/security/](./evidence/rerun-2026-11-29/security/) and [access/](./evidence/rerun-2026-11-29/access/).

## 1. Attack surface

| Route | Used by | Data involved |
| :--- | :--- | :--- |
| `/index.php`, `/front/login.php`, `/front/logout.php` | Both roles | Credentials, session cookie |
| `/Helpdesk`, `/Form/Render/1`, `/Form/ValidateAnswers`, `/Form/SubmitAnswers` | WF-1 | Title, description, urgency, attachment field |
| `/front/ticket.php`, `/front/ticket.form.php?id={id}`, `/ajax/*` | WF-1 read-back, WF-2 | Ticket fields, actors |
| `/api.php/v2.1/token` | API tests | OAuth client credentials, user password, access token |
| `/api.php/v2.1/Assistance/Ticket[/{id}]` | Both workflows | Ticket fields |
| `/api.php/v2.1/Assistance/Ticket/{id}/TeamMember` | WF-2 assignment | User ids and their role on a ticket |
| `/front/config.form.php` | Neither (control check) | Global configuration |

## 2. Access matrix, verified with Playwright

Spec: [access-matrix.spec.mjs](../../tests/team/e2e/access-matrix.spec.mjs). It records role, action, expected, observed and a screenshot in [access-matrix.json](./evidence/rerun-2026-11-29/access/access-matrix.json). All fifteen matched.

| ID | Role | Action | Expected | Observed | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ACC-01 | Self-Service | Open ticket creation form | HTTP 200 (allowed) | HTTP 200 | [ACC-01.png](./evidence/rerun-2026-11-29/access/ACC-01.png) |
| ACC-02 | Self-Service | Open own ticket | HTTP 200 (allowed) | HTTP 200 | [ACC-02.png](./evidence/rerun-2026-11-29/access/ACC-02.png) |
| ACC-03 | Self-Service | Open another user's ticket | HTTP 403 (denied) | HTTP 403 | [ACC-03.png](./evidence/rerun-2026-11-29/access/ACC-03.png) |
| ACC-04 | Self-Service | Open global configuration | HTTP 403 (denied) | HTTP 403 | [ACC-04.png](./evidence/rerun-2026-11-29/access/ACC-04.png) |
| ACC-05 | Self-Service | Status control on own ticket | absent | absent | [ACC-05.png](./evidence/rerun-2026-11-29/access/ACC-05.png) |
| ACC-06 | Technician | Open central ticket list | HTTP 200 (allowed) | HTTP 200 | [ACC-06.png](./evidence/rerun-2026-11-29/access/ACC-06.png) |
| ACC-07 | Technician | Change status New to Processing | persisted `2` (allowed) | persisted `2` | [ACC-07.png](./evidence/rerun-2026-11-29/access/ACC-07.png) |
| ACC-08 | Technician | Edit assigned technician | disabled (denied) | disabled | [ACC-08.png](./evidence/rerun-2026-11-29/access/ACC-08.png) |
| ACC-09 | Technician | Open global configuration | HTTP 403 (denied) | HTTP 403 | [ACC-09.png](./evidence/rerun-2026-11-29/access/ACC-09.png) |
| ACC-10 | Unauthenticated | Open central ticket list | login required (denied) | login required | [ACC-10.png](./evidence/rerun-2026-11-29/access/ACC-10.png) |
| ACC-11 | Unauthenticated | Open a ticket by id | login required (denied) | login required | [ACC-11.png](./evidence/rerun-2026-11-29/access/ACC-11.png) |
| ACC-12 | Supervisor | Open central ticket list | HTTP 200 (allowed) | HTTP 200 | [ACC-12.png](./evidence/rerun-2026-11-29/access/ACC-12.png) |
| ACC-13 | Supervisor | Edit assigned technician | enabled (allowed) | enabled | [ACC-13.png](./evidence/rerun-2026-11-29/access/ACC-13.png) |
| ACC-14 | Supervisor | Assign the technician and save | technician assigned (read back through the API) | technician assigned | [ACC-14.png](./evidence/rerun-2026-11-29/access/ACC-14.png) |
| ACC-15 | Supervisor | Open global configuration | HTTP 403 (denied) | HTTP 403 | [ACC-15.png](./evidence/rerun-2026-11-29/access/ACC-15.png) |

Self-Service **is allowed** to open `/front/ticket.php`. The list is filtered: it shows the user's own ticket and not a Technician-only ticket (`UC-06 Alt-2`). An earlier version of this document wrongly recorded the route as denied.

## 3. Security controls reviewed

### 3.1 Role checks
- **Source:** [`Ticket::canUpdateItem()`](../../src/Ticket.php#L581) allows the requester only while `canRequesterUpdateItem()` holds ([line 610](../../src/Ticket.php#L610): requester or recipient, not Solved or Closed, no follow-ups, no tasks), then refuses other helpdesk-interface updates.
- **Configuration (read from the database):** Self-Service ticket rights are `5`; Technician rights are `429063` (no `ASSIGN`); Supervisor rights are `523295` (includes `ASSIGN`). The Self-Service status matrix blocks most transitions with `0`. It has **no** `0` entry for `5 -> 6` ([empty_data.php](../../install/empty_data.php#L9102)), so the matrix itself does not block Solved to Closed. We did not test that transition.
- **Observed:** ACC-01 to ACC-15; API `test_07` (Self-Service `PATCH status=5` on a new ticket is refused and the status stays `1`; the HTTP 500 response is [`DEF-API-02`](https://github.com/stackmussa/glpi/issues/5)) and API `test_08` (Self-Service and Technician get HTTP 403 when assigning through `/TeamMember`).
- **Open question, not tested:** `canRequesterUpdateItem()` returns true for a requester on an open ticket. Whether a Self-Service user who is a ticket's linked requester can change fields through the API needs a dedicated test.

### 3.2 CSRF protection
- **Source:** GLPI `12.0.2` does not use a form token. `_glpi_csrf_token` appears nowhere in `src/`, `templates/`, `front/`, `inc/` or `ajax/`. For methods that carry a body, [`CsrfChecker`](../../src/Glpi/Http/CsrfChecker.php#L47) accepts `Sec-Fetch-Site: same-origin` or `none`, rejects `cross-site` and `same-site`, and falls back to comparing `Origin` with `Host`. [`CheckCsrfListener`](../../src/Glpi/Kernel/Listener/ControllerListener/CheckCsrfListener.php#L59) applies it to main requests and skips stateless resources.
- **Observed:** same-origin saves in the test suite succeed.
- **Limit:** rejection of a cross-site request is established by source review only; we did not send one.
- **Note:** a request with neither header is accepted, on the reasoning that it did not come from a browser.

### 3.3 Session cookie
- **Observed (`GET /index.php`):** the `glpi_*` cookie has `HttpOnly`. It has no `SameSite` and no `Secure` attribute.
- **Configuration:** `session.cookie_httponly=1`, `session.cookie_secure=0`, `session.cookie_samesite` empty. The site runs on plain HTTP bound to `127.0.0.1`.

## 4. OWASP ZAP passive scan during the Playwright tests

ZAP `2.17.0` ran in `safe` mode as the browser proxy while the Playwright suite ran: 34 of 34 tests passed (30 use case flows covering both workflows, plus 4 access specs). Image digest `sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af`.

```bash
docker run -d --name glpi-sqe-zap --network glpi_sqe_net -p 127.0.0.1:8095:8095 ghcr.io/zaproxy/zaproxy:stable \
  zap.sh -daemon -host 0.0.0.0 -port 8095 -config api.disablekey=true \
  -config 'api.addrs.addr.name=.*' -config api.addrs.addr.regex=true
curl 'http://127.0.0.1:8095/JSON/core/action/setMode/?mode=safe'
SQE_PROXY=http://127.0.0.1:8095 GLPI_BASE_URL=http://glpi-sqe-app \
  npx playwright test -c tests/team/e2e/playwright.team.config.mjs
curl http://127.0.0.1:8095/OTHER/core/other/htmlreport/ > zap-passive-report.html
docker rm -f glpi-sqe-zap
```

The ZAP API key is disabled for this throwaway local container. Its port is published on `127.0.0.1` only; remove the container after the scan. Session cookie values are removed from the committed [HTML report](./evidence/rerun-2026-11-29/security/zap-passive-report.html) and [rule summary](./evidence/rerun-2026-11-29/security/zap-passive-summary.json).

**2,400 alert instances** (High 1, Medium 358, Low 1,671, Informational 370) across 17 rules. ZAP still had 8 records in its passive-scan queue after a 3-minute wait, when the report was exported. Instance counts depend on the traffic recorded: the 2026-11-28 run found 3,099 instances across 17 rules, and the cause of the difference was not investigated. Neither is comparable with the earlier 367 from a short script that stopped partway through WF-2.

| ID | Risk | Rule (count) | Evidence | Likely impact and triage | Root cause | Recommended fix | Register |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| SEC-01 | High | Vulnerable JS Library (1) | `/lib/tinymce.js`: `DOMPurify.version = '3.4.12'`. ZAP lists CVE-2026-109345, -75838, -116802, -116803, -116804 | A bypass in the HTML sanitiser could permit script injection. Version match only; exploitability in GLPI not tested | Bundled editor ships an older DOMPurify | Upgrade to a build with DOMPurify 3.4.17 or later | PR-09 |
| SEC-02 | Medium | CSP header not set (127) | `/index.php` and others | No second layer of defence against XSS | No CSP configured | Add a tested `Content-Security-Policy` | PR-10 |
| SEC-03 | Medium | Missing anti-clickjacking header (119) | `/index.php` | Pages may be framed by another site | No `X-Frame-Options` or `frame-ancestors` | Set `frame-ancestors 'self'` | PR-10 |
| SEC-04 | Medium | Absence of anti-CSRF tokens (111) | login and ticket forms | **Expected:** ZAP looks for a token; GLPI checks request headers instead (section 3.2) | Design choice | No token change; add a test that a cross-site request is refused | PR-10 |
| SEC-05 | Medium | Application error disclosure (1) | `/front/locale.php` | **False positive:** the match is the translation string `Unknown table "%s" has been found in database.` | Signature match in translation data | None | — |
| SEC-06 | Low | `X-Debug-Token` leak (938) | `X-Debug-Token-Link: …/_profiler/…` | A reachable profiler exposes internal request data | `GLPI_ENVIRONMENT_TYPE=development` | Never deploy with the development environment | PR-10 |
| SEC-07 | Low | `Server` (191) and `X-Powered-By` (160) version headers | `Apache/2.4.71 (Debian)`, `PHP/8.4.28` | Helps an attacker pick known exploits | Default server settings; `expose_php=1` | `ServerTokens Prod`, `expose_php=Off` | PR-10 |
| SEC-08 | Low | `X-Content-Type-Options` missing (183) | static assets and pages | MIME sniffing possible | Header not configured | `X-Content-Type-Options: nosniff` | PR-10 |
| SEC-09 | Low | Cookie without `SameSite` (9) | `Set-Cookie: glpi_…; path=/; HttpOnly` | Cross-site requests may carry the cookie; header check in 3.2 still applies | `session.cookie_samesite` empty | Set `Lax`, plus `Secure` behind HTTPS | PR-10 |
| SEC-10 | Low | Unix timestamp disclosure (190) | numbers in CSS and assets | Noise; no sensitive data identified in the examples reviewed | Pattern match | None | — |
| SEC-11 | Info | User-controllable HTML attribute (191) | ticket tab requests | ZAP heuristic for possible XSS. **Not confirmed or ruled out**; needs manual review | Parameters reflected into attributes | Review output encoding for the reported parameters | PR-10 |
| SEC-12 | Info | Suspicious comments (143), modern web app (18), session management (12), authentication request (3), sensitive information in URL (3: parameter names `create_ticket`, `users_id_assign`, `users_id_requester`) | see report | Informational | — | None required | — |

## 5. Dependency audit

Both lockfiles were audited again on 2026-11-29; they are unchanged since the 2026-11-28 audit and the results are the same. The exact packages and versions checked are in [packages-checked.csv](./evidence/rerun-2026-11-29/security/packages-checked.csv): Composer 150 runtime and 75 development packages, plus every entry in `package-lock.json`.

Advisory databases change daily, so results depend on the audit date. A file saved early on 2026-11-26 showed 10 advisories in 2 packages; a capture later that day and this run both show 25 in 9.

### 5.1 Composer: `composer audit --locked` — 25 advisories in 9 runtime packages
[composer-audit.json](./evidence/rerun-2026-11-29/security/composer-audit.json). The tool reports no severity rating for these advisories.

| ID | Package (installed) | Count | Likely impact (from advisory titles) | Recommended correction | Register |
| :--- | :--- | :---: | :--- | :--- | :--- |
| DEP-01 | `twig/twig` (v3.30.0) | 9 | Template sandbox and allow-list bypasses; missing autoescaping in one case | `>= 3.31.1` | PR-09 |
| DEP-02 | `twig/markdown-extra` (v3.28.0) | 1 | Unbounded memory use | `>= 3.31.1` | PR-09 |
| DEP-03 | `symfony/http-client` (v7.4.23) | 4 | Credentials or responses crossing request boundaries; proxy selection through a request header | `>= 7.4.24` | PR-09 |
| DEP-04 | `symfony/framework-bundle` (v7.4.23) | 3 | Worker mode, cached credentials and redirect handling issues | `>= 7.4.24` | PR-09 |
| DEP-05 | `symfony/mailer` (v7.4.22) | 2 | TLS requirement bypass and reply injection by a man in the middle | `>= 7.4.24` | PR-09 |
| DEP-06 | `symfony/routing` (v7.4.23) | 2 | Generated URLs may point to another host | `>= 7.4.24` | PR-09 |
| DEP-07 | `symfony/serializer` (v7.4.23) | 2 | Resource use in CSV encoding; `#[Ignore]` not enforced in one case | `>= 7.4.24` | PR-09 |
| DEP-08 | `symfony/html-sanitizer` (v7.4.23) | 1 | Some meta-refresh URLs not checked | `>= 7.4.24` | PR-09 |
| DEP-09 | `symfony/http-kernel` (v7.4.23) | 1 | Untrusted forwarded headers in inline fragments | `>= 7.4.24` | PR-09 |

Whether GLPI reaches the affected code paths was not analysed. Root cause: the locked versions predate the fixes (advisories dated 2026-11-23 to 2026-11-25). Take the upgrades from an upstream GLPI release, then rerun the tests.

### 5.2 npm: `npm audit --package-lock-only` — 13 moderate
[npm-audit.json](./evidence/rerun-2026-11-29/security/npm-audit.json). All 13 are development dependencies. They stem mainly from `minimatch` `10.2.4` (denial of service) and `glob` `14.0.4`, reaching direct packages `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `@vue/test-utils`, `playwright-ctrf-json-reporter` and `vue3-gettext`. Impact is limited to build and test tooling. Update these development packages (register PR-09).

## 6. Not covered

Active scanning, authenticated fuzzing, file upload handling, rate limiting and transport security (the local stack has no HTTPS).
