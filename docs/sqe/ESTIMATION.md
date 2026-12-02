# Effort Estimation (Three-Point PERT) — GLPI SQE Project

**Formula:** `Expected (E) = (O + 4M + P) / 6`, `SD = (P - O) / 6` (in person-hours).  
**Team Members:** `1. Nisar Ahmad (24I-3131)`, `2. Mussa Raza (24I-3022)`, `3. Muhammad Zain (24I-3126)`  
**Project Wall-Clock Execution Span (Observed Git History):** `2026-11-26 03:25 (+05:00)` (`sqe-baseline`) to `2026-11-29 21:30 (+05:00)` (`sqe-final` integration & final packaging, ~89 hours calendar span across 3 members' asynchronous sessions).  
**Integrity Note:** Technical milestone completion dates and Git commits are verified directly from Git history and artifacts; self-reported individual effort hours are marked.

| Area / Milestone | Optimistic (`O`) | Most Likely (`M`) | Pessimistic (`P`) | Expected (`E`) | SD | Actual Execution Status (Verified via Git / CI) | Self-Reported Hours |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **M0–M2:** Setup, Recon & Test Management (`P00`–`P02`) | 4.0 | 6.0 | 10.0 | **6.3** | 1.00 | **Complete** (`e9c086e5`, `dba53db3`, `4f34d26c`) | 6 |
| **M3:** Harness, Seed & Safe Reset (`P03`) | 3.0 | 4.5 | 7.0 | **4.7** | 0.67 | **Complete** (`4123a590`, updated `sqe_supervisor` seed) | 4 |
| **M4:** Unit Tests, CFG, MCC & MC/DC (`P04`) | 5.0 | 7.5 | 12.0 | **7.8** | 1.17 | **Complete** (`sqe-nisar` PR #2: `46` tests, `97` assertions) | 7 |
| **M5:** OpenAPI, Generator & API/Integration (`P05`–`P06`) | 6.0 | 9.0 | 14.0 | **9.3** | 1.33 | **Complete** (`sqe-mussa` PR #3: `13` API tests, `5` OpenAPI schemas) | 11 |
| **M6:** Playwright Use Cases & Role Tests (`P07`) | 5.0 | 7.5 | 11.0 | **7.7** | 1.00 | **Complete** (`zain/sqe-final` PR #11: `30` UC flows + `15` ACC checks = `34` tests) | 6 |
| **M7–M9:** Accessibility, Security, k6 & Recovery (`P08`–`P10`) | 6.0 | 8.5 | 13.0 | **8.8** | 1.17 | **Complete** (`PR #11`: 5-screen Lighthouse/axe, ZAP `2,400`, k6, counting recovery) | 9 |
| **M10–M11:** SonarQube, Mutation & CI Gate (`P11`–`P13`) | 6.0 | 9.0 | 14.0 | **9.3** | 1.33 | **Complete** (`Run #13`: SonarCloud `OK`, Infection `99.48%`, `4/4` AST, `15/15` PR checks) | 9 |
| **M12–M13:** Defects, RCA, GQM, Completion & Package (`P14`–`P18`) | 4.0 | 6.0 | 9.0 | **6.2** | 0.83 | **Complete** (`Issues #4`–`#10`, Audit `A01..A37`, Final Section A PDF & ZIP) | 5 |
| **Total** | **39.0** | **58.0** | **90.0** | **60.1** | **3.06** | **All M0–M13 Milestones Verified on `sqe-final` (`59f6fcfdce`)** | **57** |
