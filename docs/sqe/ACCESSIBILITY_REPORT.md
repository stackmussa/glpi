# Accessibility and Usability Report — GLPI 12.0.2 (P08)

**Run:** 2026-11-29, local Linux stack (see [PERFORMANCE_AND_RECOVERY.md](./PERFORMANCE_AND_RECOVERY.md#3-test-environments)), integrated on `sqe-final` (`59f6fcfdce`), plus live Windows re-verification of `a11y-fix-verify.spec.mjs` (`1 passed (4.5s)`, `5 -> 0` violations).
**Tools:** Lighthouse `13.6.0` (accessibility, best practices, SEO; desktop; logged in), `@axe-core/playwright` full scan, Playwright `1.62.1` Chromium.
**Raw reports:** [evidence/rerun-2026-11-29/accessibility/](./evidence/rerun-2026-11-29/accessibility/)
**Rerun:**

```bash
npx playwright test -c tests/team/accessibility/playwright.a11y.config.mjs
node tests/team/accessibility/run_lighthouse.mjs   # needs lighthouse@13.6.0 in .sqe-tools/lh
```

## 1. Automated task and keyboard tests

| Requirement | Test in [ticket-workflows.spec.mjs](../../tests/team/e2e/ticket-workflows.spec.mjs) | What it asserts |
| :--- | :--- | :--- |
| Workflow 1 task, with a rejected value first | `UC-01 Exc-1` | Empty description is refused with "This field is mandatory"; after correction the ticket is created and persisted |
| Workflow 2 task | `UC-03 Main` | Status saved, "Item successfully updated" shown, value persisted |
| Keyboard form completion | `UC-01 Alt-1` | Focus moves Title, Description, editor Help, file chooser, Submit, in that order; Enter submits; typed values are persisted |

All three passed. The keyboard order starts with focus already on Title. It does not test reaching Title from the top of the page.

## 2. Scores for each use case key screen

| Key | Screen (role) | Use cases | Lighthouse A11y | Best practices | SEO | axe rules violated |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `wf1-portal` | `/Helpdesk` (Self-Service) | UC-01, UC-02 | 94 | 100 | 40 | 2 |
| `wf1` | `/Form/Render/1` (Self-Service) | UC-01, UC-02, UC-05 | 87 | 100 | 40 | 5 |
| `wf1-ticket` | Ticket view (Self-Service) | UC-02, UC-05, UC-06 | 96 | 100 | 40 | 1 |
| `wf2` | `/front/ticket.php` (Technician) | UC-03, UC-05, UC-06 | 87 | 100 | 40 | 4 |
| `wf2-ticket` | Ticket form (Technician) | UC-03, UC-04, UC-05 | **73** | 100 | 40 | 8 |

An earlier run on 2026-11-26 covered only `wf1` and `wf2` (Lighthouse 87 and 90, axe 6 and 3). Rule counts differ because that run used a different machine and different ticket data.

## 3. Findings, counted once across both tools

14 distinct rules, 22 rule-and-screen findings. "Both" means Lighthouse and axe reported the same rule; it is listed once. All are in upstream GLPI markup. We did not modify GLPI source, so each fix below is a proposal.

Priority: **P1** critical impact on completing a task, **P2** serious, **P3** moderate or minor. All link to risk [PR-07](./RISK_REGISTER.md).

| ID | Pri | Rule (impact) | Found by | Screens | Element | User impact | Likely root cause | Proposed fix |
| :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| A11Y-01 | P1 | `button-name` (critical) | Both | wf2-ticket | `#single-action` | Screen reader announces an unnamed button, so the user cannot tell what it does | Icon-only button without text | Add `aria-label` |
| A11Y-02 | P1 | `label` (critical) | Both | wf1 | description file input `#fileupload…` | Purpose of the upload control is not announced | Generated input has no `<label>` | Associate a label with the generated ID |
| A11Y-03 | P1 | `aria-valid-attr-value` (critical) | Both | wf2-ticket | `button[data-bs-target="#item-main"]` | Assistive technology gets a broken relationship for the section toggle | An ARIA attribute holds an invalid value | Point it at an existing ID or remove it |
| A11Y-04 | P1 | `aria-allowed-attr` (critical) | Both | wf2-ticket | `input[aria-label="Opening date"]` | State may be announced wrongly on the date field | Unsupported ARIA attribute on the input role | Remove it or use a role that supports it |
| A11Y-05 | P2 | `aria-input-field-name` (serious) | Both | wf1, wf2-ticket | `.select2-selection--multiple` (actor and observer fields) | Users cannot identify who they are adding | Select2 widget does not copy the field label | Bind `aria-labelledby` to the visible label |
| A11Y-06 | P2 | `color-contrast` (serious) | Both | all five | user avatar initials in the header, plus other elements in the raw reports (on `wf1-portal` the second element is the development debug toolbar) | Low-vision users cannot read the text | Foreground and background colours too close | Use at least 4.5:1 |
| A11Y-07 | P2 | `link-name` (serious) | Both | wf2 | 4 icon links such as `#tooltiplink…` | Links are announced without a purpose | Tooltip-only links | Add `aria-label` |
| A11Y-08 | P2 | `accesskeys` (serious) | Both | wf2, wf2-ticket | `a[href$="ticketrecurrent.php"]` | Duplicate access keys make the shortcut unpredictable | Two menu entries share one key | Give each a unique key |
| A11Y-09 | P3 | `heading-order` (moderate) | Both | wf1 | Urgency section heading | Heading navigation skips a level | Section uses `h3` without an `h2` | Use sequential levels |
| A11Y-10 | P3 | `page-has-heading-one` (moderate) | axe | wf2 | document | No main heading to jump to | List page has no `h1` | Add a visible or screen-reader `h1` |
| A11Y-11 | P3 | `landmark-unique` (moderate) | axe | wf2-ticket | `.accordion-item[aria-label="Ticket"]` | Two regions sound identical | Repeated landmark name | Give distinct names |
| A11Y-12 | P3 | `aria-allowed-role` (minor) | axe | wf1, wf2-ticket | Select2 search and selection elements | Role may be announced wrongly | Widget sets a role the element does not allow | Remove or correct the role |
| A11Y-13 | P3 | `target-size` (not rated by axe) | Lighthouse | wf2, wf2-ticket | menu collapse button in `#navbar-menu` | Hard to hit for users with limited dexterity | Target below the size or spacing minimum | At least 24×24 px or add spacing |

| A11Y-14 | P2 | `link-in-text-block` (serious) | Both | wf1-portal | ticket number link such as `#Ticket1679` | Users who cannot tell the colours apart may not see that it is a link (1.43:1 against the surrounding text) | The link is marked by colour only | Underline it, or reach 3:1 against the surrounding text |

**Priority for fixing:** A11Y-01 to A11Y-04 first, starting with the Technician ticket form, which scores lowest and is used by UC-03 and UC-04.

### SEO findings (all five screens)

| ID | Audit | Element | Impact here | Proposed fix |
| :--- | :--- | :--- | :--- | :--- |
| SEO-01 | `is-crawlable` | page indexing directive | Intended for an authenticated internal tool; no user impact | No change; keep private pages unindexed |
| SEO-02 | `meta-description` | `<head>` | None for logged-in users | Optional description tag |
| SEO-03 | `crawlable-anchors` | anchors without a crawlable `href` | Such anchors can also be hard to use without a mouse | Use real links, or buttons for actions |

SEO has low value for pages behind a login, so these are all P3.

## 4. Before-and-after fix (team-owned HTML page)

Files: [before](../../tests/team/accessibility/team-ticket-form.before.html), [after](../../tests/team/accessibility/team-ticket-form.after.html). Both tools were rerun on both versions.

| Measure | Before | After |
| :--- | :---: | :---: |
| Lighthouse accessibility | 72 | 100 |
| Lighthouse best practices | 100 | 100 |
| Lighthouse SEO | 82 | 82 |
| axe violations | 5 (`color-contrast`, `label`, `landmark-one-main`, `page-has-heading-one`, `region`) | 0 |

Changes: added `<main>`, an `<h1>`, a `<label>` for each input, and higher text contrast. The two remaining SEO audits (`meta-description`, `robots-txt`) were not part of the accessibility fix.

**Scope of this result:** the fix is on the team's own page. It does not change any GLPI score above.
