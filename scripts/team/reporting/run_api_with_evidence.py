#!/usr/bin/env python3
"""
Executes tests/team/api/test_ticket_workflows_api.py and tests/team/recovery/test_recovery_no_duplicate.py
with non-intrusive HTTP trace observation (secrets redacted), queries MariaDB shared records (TC-INT-001),
and captures independent genuine screenshots for TC-API-001..006, TC-INT-001, and TC-REC-001.
"""
from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import unittest
from pathlib import Path
import requests
from evidence_capture_lib import render_log_to_raw_and_final

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "tests" / "team" / "api"))
sys.path.insert(0, str(REPO_ROOT / "tests" / "team" / "recovery"))

RAW_DIR = REPO_ROOT / "tests" / "team" / "results" / "raw_cli"
SS_DIR = REPO_ROOT / "docs" / "sqe" / "evidence" / "screenshots"
DOCKER_EXE = r"E:\Docker\Docker\resources\bin\docker.exe"

HTTP_TRACES: dict[str, list[dict]] = {}
CURRENT_BUCKET = "setup"

_orig_request = requests.api.request


def _redact(obj):
    if isinstance(obj, dict):
        return {
            k: ("***REDACTED***" if any(s in k.lower() for s in ("token", "secret", "password")) else _redact(v))
            for k, v in obj.items()
        }
    if isinstance(obj, list):
        return [_redact(x) for x in obj]
    return obj


def _traced_request(method, url, **kwargs):
    resp = _orig_request(method, url, **kwargs)
    req_json = kwargs.get("json")
    try:
        resp_body = resp.json()
    except Exception:
        resp_body = resp.text[:400]
    HTTP_TRACES.setdefault(CURRENT_BUCKET, []).append({
        "method": method.upper(),
        "url": url,
        "request_json": _redact(req_json) if req_json is not None else None,
        "status_code": resp.status_code,
        "response_body": _redact(resp_body),
    })
    return resp


requests.api.request = _traced_request
requests.request = _traced_request


def format_traces(bucket: str) -> str:
    entries = HTTP_TRACES.get(bucket, [])
    lines = []
    for idx, e in enumerate(entries, 1):
        lines.append(f"[{idx}] {e['method']} {e['url']} -> HTTP {e['status_code']}")
        if e["request_json"] is not None:
            lines.append(f"    Request : {json.dumps(e['request_json'], ensure_ascii=False)}")
        body_str = json.dumps(e["response_body"], ensure_ascii=False)
        if len(body_str) > 320:
            body_str = body_str[:320] + " ...}"
        lines.append(f"    Response: {body_str}")
    return "\n".join(lines)


