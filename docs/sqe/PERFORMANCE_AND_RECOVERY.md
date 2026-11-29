# Performance and Controlled Recovery — GLPI 12.0.2 (P10)

**Operation:** `POST /api.php/v2.1/Assistance/Ticket` (the WF-1 write).
**Tool:** `grafana/k6:0.54.0`. **Script:** [ticket_create_load.js](../../performance/k6/ticket_create_load.js). **Runner:** [run_perf.py](../../performance/k6/run_perf.py).

## 1. Limits

The limits were declared before the first runs (`EC-03`, `PR-08`) and have not been changed. The reasons below were written down on 2026-11-28, after the first results.

| Workload | p95 limit | Unexpected failure limit |
| :--- | :---: | :---: |
| 1 virtual user, 60 s | at most 1000 ms | below 1% |
| 5 virtual users, 60 s | at most 1000 ms | below 1% |

- **1000 ms:** a user submitting a ticket waits for this call. About one second keeps the action feeling uninterrupted.
- **Same limit at 5 users:** five simultaneous submitters is light use for a helpdesk, so latency should not degrade past the single-user limit.
- **Below 1%:** a failed submission loses a support request, so failures should be rare. Any response other than HTTP 201 counts as unexpected.

## 2. Results

Each setup ran twice for 60 s, with all virtual users started at once (`constant-vus`), so the whole window is at the target load.

### 2.1 Linux run, 2026-11-29 (`sqe-final` plus this branch)
Before each of the four runs, `run_perf.py` reset the synthetic tickets, reseeded and fetched a new token, so every run started from the same data. Raw summaries and console output: [evidence/rerun-2026-11-29/performance/](./evidence/rerun-2026-11-29/performance/).

| Run | Requests | Requests/s | p95 (ms) | Unexpected failures | p95 limit | Failure limit |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 VU, run 1 | 200 | 3.332 | 331.3 | 0.00% | PASS | PASS |
| 1 VU, run 2 | 199 | 3.305 | 340.7 | 0.00% | PASS | PASS |
| 5 VUs, run 1 | 638 | 10.590 | 637.9 | 0.00% | PASS | PASS |
| 5 VUs, run 2 | 683 | 11.319 | 558.3 | 0.00% | PASS | PASS |

An earlier run of the same script on 2026-11-28, before the three branches were combined, also met both limits (p95 371 to 623 ms; [raw output](./evidence/rerun-2026-11-28/performance/)).

### 2.2 Windows run, 2026-11-26
These runs did not reset data between runs.

| Run | Requests | Requests/s | p95 (ms) | Unexpected failures | p95 limit | Failure limit |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 VU, run 1 | 8 | 0.122 | 8511.96 | 0.00% | **FAIL** | PASS |
| 1 VU, run 2 | 8 | 0.121 | 8647.65 | 0.00% | **FAIL** | PASS |
| 5 VUs, run 1 | 48 | 0.713 | 8389.61 | 0.00% | **FAIL** | PASS |
| 5 VUs, run 2 | 50 | 0.750 | 8353.87 | 0.00% | **FAIL** | PASS |

With only 8 requests, a 1 VU p95 from this run is close to the slowest single request.

### 2.3 Interpretation
- **Linux:** both limits are met. Going from 1 to 5 users raises throughput about 3.3 times while p95 rises from about 0.34 s to between 0.56 and 0.64 s.
- **Windows:** the p95 limit was missed by about 8 times, even with one user. Reliability met its limit.
- **Same application code, very different latency.** The most likely cause is the Windows setup: the source tree is bind-mounted from NTFS into a WSL2 Linux container, which makes file access slow, and PHP reads many files per request. This is an inference. The two runs also differ in hardware, operating system, MariaDB patch version and data volume, and we did not isolate the mount on the Windows machine.
- **To confirm it:** on the Windows machine, move the source into a Docker volume or the WSL2 file system, change nothing else, and rerun.
- **[DEF-PERF-01](https://github.com/stackmussa/glpi/issues/9)** (GitHub Issue #9) remains valid for the Windows environment. It did not reproduce on Linux. Neither result is a production capacity claim: both use `GLPI_ENVIRONMENT_TYPE=development`.

| Finding | Severity | Root cause | Risk | Fix |
| :--- | :--- | :--- | :--- | :--- |
| [DEF-PERF-01](https://github.com/stackmussa/glpi/issues/9): p95 about 8.4 to 8.6 s on Windows | Major | Likely bind-mount file latency (unconfirmed) | [PR-08](./RISK_REGISTER.md), PJ-01 | Keep source on a Linux file system; measure with a production configuration |

## 3. Test environments

| Item | Linux (2026-11-28 and 29) | Windows (2026-11-26) |
| :--- | :--- | :--- |
| Host | Ubuntu 24.04.4 LTS, Intel i3-1215U, 8 threads, 15 GiB | Windows, Docker Desktop on WSL2 (see [ENVIRONMENT.md](./ENVIRONMENT.md)) |
| Docker | 29.8.0 | see `ENVIRONMENT.md` |
| PHP / GLPI | 8.4.28 / 12.0.2 | 8.4.28 / 12.0.2 |
| MariaDB | 11.8.10 | 11.8.9 |

**Linux setup notes** (in addition to [SETUP.md](./SETUP.md)): the first page load tried to compile stylesheets and hit PHP's 30-second limit, leaving pages unstyled. We ran `docker exec glpi-sqe-app php bin/console build:compile_scss` and set `max_execution_time=300` in `/usr/local/etc/php/custom_conf.d/zz-local.ini` before any test run.

**Reproduce:**
```bash
python3 performance/k6/run_perf.py
```

## 4. Controlled failure and recovery

**Test:** [test_recovery_no_duplicate.py](../../tests/team/recovery/test_recovery_no_duplicate.py). A local test-double proxy answers HTTP 503 without forwarding the write while the simulated dependency is down. Persisted state is read straight from GLPI, bypassing the proxy.

| Step | Action | Observed (2026-11-29) |
| :--- | :--- | :--- |
| 1 | Create a uniquely named ticket during the fault | HTTP 503; matching tickets: 0 |
| 2 | Restore and retry the create | HTTP 201; matching tickets: 1 |
| 3 | Update status to `2` during a second fault | HTTP 503; status still `1` |
| 4 | Restore and retry the update | HTTP 200; status `2`; matching tickets: 1 |

Result: `Ran 1 test in 4.318s — OK` ([output](./evidence/rerun-2026-11-29/recovery.txt)).

**Correction:** the version run on 2026-11-26 changed status only and never counted tickets, although its evidence text said it had verified 0 duplicates. That text was appended by the capture script, not produced by the test. The current test counts matching tickets, and the appended text has been removed from the capture script. Screenshot `SS-37` shows the old version and must not be used as evidence for the duplicate check.

**Limit:** the request never reaches GLPI during the fault. This does not cover a failure partway through a server-side write.
