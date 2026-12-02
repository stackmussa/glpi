# Visual Test Execution Evidence Gallery — GLPI 12.0.2 (Section A)

This gallery contains **`48` clean browser/Web UI screenshots** captured directly at `1280×800` showing only each test case view, plus **`20` labeled PowerShell execution drop-in slots** (`[PASTE POWERSHELL SCREENSHOT HERE — TC-XXX]`) where terminal captures are pasted directly into the Word document.

---

## A. Playwright Browser UI End-to-End Tests (`UC-01`..`UC-06`)

### `UC-01`: Self-Service Ticket Creation & Validation
![UC-01_01_unauthenticated-blocked](./screenshots/playwright/UC-01/UC-01_01_unauthenticated-blocked.png)
*UC-01 Exc-2*

![UC-01_02_empty-submit-validation](./screenshots/playwright/UC-01/UC-01_02_empty-submit-validation.png)
*UC-01 Exc-1*

![UC-01_03_ticket-created-confirmation](./screenshots/playwright/UC-01/UC-01_03_ticket-created-confirmation.png)
*UC-01 Main*

![UC-01_04_keyboard-submitted](./screenshots/playwright/UC-01/UC-01_04_keyboard-submitted.png)
*UC-01 Alt-1*

### `UC-02`: Ticket Urgency/Priority & Self-Service Role Boundaries
![UC-02_01_urgency5-created](./screenshots/playwright/UC-02/UC-02_01_urgency5-created.png)
*UC-02 Main*

![UC-02_02_helpdesk-portal-allowed](./screenshots/playwright/UC-02/UC-02_02_helpdesk-portal-allowed.png)
*UC-02 Alt-2*

![UC-02_03_selfservice-config-denied](./screenshots/playwright/UC-02/UC-02_03_selfservice-config-denied.png)
*UC-02 Exc-1*

### `UC-03` & `UC-04`: Technician Triage, Status Transitions & Persistence
![UC-03_01_technician-ticket-list](./screenshots/playwright/UC-03/UC-03_01_technician-ticket-list.png)
*UC-03 Alt-2*

![UC-03_02_technician-status2-persisted](./screenshots/playwright/UC-03/UC-03_02_technician-status2-persisted.png)
*UC-03 Main*

![UC-04_01_urgency4-pending4-persisted](./screenshots/playwright/UC-04/UC-04_01_urgency4-pending4-persisted.png)
*UC-04 Main / Alt-1*

### `UC-05` & `UC-06`: Cross-Workflow Handover, Access Filtering & Logout
![UC-05_01_selfservice-handover-created](./screenshots/playwright/UC-05/UC-05_01_selfservice-handover-created.png)
*UC-05 Main*

![UC-05_02_cleared-session-denied](./screenshots/playwright/UC-05/UC-05_02_cleared-session-denied.png)
*UC-05 Exc-1*

![UC-05_03_technician-handover-persisted](./screenshots/playwright/UC-05/UC-05_03_technician-handover-persisted.png)
*UC-05 Alt-1*

![UC-06_01_missing-ticket-999999-error](./screenshots/playwright/UC-06/UC-06_01_missing-ticket-999999-error.png)
*UC-06 Exc-2*

![UC-06_02_technician-config-denied](./screenshots/playwright/UC-06/UC-06_02_technician-config-denied.png)
*UC-05 Exc-2*

![UC-06_03_post-logout-login-prompt](./screenshots/playwright/UC-06/UC-06_03_post-logout-login-prompt.png)
*UC-06 Main*

---

## B. Playwright `34/34` E2E Report & Role Access Matrix (`ACC-01`..`ACC-15`)

![E2E_playwright_34_report](./screenshots/playwright/E2E_playwright_34_report.png)
*Playwright E2E Suite (34/34)*

![ACC-01](./screenshots/access/ACC-01.png)
*ACC-01*

![ACC-02](./screenshots/access/ACC-02.png)
*ACC-02*

![ACC-03](./screenshots/access/ACC-03.png)
*ACC-03*

![ACC-04](./screenshots/access/ACC-04.png)
*ACC-04*

![ACC-05](./screenshots/access/ACC-05.png)
*ACC-05*

![ACC-06](./screenshots/access/ACC-06.png)
*ACC-06*

![ACC-07](./screenshots/access/ACC-07.png)
*ACC-07*

![ACC-08](./screenshots/access/ACC-08.png)
*ACC-08*

![ACC-09](./screenshots/access/ACC-09.png)
*ACC-09*

![ACC-10](./screenshots/access/ACC-10.png)
*ACC-10*

![ACC-11](./screenshots/access/ACC-11.png)
*ACC-11*

![ACC-12](./screenshots/access/ACC-12.png)
*ACC-12*

![ACC-13](./screenshots/access/ACC-13.png)
*ACC-13*

![ACC-14](./screenshots/access/ACC-14.png)
*ACC-14*

