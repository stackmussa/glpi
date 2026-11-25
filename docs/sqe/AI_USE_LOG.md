# AI Use Log — SE3002 SQE Final Project (Fall 2026)

In accordance with Section 7 of the assignment brief, all AI-assisted work is disclosed below. Every output, command, and file was inspected and verified against actual tool execution and repository state.

| Date | Tool / Assistant | Purpose | Prompt / Task Summary | Output Produced | Verification / Changes Made by Team |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-11-26 | Antigravity | Stage 1–3: Environment inspection, fork cloning, baseline preservation | Inspect Windows/Docker/storage, clone `stackmussa/glpi`, add `upstream`, lock `12.0.2` (`5b02409c08589067f90f6f1c82c274ab5077b173`) | `sqe-baseline`, `sqe-baseline-2026-11-26`, `sqe-work`, `docs/sqe/BASELINE.md` | Verified `git rev-parse 12.0.2^{}`, `git remote -v`, and `git branch -vv` outputs directly. |
| 2026-11-26 | Antigravity | Stage 4: Windows-first Docker setup for GLPI 12.0.2 | Create separate `docker-compose.sqe.yml`, `.env.sqe.example`, `.env.sqe`, update `.gitignore`, install Composer/npm/DB | `docker-compose.sqe.yml`, `.env.sqe.example`, `.gitignore`, running `glpi-sqe-app` & `glpi-sqe-db` | Verified HTTP 200 at `http://127.0.0.1:8080`, `php bin/console system:status` OK before & after container restart, and clean container logs. |
| 2026-11-26 | Antigravity | P01: Source reconnaissance & scope freeze | Inspect `Ticket.php`, `CommonITILObject.php`, `ITILController.php`, `CoreController.php`, and `glpi_profiles` / `glpi_profilerights` | `WORKFLOW_SCOPE.md`, `REQUIREMENTS.md`, `BUSINESS_RULES.md`, `TEST_BASIS.md` | Verified line numbers, method signatures, status constants, and DB profile bitmasks directly against GLPI `12.0.2`. |
