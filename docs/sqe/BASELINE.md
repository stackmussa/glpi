# SQE Project Baseline — GLPI

## 1. Project Identification

| Field | Value |
| :--- | :--- |
| **Course / Project** | SE3002 — Software Quality Engineering Final Project (Fall 2026) |
| **Application (MIS)** | GLPI (Gestionnaire Libre de Parc Informatique) |
| **Official Upstream URL** | https://github.com/glpi-project/glpi |
| **Team / Student Fork URL** | https://github.com/stackmussa/glpi |
| **Licence** | GNU General Public License v3.0 (`GPL-3.0`) — see [LICENSE](../../LICENSE) |
| **Selected Release / Version** | `12.0.2` (latest stable release at baseline date) |
| **Upstream Release Tag** | `12.0.2` |
| **Upstream Branch (Fork Default)** | `12.0/bugfixes` |
| **Exact Baseline Commit Hash** | `5b02409c08589067f90f6f1c82c274ab5077b173` |
| **Local Baseline Branch** | `sqe-baseline` (`5b02409c08589067f90f6f1c82c274ab5077b173`) |
| **Annotated Baseline Tag** | `sqe-baseline-2026-11-26` (resolves to `5b02409c08589067f90f6f1c82c274ab5077b173`) |
| **Final Integration Branch** | `sqe-final` (`59f6fcfdce6d9d732d8514fed71f28cbdca16fd3` — integrates PR #2 `sqe-nisar`, PR #3 `sqe-mussa`, PR #11 `zain/sqe-final`, Phase B/G fixes) |
| **Historical Working Branches** | `sqe-work` (initial P00–P16 branch), `sqe-nisar`, `sqe-mussa`, `zain/sqe-final` (merged), `zain/review-fixes` (open PR #1 preserved untouched) |
| **Baseline Date & Time** | `2026-11-26 03:25 (+05:00)` |

---

## 2. Git Remotes

Verified via `git remote -v`:

- `origin` → `https://github.com/stackmussa/glpi` (fetch & push)
- `upstream` → `https://github.com/glpi-project/glpi` (fetch & push)

---

## 3. Fork vs. Upstream Comparison

- **Fork (`origin/12.0/bugfixes`):** `85f2e79c105b5de97556204dc7c8f06de8cda6c7` (`Clarify where and how to report security issues (#26442)`).
- **Upstream (`upstream/12.0/bugfixes`):** `85f2e79c105b5de97556204dc7c8f06de8cda6c7` — exact match; the fork is up to date with upstream `12.0/bugfixes` and has not diverged.
- **Selected Baseline (`12.0.2`):** `5b02409c08589067f90f6f1c82c274ab5077b173` (`Bump version`). Tag `12.0.2` was chosen instead of the ongoing `12.0/bugfixes` branch so the project rests on an immutable, official stable release.

---

## 4. Working Tree Status & Recent Commit History

- **Final Integration State:** Clean on `sqe-final` (`59f6fcfdce6d9d732d8514fed71f28cbdca16fd3`, verified green in GitHub Actions Run `#13` and SonarCloud `stackmussa_glpi` Quality Gate `OK`). All SQE configuration, documentation, and team tests (`tests/team/`, `scripts/team/`, `docs/sqe/`, `openapi/`, `performance/`) are kept separate from GLPI's upstream `src/` business logic.
- **Recent Commit History Leading to `12.0.2` (`git log -n 5 --oneline`):**
  - `5b02409c08` Bump version *(tag: `12.0.2`, `sqe-baseline`, `sqe-baseline-2026-11-26`)*
  - `c9834f0ff2` Update locales
  - `4a4415af89` Harden IDOR token checks
  - `521da49361` Fix tests
  - `ae403dbb0b` Prevent is_private from bypassing document access rights

---

## 5. Known Deviations & Preservation Rules

- **Baseline Preservation:** `sqe-baseline` and `sqe-baseline-2026-11-26` must never be modified, rebased, or force-pushed.
- **Work Branch:** All SQE configuration, documentation, and team tests (`tests/team/`) are placed on `sqe-work`.
- **Deviations from `12.0.2`:** None at baseline. Any SQE-specific Docker/environment files or documentation added on `sqe-work` will be tracked separately from GLPI's core business logic.
