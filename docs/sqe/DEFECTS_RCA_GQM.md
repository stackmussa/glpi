# Defect Management, RCA, Pareto & GQM Report (P14)

All runtime defects (`P06`, `P10`) and static/security/accessibility findings (`P08`, `P09`, `P11`) are tracked in [stackmussa/glpi GitHub Issues](https://github.com/stackmussa/glpi/issues) (`#4`–`#10`) and mapped directly to [RISK_REGISTER.md](./RISK_REGISTER.md).

---

## 1. Genuine Runtime Defect Log (`P06`, `P10`) — Issues `#4`–`#9`

| ID | GitHub Issue | Summary | Severity | Priority | Status | Triage Decision | Linked Risk | Root Cause | Proposed Fix | Evidence |
| :--- | :---: | :--- | :---: | :---: | :---: | :--- | :---: | :--- | :--- | :--- |
| **DEF-API-01** | [`#4`](https://github.com/stackmussa/glpi/issues/4) | `POST /Assistance/Ticket` accepts out-of-range `urgency`/`impact` (`0`, `6`) with HTTP `201` and silently clamps to `3` | Medium | P2 | Open | Confirmed — Defer to Upstream Fix | `PR-03` | `urgency_mask`/`impact_mask` falls back to `3` instead of HL API `400` enum validation | Enforce `[1..5]` enum rejection at HL schema boundary | `API_TEST_REPORT.md` |
| **DEF-API-02** | [`#5`](https://github.com/stackmussa/glpi/issues/5) | `PATCH /Assistance/Ticket/{id}` by `Self-Service` returns HTTP `500` (`Failed to update item(s)`) instead of `403` | Major | P2 | Open | Confirmed — Defer to Upstream Fix | `PR-01`, `PR-06` | Unhandled failed `canUpdateItem()` inside HL update handler | Return HTTP `403 Forbidden` cleanly before persistence | `API_TEST_REPORT.md` |
| **DEF-API-03** | [`#6`](https://github.com/stackmussa/glpi/issues/6) | `PATCH /Assistance/Ticket/{id}` by `Technician` accepts non-existent `status=99` with HTTP `200` and persists `status.id=99` | **Critical** | **P1** | Open | **Confirmed — Release Blocker (`HOLD`)** | `PR-01`, `PR-06` | Missing server-side `isStatusExists()` enforcement in `ITILController` / `prepareInputForUpdate()` | Enforce `CommonITILObject::isStatusExists($status)` and return `400`/`422` | `API_TEST_REPORT.md` |
| **DEF-API-04** | [`#7`](https://github.com/stackmussa/glpi/issues/7) | `POST /Assistance/Ticket` accepts missing, empty `""`, or `null` required `name` and `content` with HTTP `201` | Major | P2 | Open | Confirmed — Defer to Upstream Fix | `PR-03`, `PR-04` | Required schema constraints not strictly aborted on `POST` payload | Enforce non-empty `name` & `content` validation in HL API | `API_TEST_REPORT.md` |
| **DEF-API-05** | [`#8`](https://github.com/stackmussa/glpi/issues/8) | `POST /Assistance/Ticket` returns unhandled HTTP `500` for non-integer string `"not-an-int"` `urgency`/`impact` | Major | P2 | Open | Confirmed — Defer to Upstream Fix | `PR-03` | Request coercion/type validation throws unhandled server exception instead of client `400` | Catch invalid scalar type in HL DTO/schema validation and return `400` | `API_TEST_REPORT.md` |
| **DEF-PERF-01** | [`#9`](https://github.com/stackmussa/glpi/issues/9) | `POST /Assistance/Ticket` `p95` latency (`8353–8647 ms`) exceeds `1000 ms` threshold on Windows Docker bind-mount setup (passes on Linux `331–638 ms`) | Major | P2 | Open | Confirmed — Environment / Host Limitation (Linux Pass) | `PR-08`, `PJ-01` | `GLPI_ENVIRONMENT_TYPE=development` + Windows NTFS -> WSL2 9p bind-mount file-stat overhead (Linux benchmark PASS `331–638 ms`) | Serve source from Linux/container volume and benchmark in `production` mode | `PERFORMANCE_AND_RECOVERY.md` |

## 2. Static Analysis, Security & Accessibility Findings Linked to Risks (`P08`, `P09`, `P11`)

| ID | GitHub / Tool Source | Finding Summary | Severity / Priority | Status & Triage Decision | Linked Risk | Root Cause & Proposed Fix | Evidence |
| :--- | :--- | :--- | :---: | :--- | :---: | :--- | :--- |
| **SA-SONAR-01** | [`#10`](https://github.com/stackmussa/glpi/issues/10) (`php:S4824`) | Un-unset `foreach (... as &$member)` reference in `src/Glpi/Api/HL/Controller/ITILController.php:2346` (`1` Critical Bug) | Critical (Sonar) / P3 | Open — Triaged Refactoring Hazard (`return $team` precedes reuse) | `PR-04` | Loop variable reference remains bound after loop; add `unset($member);` after `foreach` | `SONARQUBE_REPORT.md` |
| **SA-SONAR-02** | SonarQube (`php:S2245`) | `10` weak PRNG calls (`CommonITILObject.php` x6, `Ticket.php` x4); `1,207` full-repo upstream issues on `12.0/bugfixes` | Major (Sonar) / P3 | Open — False Positive (`HTML ID` / survey sampling, non-crypto) | `PR-01` | Legacy `mt_rand`/`rand` DOM ID/sampling calls; audit callers and use `random_int()` for security tokens | `SONARQUBE_REPORT.md` |
| **SEC-ZAP-01** | OWASP ZAP `2.17.0` + Dependency Audits | `1` High JS lib alert (`DOMPurify 3.4.12`), `4` Med ZAP alert types (`CSP`, `X-Frame-Options`, CSRF heuristic, `1` false positive), `25` Composer advisories (`9` pkgs incl. `twig/twig`, `symfony/*`), `13` dev `npm` advisories (`2,400` instances in full 34-test walkthrough) | High / Medium (P2) | Open — Accepted in Baseline / Production Hardening Required | `PR-09`, `PR-10` | Bundled JS/vendor versions + dev-mode Apache/PHP defaults; upgrade via upstream GLPI releases, configure `CSP`/`X-Frame-Options`/`nosniff`/`SameSite=Lax`, never deploy `development` env | `SECURITY_ASSESSMENT.md` |
| **A11Y-GLPI-01** | Lighthouse `13.6.0` + `@axe-core` | Upstream WF1/WF2 5-screen audit: `20` axe violations across 5 screens (`8` on `wf2-ticket`, Lighthouse `73` lowest on `wf2-ticket`); P1 `button-name`, `label`, `aria-valid-attr-value`, `aria-allowed-attr`; fixed `5 -> 0` axe & `72 -> 100` Lighthouse on team form | Critical / Serious (P2) | Open — Deferred to Upstream Templates (Team Demo Fixed `72->100`) | `PR-07` | Upstream Twig/Select2/Bootstrap ARIA & contrast issues; apply prioritized P1 fixes in upstream templates first | `ACCESSIBILITY_REPORT.md` |

---

## 3. Root Cause Analysis (3 High-Priority Defect Areas)

### RCA-01: `DEF-API-03` — HL API Accepts Invalid `status=99`
- **5 Whys:**
  1. Why did `PATCH /Assistance/Ticket/{id}` return `200` for `status=99`? -> `ResourceAccessor::updateBySchema()` passed `status=99` to `Ticket::update()`.
  2. Why didn't `ITILController` reject `status=99`? -> HL API schema accepts unconstrained integer status instead of rejecting outside `{1..6}`.
  3. Why didn't `CommonITILObject::prepareInputForUpdate()` abort? -> `isAllowedStatus()` checks matrix transitions (`0` blocks), while missing `isStatusExists()` enforcement allowed `99`.
  4. Why wasn't `isStatusExists()` enforced at entry? -> Legacy HTML dropdowns constrained options client-side.
  5. **Root Cause:** Missing strict server-side enum/status validation in HL API schema/controller and `prepareInputForUpdate()`.
- **Fishbone Diagram (`RCA-01` — `DEF-API-03`):**

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 220" style="max-width:650px;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;margin:6px 0;">
  <line x1="30" y1="110" x2="500" y2="110" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="500,104 514,110 500,116" fill="#0f172a"/>
  <rect x="516" y="88" width="150" height="44" rx="6" fill="#fee2e2" stroke="#b91c1c"/>
  <text x="591" y="107" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10.5" font-weight="700" fill="#7f1d1d">DEF-API-03</text>
  <text x="591" y="122" text-anchor="middle" font-family="Segoe UI,Arial" font-size="9.5" fill="#7f1d1d">status=99 returns 200</text>
  <line x1="150" y1="30" x2="210" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="75" y="10" width="135" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="142" y="26" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Code / Validation</text>
  <text x="78" y="48" font-size="9" fill="#334155">No enum check in ResourceAccessor</text>
  <text x="78" y="61" font-size="9" fill="#334155">isStatusExists() skipped on PATCH</text>
  <line x1="340" y1="30" x2="400" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="275" y="10" width="130" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="340" y="26" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Architecture</text>
  <text x="275" y="48" font-size="9" fill="#334155">Relies on HTML dropdown constraints</text>
  <text x="275" y="61" font-size="9" fill="#334155">Shared model lacks API guard</text>
  <line x1="150" y1="190" x2="210" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="75" y="186" width="135" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="142" y="202" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Testing</text>
  <text x="78" y="166" font-size="9" fill="#334155">No upstream negative BVA enum</text>
  <text x="78" y="179" font-size="9" fill="#334155">No status=99 API regression</text>
  <line x1="340" y1="190" x2="400" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="275" y="186" width="130" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="340" y="202" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Data / Schema</text>
  <text x="275" y="166" font-size="9" fill="#334155">OpenAPI schema declares enum</text>
  <text x="275" y="179" font-size="9" fill="#334155">but runtime validator ignores it</text>
</svg>

- **Corrective / Preventive Action:** Enforce `CommonITILObject::isStatusExists($input['status'])` -> `HTTP 400` in HL API; keep OpenAPI 3-point BVA & invalid-enum regression tests in CI (`P05`/`P06`).

### RCA-02: `DEF-PERF-01` — High `p95` Latency on Windows Container Mount (`8.35s–8.65s` vs Linux `331–638 ms`)
- **5 Whys:**
  1. Why was `p95` `8.35s–8.65s` on Windows while identical code scored `331–638 ms` on Linux? -> Each PHP request spent seconds stat'ing GLPI/Symfony files.
  2. Why was PHP file stat slow on Windows? -> Source tree is bind-mounted from Windows NTFS across the WSL2 9p boundary (`E:\S5\SQE\Project\glpi`).
  3. Why did Symfony/GLPI issue thousands of file stats per request? -> `opcache.validate_timestamps` re-checks file mtimes on every request in dev mode.
  4. Why wasn't the app running cached/production-mode? -> Container used `GLPI_ENVIRONMENT_TYPE=development` with Symfony debug toolbar/profiler enabled.
  5. **Root Cause:** Windows NTFS -> WSL2 9p cross-OS file I/O latency combined with development timestamp-validation and profiler overhead.
- **Fishbone Diagram (`RCA-02` — `DEF-PERF-01`):**

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 220" style="max-width:650px;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;margin:6px 0;">
  <line x1="30" y1="110" x2="500" y2="110" stroke="#0f172a" stroke-width="2.2"/>
  <polygon points="500,104 514,110 500,116" fill="#0f172a"/>
  <rect x="516" y="88" width="150" height="44" rx="6" fill="#fef3c7" stroke="#b45309"/>
  <text x="591" y="107" text-anchor="middle" font-family="Segoe UI,Arial" font-size="10.5" font-weight="700" fill="#78350f">DEF-PERF-01</text>
  <text x="591" y="122" text-anchor="middle" font-family="Segoe UI,Arial" font-size="9.5" fill="#78350f">Windows p95 &gt; 8.3s</text>
  <line x1="150" y1="30" x2="210" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="75" y="10" width="135" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="142" y="26" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Environment / Host</text>
  <text x="78" y="48" font-size="9" fill="#334155">NTFS to WSL2 9p bind mount</text>
  <text x="78" y="61" font-size="9" fill="#334155">Cross-OS stat() syscall cost</text>
  <line x1="340" y1="30" x2="400" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="275" y="10" width="130" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="340" y="26" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Configuration</text>
  <text x="275" y="48" font-size="9" fill="#334155">GLPI_ENVIRONMENT=development</text>
  <text x="275" y="61" font-size="9" fill="#334155">Symfony profiler &amp; timestamp check</text>
  <line x1="150" y1="190" x2="210" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="75" y="186" width="135" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="142" y="202" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Application</text>
  <text x="78" y="166" font-size="9" fill="#334155">Large vendor/autoload tree</text>
  <text x="78" y="179" font-size="9" fill="#334155">Session &amp; cache filesystem I/O</text>
  <line x1="340" y1="190" x2="400" y2="110" stroke="#334155" stroke-width="1.4"/>
  <rect x="275" y="186" width="130" height="24" rx="4" fill="#eff6ff" stroke="#1d4ed8"/><text x="340" y="202" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">Measurement</text>
  <text x="275" y="166" font-size="9" fill="#334155">Same k6 script passes on Linux</text>
  <text x="275" y="179" font-size="9" fill="#334155">native overlay2 (331-638 ms)</text>
</svg>

- **Corrective / Preventive Action:** Benchmark on Linux/native Docker volume in `APP_ENV=production` while logging environment differences explicitly in `PERFORMANCE_AND_RECOVERY.md`.

### RCA-03: `SA-SONAR-01` — Reference Leak Bug (`php:S4824`) in `ITILController.php:2346`
- **5 Whys:** `foreach ($teams as &$member)` left `$member` bound to the final element after loop completion; subsequent reuse would mutate that element. **Fix:** `unset($member);` immediately after loop.

---

## 4. Pareto Analysis (Runtime Defects Logged in Issues `#4`–`#9`)

| Category | Defect IDs | Count | % of Total | Cumulative % |
| :--- | :--- | :---: | :---: | :---: |
| **API Input, Type & State Validation** | `DEF-API-01, DEF-API-03, DEF-API-04, DEF-API-05` | 4 | 66.7% | 66.7% |
| **API Authorization Error Handling** | `DEF-API-02` | 1 | 16.7% | 83.3% |
| **Performance / Host Environment** | `DEF-PERF-01` | 1 | 16.7% | 100.0% |

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 210" style="max-width:580px;width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;margin:6px 0;">
  <text x="300" y="20" text-anchor="middle" font-family="Segoe UI,Arial" font-size="11.5" font-weight="700" fill="#0f172a">Pareto Chart — Runtime Defects (n = 6)</text>
  <line x1="60" y1="165" x2="540" y2="165" stroke="#334155" stroke-width="1.2"/>
  <line x1="60" y1="35" x2="60" y2="165" stroke="#334155" stroke-width="1.2"/>
  <line x1="540" y1="35" x2="540" y2="165" stroke="#64748b" stroke-width="1.2"/>
  <text x="48" y="168" text-anchor="end" font-size="9" fill="#475569">0</text>
  <text x="48" y="103" text-anchor="end" font-size="9" fill="#475569">3</text>
  <text x="48" y="42" text-anchor="end" font-size="9" fill="#475569">6</text>
  <text x="548" y="168" font-size="9" fill="#475569">0%</text>
  <text x="548" y="103" font-size="9" fill="#475569">50%</text>
  <text x="548" y="42" font-size="9" fill="#475569">100%</text>
  <rect x="105" y="78" width="85" height="87" fill="#2563eb"/><text x="147" y="72" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">4 (66.7%)</text>
  <text x="147" y="182" text-anchor="middle" font-size="9.5" fill="#0f172a">API Validation</text>
  <rect x="255" y="143" width="85" height="22" fill="#3b82f6"/><text x="297" y="137" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">1 (16.7%)</text>
  <text x="297" y="182" text-anchor="middle" font-size="9.5" fill="#0f172a">API AuthZ</text>
  <rect x="405" y="143" width="85" height="22" fill="#60a5fa"/><text x="447" y="137" text-anchor="middle" font-size="10" font-weight="600" fill="#1e3a8a">1 (16.7%)</text>
  <text x="447" y="182" text-anchor="middle" font-size="9.5" fill="#0f172a">Perf (Win)</text>
  <polyline points="147,78 297,57 447,35" fill="none" stroke="#dc2626" stroke-width="2"/>
  <circle cx="147" cy="78" r="3.5" fill="#dc2626"/><text x="160" y="88" font-size="9" fill="#b91c1c">66.7%</text>
  <circle cx="297" cy="57" r="3.5" fill="#dc2626"/><text x="307" y="53" font-size="9" fill="#b91c1c">83.3%</text>
  <circle cx="447" cy="35" r="3.5" fill="#dc2626"/><text x="457" y="45" font-size="9" fill="#b91c1c">100%</text>
</svg>

*Vital Few (~83.3%):* HL REST API boundary validation and exception/authorization mapping (`DEF-API-01..05`).

---

## 5. GQM Metrics (Measured on `sqe-final` `59f6fcfdce`)

- **Runtime Defect Density:** `6 runtime defects / 8 functional requirements = 0.75 defects/FR` (scope: `FR-01`–`FR-08`, with `DEF-PERF-01` Windows-only).
- **Requirements Coverage:** `8 / 8` (`100%`) of `FR-01`–`FR-08` have automated tests (`5/8` Verified, `3/8` Partial due to open HL API defects `DEF-API-01,02,03,05`).
- **Mutation Adequacy (`P12`):** `99.48%` Covered Code MSI (`192/193` on 19-method run; `99.42%` `172/173` on 16-method CI quality gate; only `1` domain-equivalent `RoundingFamily` `ceil` survivor) + `4/4` (`100%`) custom AST domain mutators killed.
- **CI Gate Compliance (`P13`):** `3/3` jobs green in [`Run #13`](https://github.com/stackmussa/glpi/actions/runs/46274537846) on `sqe-final`, `15/15` checks green on merged PR `#11`, SonarCloud `sqe-final` Quality Gate `OK`, and blocked PR `#1` (`9/12`) preserved unmerged.
- **Reopen Rate:** `0 / 0` (`N/A` — baseline GLPI `12.0.2` source in `src/` kept unmodified; defects #4–#10 remain open for upstream/future remediation).
