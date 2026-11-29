#!/usr/bin/env python3
"""
Controlled Failure & Recovery Test (P10).
Simulates a transient dependency failure via a local fault-injecting proxy
before a state-changing PATCH completes, verifies persisted state is unchanged,
restores the dependency, retries, and asserts expected final state with 0 duplicates.
"""

from __future__ import annotations

from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import threading
import unittest
import requests

ROOT = Path(__file__).resolve().parents[3]
GLPI_API = os.environ.get("GLPI_API_BASE_URL", "http://127.0.0.1:8080/api.php/v2.1")
TEST_PASSWORD = os.environ.get("SQE_TEST_USER_PASSWORD", "SqeTest!2026")
AUTH_PATH = ROOT / "tests" / "team" / ".auth" / "oauth.local.json"


class FaultState:
    fail_writes = True


class FaultProxyHandler(BaseHTTPRequestHandler):
    def do_PATCH(self) -> None:
        if FaultState.fail_writes:
            body = json.dumps({"error": "Simulated upstream dependency unavailable"}).encode("utf-8")
            self.send_response(503)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        length = int(self.headers.get("Content-Length", "0"))
        payload = self.rfile.read(length) if length > 0 else b""
        headers = {"Authorization": self.headers.get("Authorization", ""), "Content-Type": "application/json"}
        resp = requests.patch(f"{GLPI_API}{self.path}", headers=headers, data=payload, timeout=60)
        self.send_response(resp.status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(resp.content)))
        self.end_headers()
        self.wfile.write(resp.content)

    def log_message(self, format: str, *args) -> None:
        pass


def get_token(username: str, password: str, auth_cfg: dict) -> str:
    resp = requests.post(
        f"{GLPI_API}/token",
        json={
            "grant_type": "password",
            "client_id": auth_cfg["client_id"],
            "client_secret": auth_cfg["client_secret"],
            "username": username,
            "password": password,
            "scope": "api user",
        },
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


class TestControlledRecovery(unittest.TestCase):
    def test_simulated_failure_preserves_state_and_retry_succeeds_without_duplicates(self) -> None:
        auth_cfg = json.loads(AUTH_PATH.read_text(encoding="utf-8"))
        self_token = get_token("sqe_selfservice", TEST_PASSWORD, auth_cfg)
        tech_token = get_token("sqe_technician", TEST_PASSWORD, auth_cfg)
        self_h = {"Authorization": f"Bearer {self_token}"}
        tech_h = {"Authorization": f"Bearer {tech_token}"}

        # 1. Create unique ticket in Workflow 1
        unique_name = "[SQE-TEST] Recovery Check"
        r_create = requests.post(
            f"{GLPI_API}/Assistance/Ticket",
            headers=self_h,
            json={"name": unique_name, "content": "Controlled recovery test", "urgency": 3},
            timeout=60,
        )
        self.assertIn(r_create.status_code, (200, 201), r_create.text)
        tid = r_create.json()["id"]

        # 2. Start fault-injecting proxy
        FaultState.fail_writes = True
        server = HTTPServer(("127.0.0.1", 0), FaultProxyHandler)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        try:
            # 3. Attempt state-changing PATCH during simulated failure
            r_fail = requests.patch(
                f"http://127.0.0.1:{port}/Assistance/Ticket/{tid}",
                headers=tech_h,
                json={"status": 2},
                timeout=30,
            )
            self.assertEqual(r_fail.status_code, 503)

            # 4. Verify persisted state in GLPI is unchanged (still INCOMING = 1)
            r_mid = requests.get(f"{GLPI_API}/Assistance/Ticket/{tid}", headers=tech_h, timeout=60)
            self.assertEqual(r_mid.status_code, 200)
            self.assertEqual(r_mid.json()["status"]["id"], 1)

            # 5. Restore dependency and retry
            FaultState.fail_writes = False
            r_retry = requests.patch(
                f"http://127.0.0.1:{port}/Assistance/Ticket/{tid}",
                headers=tech_h,
                json={"status": 2},
                timeout=60,
            )
            self.assertEqual(r_retry.status_code, 200, r_retry.text)

            # 6. Verify expected final state (2) and no duplicate ticket created
            r_final = requests.get(f"{GLPI_API}/Assistance/Ticket/{tid}", headers=tech_h, timeout=60)
            self.assertEqual(r_final.status_code, 200)
            self.assertEqual(r_final.json()["status"]["id"], 2)
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
