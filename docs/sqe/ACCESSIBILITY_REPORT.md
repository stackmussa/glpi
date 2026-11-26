# Accessibility & Usability Report — GLPI 12.0.2 (P08)

**Tool Used:** `@axe-core/playwright` (`4.13.0`) with Playwright Chromium (`1.63.0`)  
**Raw Outputs:** `tests/team/results/axe-wf1.json`, `tests/team/results/axe-wf2.json`

> **Lighthouse Note:** Standalone `lighthouse` CLI was not installed on the Windows host (`C:` free space `1.88 GB`). Full automated `@axe-core/playwright` scans were executed on both authenticated workflow screens; interactive Chrome DevTools Lighthouse audits remain recommended on `http://127.0.0.1:8080`.

---

## 1. Deduplicated Findings Across Both Workflows

| Screen | Rule ID | Impact | Selector / Element | User Impact | Proposed Fix |
| :--- | :--- | :--- | :--- | :--- | :--- |
| WF1 (`/Form/Render/1`) | `label` | Critical | `#fileupload...` | Screen-reader users cannot identify file upload input | Add `<label for="...">` or `aria-label` |
| WF1 (`/Form/Render/1`) | `aria-required-attr` | Critical | `.tox-statusbar__resize-handle` | Missing required ARIA attributes for assistive tech | Provide required `aria-valuenow`/`aria-label` |
| WF1 (`/Form/Render/1`) | `aria-input-field-name` | Serious | `.select2-selection--multiple` | Multi-select actor/tag field has no accessible name | Bind `aria-labelledby` to question label |
| WF1 (`/Form/Render/1`) | `heading-order` | Moderate | `section[aria-label="Urgency"] > h3` | Skipped `<h2>` heading level breaks outline | Use `<h2>` before `<h3>` |
| WF1 & WF2 (shared header) | `color-contrast` | Serious | `.avatar.rounded` | Low contrast on user avatar initials (`SS`/`ST`) | Darken avatar background or foreground text |
| WF1 (`/Form/Render/1`) | `aria-allowed-role` | Minor | `.select2-search__field` | Disallowed ARIA role on search input | Remove invalid role attribute |
| WF2 (`/front/ticket.php`) | `accesskeys` | Serious | `a[href$="ticketrecurrent.php"]` | Duplicate `accesskey` conflicts with keyboard shortcuts | Make `accesskey` values unique |
| WF2 (`/front/ticket.php`) | `page-has-heading-one` | Moderate | `html` | Missing `<h1>` landmark heading | Add visible or `sr-only` `<h1>` for ticket list |

---

## 2. Before vs. After Fix Verification (Team-Owned HTML)

- **Before:** [team-ticket-form.before.html](../../tests/team/accessibility/team-ticket-form.before.html)
- **After:** [team-ticket-form.after.html](../../tests/team/accessibility/team-ticket-form.after.html)
- **Verification Test:** [a11y-fix-verify.spec.mjs](../../tests/team/accessibility/a11y-fix-verify.spec.mjs)
- **Fixes Applied:** Added `<main>` landmark, `<h1>` heading, explicit `<label for="...">` elements for text/file inputs, and high-contrast `.avatar` colors (`#1e293b` on `#ffffff`).
- **Measured Result (`a11y-fix-verify.spec.mjs`):** `Team Form BEFORE violations: 5` → `Team Form AFTER violations: 0` (`1 passed in 2.9s`).
