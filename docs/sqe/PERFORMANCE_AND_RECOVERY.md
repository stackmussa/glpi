# Performance & Controlled Recovery Report — GLPI 12.0.2 (P10)

**Target Operation:** `POST /api.php/v2.1/Assistance/Ticket` (Workflow 1 state-changing write)  
**Predeclared Thresholds (`EC-03`, `PR-08`):** `p95 <= 1000 ms`, `unexpected failure rate < 1%`  
**k6 Version:** `grafana/k6:0.54.0` (over `glpi_sqe_net` -> `http://glpi-sqe-app/api.php/v2.1`)  
**Script:** [ticket_create_load.js](../../performance/k6/ticket_create_load.js)  
**Raw Summaries:** `tests/team/results/k6-1vu-run1.json`, `k6-1vu-run2.json`, `k6-5vu-run1.json`, `k6-5vu-run2.json`

---

## 1. k6 Load Test Results (4 Runs × 60s Steady Load)

| Run | VUs | Duration | Completed Reqs | Throughput (`req/s`) | `p95` (`ms`) | Unexpected Failure `%` | Threshold Check |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `1vu-run1` | 1 | 60s | 8 | 0.122 | **8511.96** | **0.00%** | Failures PASS; `p95 > 1000ms` (**FAIL**) |
| `1vu-run2` | 1 | 60s | 8 | 0.121 | **8647.65** | **0.00%** | Failures PASS; `p95 > 1000ms` (**FAIL**) |
| `5vu-run1` | 5 | 60s | 48 | 0.713 | **8389.61** | **0.00%** | Failures PASS; `p95 > 1000ms` (**FAIL**) |
| `5vu-run2` | 5 | 60s | 50 | 0.750 | **8353.87** | **0.00%** | Failures PASS; `p95 > 1000ms` (**FAIL**) |

### Interpretation
- **Reliability:** `0.00%` unexpected failures across all 114 requests (100% HTTP `201` checks passed).
- **Latency (`DEF-PERF-01`):** `p95` (`8.35s–8.65s`) exceeded the `1000ms` target on all 4 runs. Root cause: GLPI `12.0.2` runs inside `glpi-development-env` (`APP_ENV=development` with Symfony profiler) over a Windows NTFS → WSL2 9p bind mount (`E:\S5\SQE\Project\glpi:/var/www/glpi`), causing high per-request filesystem/boot latency.

---

## 2. Controlled Failure & Recovery Test

- **Test Script:** [test_recovery_no_duplicate.py](../../tests/team/recovery/test_recovery_no_duplicate.py)
- **Method:** Local fault-injecting HTTP proxy (`FaultProxyHandler`) returned `503 Service Unavailable` before forwarding `PATCH /Assistance/Ticket/{id}` (`status = 2`), verified persisted DB state remained `1` (`INCOMING`), restored proxy forwarding, retried `PATCH`, and verified final state `2` (`ASSIGNED`) with **0 duplicate tickets**.
- **Result:** `Ran 1 test in 50.920s — OK`.
