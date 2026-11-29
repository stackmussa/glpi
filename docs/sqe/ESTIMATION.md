# Effort Estimation (Three-Point PERT) — GLPI SQE Project

**Formula:** `Expected (E) = (O + 4M + P) / 6`, `SD = (P - O) / 6` (in person-hours).  
**Team Members:** `1. Nisar Ahmad (24I-3131)`, `2. Mussa Raza (24I-3022)`, `3. Muhammad Zain (24I-3126)`  
**Integrity Note:** Automated execution milestones are verified via Git history and artifacts; individual human effort hours are marked **Pending team confirmation** so no team hours are fabricated.

| Area / Milestone | Optimistic (`O`) | Most Likely (`M`) | Pessimistic (`P`) | Expected (`E`) | SD | Actual Execution Status | Actual Human Hours |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **M0–M2:** Setup, Recon & Test Management (`P00`–`P02`) | 4.0 | 6.0 | 10.0 | **6.3** | 1.00 | **Complete** (`e9c086e5`, `dba53db3`, `4f34d26c`) | Pending team confirmation |
| **M3:** Harness, Seed & Safe Reset (`P03`) | 3.0 | 4.5 | 7.0 | **4.7** | 0.67 | **Complete** (`4123a590`) | Pending team confirmation |
| **M4:** Unit Tests, CFG, MCC & MC/DC (`P04`) | 5.0 | 7.5 | 12.0 | **7.8** | 1.17 | **Complete** (`6e617640`, strengthened `16` tests) | Pending team confirmation |
| **M5:** OpenAPI, Generator & API/Integration (`P05`–`P06`) | 6.0 | 9.0 | 14.0 | **9.3** | 1.33 | **Complete** (`eedf6e36`, `af8efb09`, re-verified) | Pending team confirmation |
| **M6:** Playwright Use Cases & Role Tests (`P07`) | 5.0 | 7.5 | 11.0 | **7.7** | 1.00 | **Complete** (`8a8b090a`, expanded `UC-01..06`) | Pending team confirmation |
| **M7–M9:** Accessibility, Security, k6 & Recovery (`P08`–`P10`) | 6.0 | 8.5 | 13.0 | **8.8** | 1.17 | **Complete** (Lighthouse, axe, ZAP `2.17.0`, k6, recovery) | Pending team confirmation |
| **M10–M11:** SonarQube, Mutation & CI Gate (`P11`–`P13`) | 6.0 | 9.0 | 14.0 | **9.3** | 1.33 | **Complete** (SonarQube, Infection `98.72%`, local CI gate) | Pending team confirmation |
| **M12–M13:** Defects, RCA, GQM, Completion & Package (`P14`–`P16`) | 4.0 | 6.0 | 9.0 | **6.2** | 0.83 | **Complete** (Audit `A01..A37`, PDF & ZIP package) | Pending team confirmation |
| **Total** | **39.0** | **58.0** | **90.0** | **60.1** | **3.06** | **All M0–M13 Technical Milestones Complete** | **Pending team confirmation** |