def main() -> None:
    global CURRENT_BUCKET
    import test_ticket_workflows_api as api_mod
    import test_recovery_no_duplicate as rec_mod

    # Ensure requests inside imported modules uses patched functions
    api_mod.requests.post = lambda url, **kw: _traced_request("post", url, **kw)
    api_mod.requests.get = lambda url, **kw: _traced_request("get", url, **kw)
    api_mod.requests.patch = lambda url, **kw: _traced_request("patch", url, **kw)

    test_map = [
        ("test_01_workflow1_create_and_workflow2_shared_read_update", "TC-API-001", "FR-01, FR-02, FR-04, FR-05, FR-07 — WF1 Create & WF2 Read/Update"),
        ("test_02_urgency_3point_bva_from_openapi", "TC-API-002", "FR-03, BR-01 — 3-Point BVA Urgency (DEF-API-01)"),
        ("test_03_self_service_cannot_transition_status_and_state_unchanged", "TC-API-003", "FR-08, BR-03, BR-04 — Self-Service Denied PATCH (DEF-API-02)"),
        ("test_04_invalid_status_transition_rejected_and_unchanged", "TC-API-004", "BR-03 — Invalid Status=99 Accepted [EXPECTED FAIL: DEF-API-03]"),
        ("test_05_repeated_patch_idempotent_no_duplicate_tickets", "TC-API-005", "Repeated PATCH Idempotency (No Duplicates)"),
        ("test_06_missing_required_fields_rejected", "TC-API-006", "FR-03 — Missing Required Name/Content [EXPECTED FAIL: DEF-API-04]"),
    ]

    full_runner_log = io.StringIO()
    loader = unittest.TestLoader()
    suite = loader.loadTestsFromTestCase(api_mod.TestTicketWorkflowsAPI)

    # Custom TestResult tracking per test
    api_mod.TestTicketWorkflowsAPI.setUpClass()
    try:
        for method_name, tc_id, title in test_map:
            CURRENT_BUCKET = tc_id
            single = unittest.TestSuite([api_mod.TestTicketWorkflowsAPI(method_name)])
            buf = io.StringIO()
            res = unittest.TextTestRunner(stream=buf, verbosity=2).run(single)
            out_txt = buf.getvalue().strip()
            full_runner_log.write(f"=== {tc_id}: {title} ===\n{out_txt}\n\n")
            status_tag = "EXPECTED_FAIL" if res.expectedFailures else ("PASS" if res.wasSuccessful() else "FAIL")
            body = f"Test Result: {status_tag}\n{out_txt}\n\n--- Observed HTTP Exchanges (Secrets Redacted) ---\n{format_traces(tc_id)}"
            dims = render_log_to_raw_and_final(
                f"API Test Execution — {tc_id} ({title})",
                f"python tests/team/api/test_ticket_workflows_api.py -k {method_name}",
                body,
                RAW_DIR / "api" / f"{tc_id}.png",
                SS_DIR / "api" / tc_id / f"{tc_id}_01_api-execution-response.png",
            )
            print("API CAPTURED:", tc_id, status_tag, dims)
    finally:
        api_mod.TestTicketWorkflowsAPI.tearDownClass()

    (REPO_ROOT / "tests" / "team" / "results" / "api_http_trace.json").write_text(
        json.dumps(HTTP_TRACES, indent=2), encoding="utf-8"
    )
    (REPO_ROOT / "tests" / "team" / "results" / "api_test_run_live.txt").write_text(
        full_runner_log.getvalue(), encoding="utf-8"
    )

    # Integration DB check (TC-INT-001)
    sql = (
        "SELECT t.id, LEFT(t.name,42) AS title, t.status, t.urgency, t.priority, "
        "MAX(CASE WHEN tu.type=1 THEN tu.users_id END) AS requester_uid, "
        "MAX(CASE WHEN tu.type=2 THEN tu.users_id END) AS assigned_uid "
        "FROM glpi_tickets t LEFT JOIN glpi_tickets_users tu ON tu.tickets_id = t.id "
        "WHERE t.is_deleted = 0 GROUP BY t.id, t.name, t.status, t.urgency, t.priority "
        "ORDER BY t.id DESC LIMIT 12;"
    )
    proc_db = subprocess.run(
        [DOCKER_EXE, "exec", "-i", "glpi-sqe-db", "bash", "-c", 'mariadb -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE"'],
        input=sql, capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    db_out = (proc_db.stdout or "") + ("\n" + proc_db.stderr if proc_db.stderr else "")
    (REPO_ROOT / "tests" / "team" / "results" / "integration_db_check.txt").write_text(db_out, encoding="utf-8")
    dims_int = render_log_to_raw_and_final(
        "Cross-Workflow Shared Record DB Verification (MariaDB 11.8.9) — TC-INT-001",
        "docker exec glpi-sqe-db mariadb -uglpi -p*** glpi_sqe -e \"SELECT t.id, title, status, urgency, priority, requester_uid, assigned_uid ...\"",
        db_out.strip(),
        RAW_DIR / "integration" / "TC-INT-001.png",
        SS_DIR / "integration" / "TC-INT-001" / "TC-INT-001_01_shared-db-record.png",
    )
    print("INT CAPTURED:", dims_int)

    # Recovery Test (TC-REC-001)
    CURRENT_BUCKET = "TC-REC-001"
    rec_mod.requests.post = lambda url, **kw: _traced_request("post", url, **kw)
    rec_mod.requests.get = lambda url, **kw: _traced_request("get", url, **kw)
    rec_mod.requests.patch = lambda url, **kw: _traced_request("patch", url, **kw)
    rec_buf = io.StringIO()
    rec_suite = unittest.TestLoader().loadTestsFromTestCase(rec_mod.TestControlledRecovery)
    rec_res = unittest.TextTestRunner(stream=rec_buf, verbosity=2).run(rec_suite)
    rec_txt = rec_buf.getvalue().strip()
    (REPO_ROOT / "tests" / "team" / "results" / "recovery_test_run.txt").write_text(rec_txt, encoding="utf-8")
    rec_body = f"Test Result: {'PASS' if rec_res.wasSuccessful() else 'FAIL'}\n{rec_txt}\n\n--- Observed Fault Injection -> Retry Traces ---\n{format_traces('TC-REC-001')}"
    dims_rec = render_log_to_raw_and_final(
        "Controlled Failure & Recovery Test (503 Proxy Fault -> Retry, 0 Duplicates) — TC-REC-001",
        "python tests/team/recovery/test_recovery_no_duplicate.py",
        rec_body,
        RAW_DIR / "recovery" / "TC-REC-001.png",
        SS_DIR / "recovery" / "TC-REC-001" / "TC-REC-001_01_recovery-no-duplicate.png",
    )
    print("REC CAPTURED:", dims_rec)


if __name__ == "__main__":
    main()
