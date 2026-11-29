# Risk Register — GLPI 12.0.2 Assistance / Tickets

**Scoring:** Likelihood (`L`, 1–5) × Impact (`I`, 1–5) = score (1–25).
**Bands and required depth:** Low (1–5): spot checks. Medium (6–11): targeted automated tests. High (12–16): several techniques, including negative tests with persisted-state checks. Critical (17–25): all High measures, and release is blocked until mitigated.
**Owners:** Nisar Ahmad (`24I-3131`), Mussa Raza (`24I-3022`), Muhammad Zain (`24I-3126`).
**Last reviewed:** 2026-11-29.

## 5 × 5 matrix (inherent score)

| Likelihood \ Impact | 1 | 2 | 3 | 4 | 5 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **5** | | | | | |
| **4** | | | PJ-02 | | |
| **3** | | | PR-07, PR-08, PR-10 | PR-03, PR-05, PR-09, PJ-01 | PR-01, PR-02 |
| **2** | | | | | PR-04, PR-06 |
| **1** | | | | | |

## Product risks (10)

| ID | Risk | L | I | Score | Band | Technique and depth | Owner | Mitigation | Trigger |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| PR-01 | Self-Service bypasses the update check or status matrix to assign or close a ticket | 3 | 5 | 15 | High | Unit `BR-03`/`BR-04`, API negative test, Playwright access checks | Zain, Nisar | Test API and UI as Self-Service; compare persisted state | Status or actor changes under Self-Service |
| PR-02 | Assignment permission logic fails on right and closed-ticket combinations | 3 | 5 | 15 | High | White-box branches, MCC and MC/DC (`BR-02`) | Nisar | Truth table and MC/DC pairs in PHPUnit | Any MC/DC pair fails |
| PR-03 | Out-of-range urgency, impact or priority is accepted or stored inconsistently | 3 | 4 | 12 | High | Generated 3-point BVA and API tests | Mussa | Check rejection or fallback and priority computation | Value outside 1..5 stored |
| PR-04 | Shared ticket state is lost or differs between WF-1 and WF-2 | 2 | 5 | 10 | Medium | API and Playwright cross-workflow read-back | Mussa, Zain | Read the record back after every write | Read-back mismatch |
| PR-05 | Repeated or retried requests create duplicates | 3 | 4 | 12 | High | Repeat-request API test and recovery retry with record count | Mussa, Zain | Count matching records after retry | Duplicate ticket or actor row |
| PR-06 | A rejected write partly changes a ticket | 2 | 5 | 10 | Medium | Negative tests with read-back | Mussa | Compare state before and after | Any field changes after refusal |
| PR-07 | Keyboard or assistive-technology users cannot complete ticket tasks | 3 | 3 | 9 | Medium | Keyboard test, Lighthouse, axe | Zain | Test keyboard order; report and prioritise violations | Focus unreachable, or a critical violation on a task screen |
| PR-08 | Ticket creation degrades at 5 or more concurrent users | 3 | 3 | 9 | Medium | k6: 1 VU twice and 5 VUs twice, 60 s | Zain | Compare p95 and failure rate with declared limits | p95 over 1000 ms or failures 1% or more |
| PR-09 | Known vulnerabilities in bundled or locked dependencies are exploited | 3 | 4 | 12 | High | Composer and npm audit, ZAP library check | Zain | Record versions; upgrade through upstream releases | New advisory against a locked package |
| PR-10 | Missing browser security headers, cookie attributes or debug exposure weaken the deployment | 3 | 3 | 9 | Medium | ZAP passive scan, header and source review | Zain | Harden headers and cookies; never deploy the development environment | ZAP Medium alert on a workflow route |

## Project risks (2)

| ID | Risk | L | I | Score | Band | Technique and depth | Owner | Mitigation | Trigger |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| PJ-01 | Low free space on the Windows `C:` drive (1.88 GB) breaks Docker or tools | 3 | 4 | 12 | High | Environment check | All | Keep repository, Docker disk, reports and caches on `E:` | `C:` below 1 GB free |
| PJ-02 | Windows CRLF line endings break Linux container scripts | 4 | 3 | 12 | High | Script check in container | All | Use LF for container scripts; document in `SETUP.md` | `$'\r': command not found` |

## Residual risk

| ID | Residual score | Basis (what the latest evidence shows) | Status |
| :--- | :---: | :--- | :--- |
| PR-01 | 5 | Refusals observed: status change on a new ticket (API `test_07`, `UC-02 Exc-2`, ACC-05) and assignment by Self-Service (API `test_08`). Other requester updates through the API and the unblocked `5 -> 6` entry are untested | Open |
| PR-02 | 4 | 46 unit tests pass. Supervisor assignment passes end to end (API `test_08`, ACC-14); closed-ticket assignment is refused (API `test_06`) | Open |
| PR-03 | 4 | Urgency and impact 0 and 6 fall back to 3 with HTTP 201 ([`DEF-API-01`](https://github.com/stackmussa/glpi/issues/4)); status 99 is accepted ([`DEF-API-03`](https://github.com/stackmussa/glpi/issues/6)); a non-integer value returns HTTP 500 ([`DEF-API-05`](https://github.com/stackmussa/glpi/issues/8)) | Open |
| PR-04 | 4 | Cross-workflow read-back passed in API `test_03` and `UC-05` | Open |
| PR-05 | 4 | Repeated `PATCH` and a create retried after a fault left one record. A repeated create without a fault makes two tickets (API `test_10` asserts this); duplicate actor rows are untested | Open |
| PR-06 | 4 | State unchanged after the refused update. Accepted invalid values are logged separately under PR-03 | Open |
| PR-07 | 9 | Keyboard submission passes, but critical violations remain, mostly on the Technician ticket form (A11Y-01 to A11Y-04). Not mitigated | Open |
| PR-08 | 6 | Limits met on Linux; missed on Windows on 2026-11-26 ([DEF-PERF-01](https://github.com/stackmussa/glpi/issues/9)) | Open |
| PR-09 | 12 | 25 Composer advisories, 13 npm development advisories and one old bundled DOMPurify; nothing upgraded | Open |
| PR-10 | 9 | Header and cookie findings unchanged (SEC-02 to SEC-09) | Open |
| PJ-01 | 4 | Storage kept on `E:` | Mitigated |
| PJ-02 | 3 | Handling documented in `SETUP.md` | Mitigated |
