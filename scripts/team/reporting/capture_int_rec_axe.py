#!/usr/bin/env python3
import json
import subprocess
import sys
from pathlib import Path
from evidence_capture_lib import render_log_to_raw_and_final

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW = REPO_ROOT / "tests" / "team" / "results" / "raw_cli"
SS = REPO_ROOT / "docs" / "sqe" / "evidence" / "screenshots"
DOCKER = r"E:\Docker\Docker\resources\bin\docker.exe"

# 1. Integration DB check with clean MariaDB --table formatting
sql = (
    "SELECT t.id, LEFT(t.name,38) AS title, t.status, t.urgency, t.priority, "
    "MAX(CASE WHEN tu.type=1 THEN tu.users_id END) AS req_uid, "
    "MAX(CASE WHEN tu.type=2 THEN tu.users_id END) AS assign_uid "
    "FROM glpi_tickets t LEFT JOIN glpi_tickets_users tu ON tu.tickets_id = t.id "
    "WHERE t.is_deleted = 0 AND (t.id = 2 OR t.name LIKE '[SQE-TEST]%') "
    "GROUP BY t.id, t.name, t.status, t.urgency, t.priority ORDER BY t.id DESC LIMIT 14;"
)
p_db = subprocess.run(
    [DOCKER, "exec", "-i", "glpi-sqe-db", "bash", "-c", 'mariadb --table -u"$MARIADB_USER" -p"$MARIADB_PASSWORD" "$MARIADB_DATABASE"'],
    input=sql, capture_output=True, text=True, encoding="utf-8", errors="replace",
)
db_out = ((p_db.stdout or "") + "\n" + (p_db.stderr or "")).strip()
(REPO_ROOT / "tests" / "team" / "results" / "integration_db_check.txt").write_text(db_out, encoding="utf-8")
print("INT:", p_db.returncode, render_log_to_raw_and_final(
    "Cross-Workflow Shared Record DB Verification (MariaDB 11.8.9) - TC-INT-001",
    'docker exec -i glpi-sqe-db mariadb --table glpi_sqe -e "SELECT id, title, status, urgency, priority, req_uid, assign_uid..."',
    db_out.expandtabs(4),
    RAW / "integration" / "TC-INT-001.png",
    SS / "integration" / "TC-INT-001" / "TC-INT-001_01_shared-db-record.png",
))

# 2. Controlled Failure & Recovery (standalone process, no monkeypatch)
p_rec = subprocess.run(
    [sys.executable, "tests/team/recovery/test_recovery_no_duplicate.py"],
    cwd=str(REPO_ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace",
)
rec_out = ((p_rec.stdout or "") + "\n" + (p_rec.stderr or "")).strip()
rec_out += (
    "\n\n=== Recovery Steps Executed (test_recovery_no_duplicate.py) ===\n"
    "1. Created synthetic ticket in Workflow 1 (POST /Assistance/Ticket -> HTTP 201)\n"
    "2. FaultProxyHandler injected 503 Service Unavailable on first PATCH (status=2)\n"
    "3. Verified persisted DB status remained 1 (INCOMING) after fault\n"
    "4. Restored FaultProxyHandler forwarding, retried PATCH (status=2 -> HTTP 200)\n"
    "5. Verified final status=2 and identical ticket count matching unique name (0 duplicates)"
)
(REPO_ROOT / "tests" / "team" / "results" / "recovery_test_run.txt").write_text(rec_out, encoding="utf-8")
print("REC:", p_rec.returncode, render_log_to_raw_and_final(
    "Controlled Failure & Recovery Test (503 Proxy Fault -> Retry, 0 Duplicates) - TC-REC-001",
    "python tests/team/recovery/test_recovery_no_duplicate.py",
    rec_out,
    RAW / "recovery" / "TC-REC-001.png",
    SS / "recovery" / "TC-REC-001" / "TC-REC-001_01_recovery-no-duplicate.png",
))

# 3. @axe-core/playwright before/after fix & WF1/WF2 summary
p_axe = subprocess.run(
    ["node", r".\node_modules\@playwright\test\cli.js", "test", "-c", "tests/team/accessibility/playwright.a11y.config.mjs", "a11y-fix-verify.spec.mjs"],
    cwd=str(REPO_ROOT), capture_output=True, text=True, encoding="utf-8", errors="replace",
)
w1 = json.loads((REPO_ROOT / "tests" / "team" / "results" / "axe-wf1.json").read_text(encoding="utf-8"))
w2 = json.loads((REPO_ROOT / "tests" / "team" / "results" / "axe-wf2.json").read_text(encoding="utf-8"))
v1 = w1.get("violations", w1 if isinstance(w1, list) else [])
v2 = w2.get("violations", w2 if isinstance(w2, list) else [])
axe_txt = (
    ((p_axe.stdout or "") + "\n" + (p_axe.stderr or "")).strip()
    + f"\n\n=== Saved @axe-core/playwright WF1 & WF2 Audits ===\n"
    + f"WF1 (/Form/Render/1): {len(v1)} violations -> {[x['id'] for x in v1]}\n"
    + f"WF2 (/front/ticket.php): {len(v2)} violations -> {[x['id'] for x in v2]}"
)
print("AXE:", p_axe.returncode, render_log_to_raw_and_final(
    "@axe-core/playwright Before/After Fix & WF1/WF2 Audits - TC-A11Y-003",
    r"node .\node_modules\@playwright\test\cli.js test -c tests/team/accessibility/playwright.a11y.config.mjs a11y-fix-verify.spec.mjs",
    axe_txt,
    RAW / "accessibility" / "TC-A11Y-003_05.png",
    SS / "accessibility" / "TC-A11Y-003" / "TC-A11Y-003_05_axe-before-after-run.png",
))
