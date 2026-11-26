# Accessibility & Usability Report — GLPI 12.0.2 (P08)

**Tools Used:**
- Google Lighthouse (`13.x` via `.sqe-tools/lh`, `accessibility`, `best-practices`, `seo`)
- `@axe-core/playwright` (`4.13.0`) + Playwright Chromium (`1.63.0`)

**Raw Outputs:**
- `tests/team/results/axe-wf1.json`, `tests/team/results/axe-wf2.json`
- `tests/team/results/lighthouse-wf1.json`, `tests/team/results/lighthouse-wf2.json`
- `tests/team/results/lighthouse-team-before.json`, `tests/team/results/lighthouse-team-after.json`

---

## 1. Lighthouse Category Scores (0–100)

| Target Screen | Accessibility | Best Practices | SEO | Failed Audits |
| :--- | :---: | :---: | :---: | :---: |
| **GLPI WF1 (`/Form/Render/1`)** | **87** | **100** | **36** | 8 (4 a11y, 4 SEO) |
| **GLPI WF2 (`/front/ticket.php`)** | **90** | **100** | **36** | 7 (3 a11y, 4 SEO) |
| **Team HTML Before Fix (`before.html`)** | **72** | **100** | **82** | 5 (3 a11y, 2 SEO) |
| **Team HTML After Fix (`after.html`)** | **100** | **100** | **82** | 2 (0 a11y, 2 SEO) |

---

## 2. Deduplicated Accessibility Findings (Lighthouse + axe-core)

Overlapping rules reported by both Lighthouse and `@axe-core/playwright` are counted **once**.

| Screen | Rule ID | Detected By | Impact | Selector / Element | User Impact | Proposed Fix |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| WF1 (`/Form/Render/1`) | `label` | Both | Critical | `#fileupload...` | Screen-reader users cannot identify file upload input | Add `<label for="...">` or `aria-label` |
| WF1 (`/Form/Render/1`) | `aria-required-attr` | axe-core | Critical | `.tox-statusbar__resize-handle` | Missing required ARIA attributes on TinyMCE resize handle | Add `aria-valuenow` / `aria-label` |
| WF1 (`/Form/Render/1`) | `aria-input-field-name` | Both | Serious | `.select2-selection--multiple` | Multi-select actor/tag field lacks accessible name | Bind `aria-labelledby` to question label |
| WF1 (`/Form/Render/1`) | `heading-order` | Both | Moderate | `section[aria-label="Urgency"] > h3` | Skipped `<h2>` heading level breaks outline | Use `<h2>` before `<h3>` |
| WF1 (`/Form/Render/1`) | `aria-allowed-role` | axe-core | Minor | `.select2-search__field` | Invalid ARIA role on search input | Remove invalid role attribute |
| WF1 & WF2 (header) | `color-contrast` | Both | Serious | `.avatar.rounded` | Low contrast on user avatar initials (`SS`/`ST`) | Darken avatar background or foreground text |
| WF2 (`/front/ticket.php`) | `accesskeys` | Both | Serious | `a[href$="ticketrecurrent.php"]` | Non-unique `accesskey` conflicts with keyboard shortcuts | Make `accesskey` values unique |
| WF2 (`/front/ticket.php`) | `target-size` | Lighthouse | Moderate | Small icon/action links | Touch targets smaller than recommended size/spacing | Increase clickable target padding to >=24×24px |
| WF2 (`/front/ticket.php`) | `page-has-heading-one` | axe-core | Moderate | `html` | Missing `<h1>` landmark heading | Add visible or `sr-only` `<h1>` for ticket list |

---

## 3. Keyboard Navigation & Before/After Fix Comparison

- **Keyboard Navigation (`P07` `UC-01 Alt-1`):** Automated in [ticket-workflows.spec.mjs](../../tests/team/e2e/ticket-workflows.spec.mjs) — verified `Tab` focus traversal and keyboard `Enter` submission on `/Form/Render/1` (`PASS`).
- **Before vs. After Fix (`team-ticket-form.before.html` → `team-ticket-form.after.html`):**
  - **Lighthouse Accessibility:** `72` → **`100`** (`+28` points; `color-contrast`, `label`, `landmark-one-main` resolved).
  - **`@axe-core/playwright` Violations:** `5` → **`0`** (`a11y-fix-verify.spec.mjs`, `PASS`).
