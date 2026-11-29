# Risk Register — GLPI 12.0.2 Assistance / Tickets

**Scoring Scale:** Likelihood (`L`: 1–5) × Impact (`I`: 1–5) = Risk Score (`1–25`).  
**Bands:** Low (`1–5`), Medium (`6–11`), High (`12–16`), Critical (`17–25`).

## Product Risks (8)

| ID | Risk Description | L | I | L×I | Band | Technique / Depth | Owner | Mitigation | Trigger | Residual Score | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **PR-01** | `Self-Service` user bypasses `canUpdateItem()` or `ticket_status` matrix to assign or close a ticket | 3 | 5 | **15** | High | Unit (`BR-03`/`BR-04`), API `PATCH` 403 check, Playwright role check | Member C / A | Test both API & UI with `Self-Service` session; assert DB unchanged | Status or actor changes under `Self-Service` | 5 | Open |
| **PR-02** | `Ticket::canAssignToUser()` / `canAssignToMe()` fails on `OWN` vs `STEAL` vs `closed` combinations | 3 | 5 | **15** | High | White-box 100% branch + MCC/MC/DC pairs (`BR-02`) | Member A | Derive full truth table & MC/DC pairs in PHPUnit | Any MC/DC pair fails | 4 | Open |
| **PR-03** | Out-of-bounds `urgency`/`impact`/`priority` (`<1` or `>5`) accepted or persisted inconsistently | 3 | 4 | **12** | High | OpenAPI generator 3-point BVA (`0,1,3,5,6`) + API tests | Member B | Validate API rejection/mask fallback and `computePriority()` | `priority` outside `1..5` | 4 | Open |
| **PR-04** | Shared ticket state lost or desynchronized between Workflow 1 (`POST`) and Workflow 2 (`PATCH`) | 2 | 5 | **10** | Medium | Cross-workflow API & Playwright read-back assertions | Member B / C | Read back `glpi_tickets` & `glpi_tickets_users` after every write | Read-back mismatch | 4 | Open |
| **PR-05** | Repeated ticket creation/assignment requests create duplicate tickets or duplicate actor rows | 3 | 4 | **12** | High | API idempotency / repeat-request tests + recovery retry check | Member B | Assert row counts before/after retry and recovery | Duplicate ticket or actor row | 4 | Open |
| **PR-06** | Rejected API writes partially mutate ticket fields or status | 2 | 5 | **10** | Medium | API negative tests with post-rejection `GET` read-back | Member B | Compare full ticket state before and after rejected `PATCH` | Any field changed on 4xx | 4 | Open |
| **PR-07** | Keyboard-only users cannot complete or submit ticket creation/assignment forms | 3 | 3 | **9** | Medium | Playwright keyboard tab-order & Enter submission + Lighthouse/axe | Member C | Automate keyboard traversal and fix 1 screen if needed | Focus trapped or unreachable | 3 | Open |
| **PR-08** | Ticket creation/assignment endpoint degrades under concurrent load (`>=5` VUs) | 3 | 3 | **9** | Medium | Grafana k6 (1 VU ×2, 5 VU ×2, 60s each) | Member C | Measure p95 & failure % against predeclared SLA | `p95 > 1000ms` or errors `>= 1%` | 6 | Open |

## Project Risks (2)

| ID | Risk Description | L | I | L×I | Band | Technique / Depth | Owner | Mitigation | Trigger | Residual Score | Status |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **PJ-01** | Low free space on Windows `C:` drive (`1.88 GB`) causes Docker or tool failures | 3 | 4 | **12** | High | Keep all repo, Docker `.vhdx`, reports, and caches on `E:` | All | Verify `E:` storage paths in `ENVIRONMENT.md` | `C:` free `< 1 GB` | 4 | Mitigated |
| **PJ-02** | Windows CRLF line endings break Linux container scripts (`bin/console`, `.sh`) | 4 | 3 | **12** | High | Convert container-executed scripts to LF; document in `SETUP.md` | All | Check LF endings in CI / container scripts | `$'\r': command not found` | 3 | Mitigated |
