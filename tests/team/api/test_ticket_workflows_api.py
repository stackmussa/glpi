#!/usr/bin/env python3
"""
API & Integration tests for GLPI 12.0.2 Assistance / Tickets (P06).
Consumes OpenAPI-generated EP and 3-point BVA vectors from
tests/team/fixtures/generated_api_data.json.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
import unittest
import requests

ROOT = Path(__file__).resolve().parents[3]
BASE_URL = os.environ.get("GLPI_API_BASE_URL", "http://127.0.0.1:8080/api.php/v2.1")
TEST_PASSWORD = os.environ.get("SQE_TEST_USER_PASSWORD", "SqeTest!2026")
FIXTURE_PATH = ROOT / "tests" / "team" / "fixtures" / "generated_api_data.json"
AUTH_PATH = ROOT / "tests" / "team" / ".auth" / "oauth.local.json"


def get_oauth_token(username: str, password: str, auth_cfg: dict) -> str:
    resp = requests.post(
        f"{BASE_URL}/token",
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
    if resp.status_code != 200:
        raise RuntimeError(f"OAuth token failed for {username}: {resp.status_code} {resp.text}")
    return resp.json()["access_token"]


class TestTicketWorkflowsAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.generated = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
        cls.auth_cfg = json.loads(AUTH_PATH.read_text(encoding="utf-8"))
        cls.self_token = get_oauth_token("sqe_selfservice", TEST_PASSWORD, cls.auth_cfg)
        cls.tech_token = get_oauth_token("sqe_technician", TEST_PASSWORD, cls.auth_cfg)
        cls.self_headers = {"Authorization": f"Bearer {cls.self_token}"}
        cls.tech_headers = {"Authorization": f"Bearer {cls.tech_token}"}

    def test_01_workflow1_create_and_workflow2_shared_read_update(self) -> None:
        """FR-01, FR-02, FR-04, FR-05, FR-07: Create via Self-Service, read & update same ID via Technician."""
        create_schema = self.generated["schemas"]["TicketCreate"]
        nominal_name = create_schema["name"]["equivalence_partitions"]["valid"][0]["value"]
        nominal_content = create_schema["content"]["equivalence_partitions"]["valid"][0]["value"]

        res_create = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"name": nominal_name, "content": nominal_content, "urgency": 3},
            timeout=60,
        )
        self.assertIn(res_create.status_code, (200, 201), res_create.text)
        ticket_id = res_create.json()["id"]
        self.assertGreater(ticket_id, 0)

        res_get_self = requests.get(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.self_headers,
            timeout=60,
        )
        self.assertEqual(res_get_self.status_code, 200, res_get_self.text)
        self.assertEqual(res_get_self.json()["id"], ticket_id)
        self.assertEqual(res_get_self.json()["status"]["id"], 1)

        res_get_tech = requests.get(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.tech_headers,
            timeout=60,
        )
        self.assertEqual(res_get_tech.status_code, 200, res_get_tech.text)

        res_patch_tech = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.tech_headers,
            json={"status": 2},
            timeout=60,
        )
        self.assertEqual(res_patch_tech.status_code, 200, res_patch_tech.text)

        res_verify = requests.get(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.tech_headers,
            timeout=60,
        )
        self.assertEqual(res_verify.status_code, 200)
        self.assertEqual(res_verify.json()["status"]["id"], 2)

    def test_02_urgency_3point_bva_from_openapi(self) -> None:
        """FR-03, BR-01: 3-point BVA urgency (0, 1, 2, 4, 5, 6); out-of-range defaults to 3 (DEF-API-01)."""
        bva_points = self.generated["schemas"]["TicketCreate"]["urgency"]["bva_3_point"]
        for pt in bva_points:
            val = pt["value"]
            expected = pt["expected"]
            with self.subTest(point=pt["point"], urgency=val):
                resp = requests.post(
                    f"{BASE_URL}/Assistance/Ticket",
                    headers=self.self_headers,
                    json={
                        "name": f"[SQE-TEST] BVA urgency {val}",
                        "content": "Generated 3-point BVA test",
                        "urgency": val,
                    },
                    timeout=60,
                )
                self.assertIn(resp.status_code, (200, 201, 400, 422), resp.text)
                if resp.status_code in (200, 201):
                    tid = resp.json()["id"]
                    read_back = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60).json()
                    if expected == "valid":
                        self.assertEqual(read_back["urgency"], val)
                    else:
                        # DEF-API-01: GLPI 12.0.2 silently clamps/defaults out-of-range urgency to 3 instead of 400
                        self.assertEqual(read_back["urgency"], 3)

    def test_03_self_service_cannot_transition_status_and_state_unchanged(self) -> None:
        """FR-08, BR-03, BR-04: Self-Service PATCH fails (500 DEF-API-02) and persisted state is unchanged."""
        res_create = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"name": "[SQE-TEST] Role restriction check", "content": "Verify Self-Service PATCH blocked", "urgency": 3},
            timeout=60,
        )
        self.assertIn(res_create.status_code, (200, 201), res_create.text)
        ticket_id = res_create.json()["id"]

        res_patch = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.self_headers,
            json={"status": 5},
            timeout=60,
        )
        self.assertNotIn(res_patch.status_code, (200, 201, 204), res_patch.text)

        res_read = requests.get(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, timeout=60)
        self.assertEqual(res_read.status_code, 200)
        self.assertEqual(res_read.json()["status"]["id"], 1)

    @unittest.expectedFailure
    def test_04_invalid_status_transition_rejected_and_unchanged(self) -> None:
        """BR-03 / DEF-API-03: GLPI 12.0.2 HL API accepts invalid status=99 with HTTP 200 (known defect)."""
        res_create = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"name": "[SQE-TEST] Invalid status 99", "content": "Verify invalid status rejection", "urgency": 2},
            timeout=60,
        )
        self.assertIn(res_create.status_code, (200, 201), res_create.text)
        ticket_id = res_create.json()["id"]

        res_patch = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.tech_headers,
            json={"status": 99},
            timeout=60,
        )
        self.assertIn(res_patch.status_code, (400, 422), res_patch.text)

    def test_05_repeated_patch_idempotent_no_duplicate_tickets(self) -> None:
        """Repeated PATCH to status=2 is idempotent and does not create duplicate tickets."""
        res_create = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"name": "[SQE-TEST] Repeat PATCH idempotency", "content": "Idempotency check", "urgency": 3},
            timeout=60,
        )
        self.assertIn(res_create.status_code, (200, 201), res_create.text)
        ticket_id = res_create.json()["id"]

        r1 = requests.patch(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, json={"status": 2}, timeout=60)
        r2 = requests.patch(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, json={"status": 2}, timeout=60)
        self.assertEqual(r1.status_code, 200, r1.text)
        self.assertEqual(r2.status_code, 200, r2.text)

        res_read = requests.get(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, timeout=60)
        self.assertEqual(res_read.status_code, 200)
        self.assertEqual(res_read.json()["status"]["id"], 2)

    @unittest.expectedFailure
    def test_06_missing_required_fields_rejected(self) -> None:
        """EP missing_required / DEF-API-04: GLPI 12.0.2 HL API accepts POST without name/content (HTTP 201)."""
        resp = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"urgency": 3},
            timeout=60,
        )
        self.assertIn(resp.status_code, (400, 422), resp.text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
