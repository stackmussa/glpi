#!/usr/bin/env python3
"""
Controlled Failure & Recovery Test (P10).

A local test-double proxy stands between the client and GLPI. While the simulated
dependency is down it answers 503 and does not forward the write. The test checks
persisted state after the failure, restores the proxy, retries, and counts the
matching tickets to prove that the retry left exactly one record.

Limitation: the request never reaches GLPI during the fault, so this does not
cover a failure that happens halfway through a server-side write.
"""

from __future__ import annotations

from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import threading
import unittest
import uuid

import requests

ROOT = Path(__file__).resolve().parents[3]
GLPI_API = os.environ.get("GLPI_API_BASE_URL", "http://127.0.0.1:8080/api.php/v2.1")
TEST_PASSWORD = os.environ.get("SQE_TEST_USER_PASSWORD", "SqeTest!2026")
AUTH_PATH = ROOT / "tests" / "team" / ".auth" / "oauth.local.json"


class FaultState:
    fail_writes = True
    blocked = 0
    forwarded = 0


class FaultProxyHandler(BaseHTTPRequestHandler):
    def _handle_write(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        payload = self.rfile.read(length) if length > 0 else b""

        if FaultState.fail_writes:
            FaultState.blocked += 1
            self._reply(503, json.dumps({"error": "Simulated dependency unavailable"}).encode("utf-8"))
            return

        FaultState.forwarded += 1
        headers = {"Authorization": self.headers.get("Authorization", ""), "Content-Type": "application/json"}
        resp = requests.request(self.command, f"{GLPI_API}{self.path}", headers=headers, data=payload, timeout=60)
        self._reply(resp.status_code, resp.content)

    def _reply(self, status: int, body: bytes) -> None:
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    do_POST = _handle_write
    do_PATCH = _handle_write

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
    def setUp(self) -> None:
        auth_cfg = json.loads(AUTH_PATH.read_text(encoding="utf-8"))
        self.self_h = {"Authorization": f"Bearer {get_token('sqe_selfservice', TEST_PASSWORD, auth_cfg)}"}
        self.tech_h = {"Authorization": f"Bearer {get_token('sqe_technician', TEST_PASSWORD, auth_cfg)}"}

        FaultState.fail_writes = True
        FaultState.blocked = FaultState.forwarded = 0
        server = HTTPServer(("127.0.0.1", 0), FaultProxyHandler)
        self.proxy = f"http://127.0.0.1:{server.server_address[1]}"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)

    def tickets_named(self, name: str) -> list[dict]:
        """Read persisted tickets straight from GLPI, bypassing the proxy."""
        resp = requests.get(
            f"{GLPI_API}/Assistance/Ticket",
            headers=self.tech_h,
            params={"filter": f'name=="{name}"', "limit": 50},
            timeout=60,
        )
        self.assertIn(resp.status_code, (200, 206), resp.text)
        return resp.json()

    def record(self, step: str, **observed) -> None:
        """Print what was actually observed, so saved output is self-describing."""
        print(f"\n[observed] {step}: " + ", ".join(f"{k}={v}" for k, v in observed.items()), flush=True)

    def test_failed_create_and_update_recover_without_duplicates(self) -> None:
        name = f"[SQE-TEST] Recovery {uuid.uuid4().hex[:12]}"
        body = {"name": name, "content": "Controlled recovery test", "urgency": 3}
        self.assertEqual(self.tickets_named(name), [])

        # 1. Create fails while the dependency is down: nothing is persisted.
        failed = requests.post(f"{self.proxy}/Assistance/Ticket", headers=self.self_h, json=body, timeout=30)
        self.assertEqual(failed.status_code, 503)
        after_fault = self.tickets_named(name)
        self.assertEqual(len(after_fault), 0)
        self.record("create during fault", http=failed.status_code, matching_tickets=len(after_fault))

        # 2. Restore and retry: exactly one record exists.
        FaultState.fail_writes = False
        retried = requests.post(f"{self.proxy}/Assistance/Ticket", headers=self.self_h, json=body, timeout=60)
        self.assertEqual(retried.status_code, 201, retried.text)
        ticket_id = retried.json()["id"]
        after_retry = self.tickets_named(name)
        self.assertEqual([t["id"] for t in after_retry], [ticket_id])
        self.record("create retry", http=retried.status_code, ticket_id=ticket_id, matching_tickets=len(after_retry))

        # 3. State change fails during a second fault: status stays New (1).
        FaultState.fail_writes = True
        url = f"{self.proxy}/Assistance/Ticket/{ticket_id}"
        failed = requests.patch(url, headers=self.tech_h, json={"status": 2}, timeout=30)
        self.assertEqual(failed.status_code, 503)
        status = self.tickets_named(name)[0]["status"]["id"]
        self.assertEqual(status, 1)
        self.record("update during fault", http=failed.status_code, status=status)

        # 4. Restore and retry: expected final state, still one record.
        FaultState.fail_writes = False
        retried = requests.patch(url, headers=self.tech_h, json={"status": 2}, timeout=60)
        self.assertEqual(retried.status_code, 200, retried.text)
        final = self.tickets_named(name)
        self.assertEqual([t["id"] for t in final], [ticket_id])
        self.assertEqual(final[0]["status"]["id"], 2)
        self.record("update retry", http=retried.status_code, status=final[0]["status"]["id"], matching_tickets=len(final))

        self.assertEqual((FaultState.blocked, FaultState.forwarded), (2, 2))


if __name__ == "__main__":
    unittest.main(verbosity=2)