![ACC-15](./screenshots/access/ACC-15.png)
*ACC-15*

---

## C. White-Box PHPUnit & Mutation Testing (`TC-UNIT-001..004`, `TC-MUT-001..002`)

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-UNIT-001]**

*TC-UNIT-001*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-UNIT-002]**

*TC-UNIT-002*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-UNIT-003]**

*TC-UNIT-003*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-UNIT-004]**

*TC-UNIT-004*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-MUT-001]**

*TC-MUT-001*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-MUT-002]**

*TC-MUT-002*

---

## D. OpenAPI Generator, Live API & MariaDB Integration (`TC-GEN-001`, `TC-API-001..006`, `TC-INT-001`)

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-GEN-001]**

*TC-GEN-001*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-001]**

*TC-API-001*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-002]**

*TC-API-002*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-003]**

*TC-API-003*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-004]**

*TC-API-004*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-005]**

*TC-API-005*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-API-006]**

*TC-API-006*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-INT-001]**

*TC-INT-001*

---

## E. Accessibility (`TC-A11Y-001..003`)

![TC-A11Y-001_wf1_portal_lh94](./screenshots/accessibility/TC-A11Y-001_wf1_portal_lh94.png)
*TC-A11Y-001 (WF1 Portal Lighthouse)*

![TC-A11Y-001_wf1_form_lh87](./screenshots/accessibility/TC-A11Y-001_wf1_form_lh87.png)
*TC-A11Y-001 (WF1 Create Form Lighthouse)*

![TC-A11Y-001_wf1_ticket_lh96](./screenshots/accessibility/TC-A11Y-001_wf1_ticket_lh96.png)
*TC-A11Y-001 (WF1 Ticket View Lighthouse)*

![TC-A11Y-002_wf2_list_lh87](./screenshots/accessibility/TC-A11Y-002_wf2_list_lh87.png)
*TC-A11Y-002 (WF2 Ticket List Lighthouse)*

![TC-A11Y-002_wf2_ticket_lh73](./screenshots/accessibility/TC-A11Y-002_wf2_ticket_lh73.png)
*TC-A11Y-002 (WF2 Technician Form Lighthouse)*

![TC-A11Y-003_team_before_lh72](./screenshots/accessibility/TC-A11Y-003_team_before_lh72.png)
*TC-A11Y-003 (Team Form Before Fix Lighthouse)*

![TC-A11Y-003_team_after_lh100](./screenshots/accessibility/TC-A11Y-003_team_after_lh100.png)
*TC-A11Y-003 (Team Form After Fix Lighthouse)*

![TC-A11Y-003_team_form_before](./screenshots/accessibility/TC-A11Y-003_team_form_before.png)
*TC-A11Y-003 (Team Form Before Fix UI)*

![TC-A11Y-003_team_form_after](./screenshots/accessibility/TC-A11Y-003_team_form_after.png)
*TC-A11Y-003 (Team Form After Fix UI)*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-A11Y-003 (axe-core CLI)]**

*TC-A11Y-003 (axe-core CLI)*

---

## F. Security Assessment (`TC-SEC-001..002`)

![TC-SEC-001_zap_summary](./screenshots/security/TC-SEC-001_zap_summary.png)
*TC-SEC-001 (OWASP ZAP Summary)*

![TC-SEC-001_zap_alerts_detail](./screenshots/security/TC-SEC-001_zap_alerts_detail.png)
*TC-SEC-001 (OWASP ZAP Alerts Detail)*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-SEC-002]**

*TC-SEC-002*

---

## G. Performance (`k6`) & Controlled Fault Recovery (`TC-PERF-001..002`, `TC-REC-001`)

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-PERF-001]**

*TC-PERF-001*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-PERF-002]**

*TC-PERF-002*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-REC-001]**

*TC-REC-001*

---

## H. SonarCloud & GitHub Actions CI Quality Gates (`TC-SA-001..002`, `TC-CI-001..002`)

![TC-SA-001_sonarcloud_sqe_final_ok](./screenshots/static-analysis/TC-SA-001_sonarcloud_sqe_final_ok.png)
*TC-SA-001*

![TC-SA-002_sonarcloud_baseline_metrics](./screenshots/static-analysis/TC-SA-002_sonarcloud_baseline_metrics.png)
*TC-SA-002*

> **[PASTE POWERSHELL SCREENSHOT HERE — TC-CI-001]**

*TC-CI-001*

![TC-CI-002_github_run13_pass](./screenshots/ci/TC-CI-002_github_run13_pass.png)
*TC-CI-002 (GitHub Actions Run #13)*

![TC-CI-002_pr11_merged](./screenshots/ci/TC-CI-002_pr11_merged.png)
*TC-CI-002 (PR #11 Merged)*

![TC-CI-002_pr1_blocked](./screenshots/ci/TC-CI-002_pr1_blocked.png)
*TC-CI-002 (PR #1 Blocked)*
