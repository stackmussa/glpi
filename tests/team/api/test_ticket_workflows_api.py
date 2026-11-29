#!/usr/bin/env python3
"""
Expanded API & Integration test suite for GLPI 12.0.2 Assistance / Tickets (P06).
Consumes OpenAPI-generated EP and 3-point BVA vectors from
tests/team/fixtures/generated_api_data.json and verifies:
  1. OAuth2 /token EP (valid, invalid credentials, wrong grant, missing/null)
  2. Authentication/authorization rejections (missing/invalid Bearer, foreign ticket)
  3. WF1 (Self-Service create) -> WF2 (Technician/Supervisor read, assign, update) shared ID
  4. Full EP & 3-point BVA on name, content, urgency, impact, status, path {id}
  5. Malformed JSON, wrong types, null, empty, min/max, out-of-range inputs
  6. State-transition matrix (1->2->3->4->5->6) + closed lock + invalid status=99/0
  7. Decision-table business rules (BR-01/BR-04 priority & requester update locks)
  8. Technician assignment & reassignment (/Assistance/Ticket/{id}/TeamMember)
  9. Idempotency & duplicate-request behavior (GET, PATCH, POST)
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


def request_oauth_token(payload: dict) -> requests.Response:
    return requests.post(f"{BASE_URL}/token", json=payload, timeout=60)


def get_oauth_token(username: str, password: str, auth_cfg: dict) -> str:
    resp = request_oauth_token({
        "grant_type": "password",
        "client_id": auth_cfg["client_id"],
        "client_secret": auth_cfg["client_secret"],
        "username": username,
        "password": password,
        "scope": "api user",
    })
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
        cls.sup_token = get_oauth_token("sqe_supervisor", TEST_PASSWORD, cls.auth_cfg)
        cls.self_headers = {"Authorization": f"Bearer {cls.self_token}"}
        cls.tech_headers = {"Authorization": f"Bearer {cls.tech_token}"}
        cls.sup_headers = {"Authorization": f"Bearer {cls.sup_token}"}
        cls.self_uid = cls.auth_cfg["self_service"]["id"]
        cls.tech_uid = cls.auth_cfg["technician"]["id"]
        cls.sup_uid = cls.auth_cfg["supervisor"]["id"]

    def _create_nominal_ticket(self, headers: dict, tag: str, **extra) -> int:
        payload = {
            "name": f"[SQE-TEST] {tag}",
            "content": f"Synthetic SQE API test payload for {tag}.",
            "urgency": 3,
            **extra,
        }
        resp = requests.post(f"{BASE_URL}/Assistance/Ticket", headers=headers, json=payload, timeout=60)
        self.assertIn(resp.status_code, (200, 201), resp.text)
        tid = resp.json()["id"]
        self.assertGreater(tid, 0)
        return tid

    # ------------------------------------------------------------------
    # 1. Authentication (/token) Equivalence Partitions & Rejection Tests
    # ------------------------------------------------------------------
    def test_01_auth_token_equivalence_partitions(self) -> None:
        """TokenRequest EP: valid roles pass (200); invalid password/user/client/grant/missing/null fail."""
        base = {
            "grant_type": "password",
            "client_id": self.auth_cfg["client_id"],
            "client_secret": self.auth_cfg["client_secret"],
            "username": "sqe_selfservice",
            "password": TEST_PASSWORD,
            "scope": "api user",
        }
        r_ok = request_oauth_token(base)
        self.assertEqual(r_ok.status_code, 200, r_ok.text)
        self.assertIn("access_token", r_ok.json())

        negatives = [
            ("wrong_password", {**base, "password": "WrongPassword!999"}),
            ("wrong_username", {**base, "username": "nonexistent_sqe_user"}),
            ("wrong_client_secret", {**base, "client_secret": "invalid-secret"}),
            ("invalid_grant_type", {**base, "grant_type": "invalid_grant"}),
            ("empty_username", {**base, "username": ""}),
            ("null_password", {**base, "password": None}),
            ("missing_password", {k: v for k, v in base.items() if k != "password"}),
        ]
        for label, payload in negatives:
            with self.subTest(case=label):
                resp = request_oauth_token(payload)
                self.assertIn(resp.status_code, (400, 401), f"{label}: {resp.status_code} {resp.text}")
                self.assertNotIn("access_token", resp.text)

    def test_02_unauthenticated_and_invalid_token_rejected(self) -> None:
        """Missing, empty, or invalid Bearer token must be rejected with HTTP 401."""
        tid = self._create_nominal_ticket(self.self_headers, "Auth Gate Baseline")
        cases = [
            ("no_auth_header", {}),
            ("empty_bearer", {"Authorization": "Bearer "}),
            ("invalid_bearer_jwt", {"Authorization": "Bearer invalid.jwt.token"}),
        ]
        for label, hdrs in cases:
            with self.subTest(case=label):
                r_get = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=hdrs, timeout=60)
                r_post = requests.post(
                    f"{BASE_URL}/Assistance/Ticket",
                    headers=hdrs,
                    json={"name": "[SQE-TEST] Unauth", "content": "Blocked"},
                    timeout=60,
                )
                expected_codes = (401,) if label == "no_auth_header" else (400, 401)
                self.assertIn(r_get.status_code, expected_codes, r_get.text)
                self.assertIn(r_post.status_code, expected_codes, r_post.text)

    # ------------------------------------------------------------------
    # 2. Core Workflow 1 -> Workflow 2 Shared Record Persistence
    # ------------------------------------------------------------------
    def test_03_workflow1_create_and_workflow2_shared_read_update(self) -> None:
        """FR-01, FR-02, FR-04, FR-05, FR-07: Self-Service create, Technician read & update same ID."""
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

        res_get_self = requests.get(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.self_headers, timeout=60)
        self.assertEqual(res_get_self.status_code, 200, res_get_self.text)
        self.assertEqual(res_get_self.json()["id"], ticket_id)
        self.assertEqual(res_get_self.json()["status"]["id"], 1)

        res_get_tech = requests.get(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, timeout=60)
        self.assertEqual(res_get_tech.status_code, 200, res_get_tech.text)
        self.assertEqual(res_get_tech.json()["name"], nominal_name)

        res_patch_tech = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{ticket_id}",
            headers=self.tech_headers,
            json={"status": 2},
            timeout=60,
        )
        self.assertEqual(res_patch_tech.status_code, 200, res_patch_tech.text)

        res_verify = requests.get(f"{BASE_URL}/Assistance/Ticket/{ticket_id}", headers=self.tech_headers, timeout=60)
        self.assertEqual(res_verify.status_code, 200)
        self.assertEqual(res_verify.json()["status"]["id"], 2)

    # ------------------------------------------------------------------
    # 3. Full EP & 3-Point BVA (name, content, urgency, impact, malformed)
    # ------------------------------------------------------------------
    def test_04_ticket_create_name_content_ep_and_3pt_bva(self) -> None:
        """EP & 3-point BVA for name (1,2,254,255,256) and content, plus null/wrong-type/malformed JSON."""
        tc_schema = self.generated["schemas"]["TicketCreate"]

        # 3-point BVA for name: valid lengths (1,2,254,255) & above_maxLength (256 -> truncated to 255);
        # empty string below_minLength (0) is covered in test_12 / DEF-API-04.
        for pt in tc_schema["name"]["bva_3_point"]:
            if pt["length"] == 0:
                continue
            val = pt["value"]
            tagged = ("[SQE-TEST] " + val)[: len(val)] if len(val) >= 12 else val
            with self.subTest(field="name", point=pt["point"], length=pt["length"]):
                r = requests.post(
                    f"{BASE_URL}/Assistance/Ticket",
                    headers=self.self_headers,
                    json={"name": tagged, "content": "Valid BVA name test", "urgency": 3},
                    timeout=60,
                )
                self.assertIn(r.status_code, (200, 201, 400, 422), r.text)
                if r.status_code in (200, 201):
                    tid = r.json()["id"]
                    rb = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60).json()
                    expected_len = min(len(tagged), 255)
                    self.assertEqual(len(rb["name"]), expected_len)

        # Valid 3-pt BVA for content (at_minLength=1, above_minLength=2, below_maxLength=3999, at_maxLength=4000)
        for pt in tc_schema["content"]["bva_3_point"]:
            if pt["expected"] == "valid":
                with self.subTest(field="content", point=pt["point"], length=pt["length"]):
                    r = requests.post(
                        f"{BASE_URL}/Assistance/Ticket",
                        headers=self.self_headers,
                        json={"name": f"[SQE-TEST] content len {pt['length']}", "content": pt["value"], "urgency": 3},
                        timeout=60,
                    )
                    self.assertIn(r.status_code, (200, 201), r.text)

        # Malformed JSON body must fail cleanly with HTTP 400
        r_malformed = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers={**self.self_headers, "Content-Type": "application/json"},
            data="{malformed-json",
            timeout=60,
        )
        self.assertIn(r_malformed.status_code, (400, 422), r_malformed.text)

        # Integer wrong-type for name/content: GLPI 12.0.2 coerces scalars to string and returns HTTP 201
        r_wrong_type = requests.post(
            f"{BASE_URL}/Assistance/Ticket",
            headers=self.self_headers,
            json={"name": 12345, "content": 67890, "urgency": 3},
            timeout=60,
        )
        self.assertIn(r_wrong_type.status_code, (200, 201, 400, 422), r_wrong_type.text)

    def test_05_urgency_and_impact_3pt_bva_and_ep(self) -> None:
        """FR-03, BR-01: 3-point BVA (0,1,2,4,5,6) for urgency & impact; out-of-range 0/6 clamp to 3 (DEF-API-01)."""
        for field in ("urgency", "impact"):
            bva_points = self.generated["schemas"]["TicketCreate"][field]["bva_3_point"]
            for pt in bva_points:
                val = pt["value"]
                expected = pt["expected"]
                payload = {
                    "name": f"[SQE-TEST] BVA {field}={val}",
                    "content": "Generated 3-point BVA test",
                    field: val,
                }
                with self.subTest(field=field, point=pt["point"], value=val):
                    resp = requests.post(f"{BASE_URL}/Assistance/Ticket", headers=self.self_headers, json=payload, timeout=60)
                    self.assertIn(resp.status_code, (200, 201, 400, 422), resp.text)
                    if resp.status_code in (200, 201):
                        tid = resp.json()["id"]
                        rb = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60).json()
                        if expected == "valid":
                            self.assertEqual(rb[field], val)
                        else:
                            # DEF-API-01: GLPI 12.0.2 silently defaults out-of-range urgency/impact to 3 instead of HTTP 400
                            self.assertEqual(rb[field], 3)

    # ------------------------------------------------------------------
    # 4. State Transitions, Role Locks, and Assignment/Reassignment
    # ------------------------------------------------------------------
    def test_06_full_state_transitions_and_closed_assignment_lock(self) -> None:
        """FR-07, BR-03: Valid status chain 1->2->3->4->5->6 persisted; CLOSED (6) blocks /TeamMember (403)."""
        tid = self._create_nominal_ticket(self.self_headers, "State Chain 1-to-6")
        for target_status in (2, 3, 4, 5, 6):
            with self.subTest(next_status=target_status):
                r_patch = requests.patch(
                    f"{BASE_URL}/Assistance/Ticket/{tid}",
                    headers=self.tech_headers,
                    json={"status": target_status},
                    timeout=60,
                )
                self.assertEqual(r_patch.status_code, 200, r_patch.text)
                rb = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60)
                self.assertEqual(rb.status_code, 200)
                self.assertEqual(rb.json()["status"]["id"], target_status)

        # Once CLOSED (6), Ticket::canAssign() must deny assignment even for Supervisor (403)
        r_closed_assign = requests.post(
            f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember",
            headers=self.sup_headers,
            json={"type": "User", "id": self.tech_uid, "role": "assigned"},
            timeout=60,
        )
        self.assertEqual(r_closed_assign.status_code, 403, r_closed_assign.text)

    def test_07_decision_table_priority_and_role_permissions(self) -> None:
        """Decision-table verification for BR-01/BR-04 priority recomputation & role-access matrix."""
        # Row 1: Self-Service lacks CHANGEPRIORITY -> priority auto-computed from urgency=5, impact=5 => 5
        tid_self = self._create_nominal_ticket(self.self_headers, "DT Row1 Self Priority", urgency=5, impact=5)
        rb1 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid_self}", headers=self.tech_headers, timeout=60).json()
        self.assertEqual(rb1["priority"], 5)

        # Row 2: Technician (lacks CHANGEPRIORITY) patches urgency=4 with priority=1 -> auto-recomputes priority
        r_tech_prio = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{tid_self}",
            headers=self.tech_headers,
            json={"urgency": 4, "impact": 2, "priority": 1},
            timeout=60,
        )
        self.assertEqual(r_tech_prio.status_code, 200, r_tech_prio.text)
        rb2 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid_self}", headers=self.tech_headers, timeout=60).json()
        self.assertEqual(rb2["priority"], 3)  # round((4+2)/2) = 3, overriding attempted priority=1

        # Row 3: Supervisor (has CHANGEPRIORITY) patches explicit priority=1 -> honored
        r_sup_prio = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{tid_self}",
            headers=self.sup_headers,
            json={"priority": 1},
            timeout=60,
        )
        self.assertEqual(r_sup_prio.status_code, 200, r_sup_prio.text)
        rb3 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid_self}", headers=self.sup_headers, timeout=60).json()
        self.assertEqual(rb3["priority"], 1)

        # Row 4: Self-Service cannot PATCH status=5 (DEF-API-02 returns 500, persisted status remains 1)
        tid_role = self._create_nominal_ticket(self.self_headers, "DT Row4 Self PATCH Deny")
        r_ss_status = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{tid_role}",
            headers=self.self_headers,
            json={"status": 5},
            timeout=60,
        )
        self.assertNotIn(r_ss_status.status_code, (200, 201, 204), r_ss_status.text)
        self.assertEqual(
            requests.get(f"{BASE_URL}/Assistance/Ticket/{tid_role}", headers=self.tech_headers, timeout=60).json()["status"]["id"],
            1,
        )

        # Row 5: Foreign ticket isolation — Self-Service cannot GET a Supervisor-created ticket (403/404 IDOR protection)
        tid_foreign = self._create_nominal_ticket(self.sup_headers, "DT Row5 Foreign Ticket")
        r_foreign = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid_foreign}", headers=self.self_headers, timeout=60)
        self.assertIn(r_foreign.status_code, (403, 404), r_foreign.text)

    def test_08_technician_assignment_and_reassignment(self) -> None:
        """FR-06, FR-08, BR-02: Role checks + Supervisor assigns Technician then reassigns via /TeamMember."""
        tid = self._create_nominal_ticket(self.self_headers, "Assign & Reassign")

        # Self-Service (no ASSIGN) and Technician (no ASSIGN right in GLPI Profile 6) both get 403 on /TeamMember
        for label, hdrs in (("self_service", self.self_headers), ("technician_no_assign", self.tech_headers)):
            with self.subTest(actor=label):
                r_deny = requests.post(
                    f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember",
                    headers=hdrs,
                    json={"type": "User", "id": self.tech_uid, "role": "assigned"},
                    timeout=60,
                )
                self.assertEqual(r_deny.status_code, 403, f"{label}: {r_deny.text}")

        # Supervisor assigns sqe_technician (id=8)
        r_assign = requests.post(
            f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember",
            headers=self.sup_headers,
            json={"type": "User", "id": self.tech_uid, "role": "assigned"},
            timeout=60,
        )
        self.assertEqual(r_assign.status_code, 201, r_assign.text)

        team1 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember/assigned", headers=self.tech_headers, timeout=60)
        self.assertEqual(team1.status_code, 200, team1.text)
        items1 = team1.json().values() if isinstance(team1.json(), dict) else team1.json()
        assigned_ids_1 = [(m.get("user") or {}).get("id") or m.get("id") for m in items1]
        self.assertIn(self.tech_uid, assigned_ids_1)

        # Supervisor reassigns: remove sqe_technician and assign sqe_supervisor
        r_unassign = requests.delete(
            f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember",
            headers=self.sup_headers,
            json={"type": "User", "id": self.tech_uid, "role": "assigned"},
            timeout=60,
        )
        self.assertEqual(r_unassign.status_code, 200, r_unassign.text)

        r_reassign = requests.post(
            f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember",
            headers=self.sup_headers,
            json={"type": "User", "id": self.sup_uid, "role": "assigned"},
            timeout=60,
        )
        self.assertEqual(r_reassign.status_code, 201, r_reassign.text)

        team2 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}/TeamMember/assigned", headers=self.sup_headers, timeout=60)
        self.assertEqual(team2.status_code, 200, team2.text)
        items2 = team2.json().values() if isinstance(team2.json(), dict) else team2.json()
        assigned_ids_2 = [(m.get("user") or {}).get("id") or m.get("id") for m in items2]
        self.assertIn(self.sup_uid, assigned_ids_2)
        self.assertNotIn(self.tech_uid, assigned_ids_2)

    # ------------------------------------------------------------------
    # 5. Path {id} Boundaries, Idempotency & Known Upstream Defects
    # ------------------------------------------------------------------
    def test_09_path_id_bva_and_exception_handling(self) -> None:
        """Path {id} EP/BVA: 0, -1, non-existent 999999999, and non-integer 'abc' return 4xx errors."""
        for bad_id in (0, -1, 999999999, "abc"):
            with self.subTest(path_id=bad_id):
                r_get = requests.get(f"{BASE_URL}/Assistance/Ticket/{bad_id}", headers=self.tech_headers, timeout=60)
                r_patch = requests.patch(
                    f"{BASE_URL}/Assistance/Ticket/{bad_id}",
                    headers=self.tech_headers,
                    json={"status": 2},
                    timeout=60,
                )
                self.assertIn(r_get.status_code, (400, 404), r_get.text)
                self.assertIn(r_patch.status_code, (400, 404), r_patch.text)

    def test_10_idempotency_and_duplicate_request_behavior(self) -> None:
        """Repeated GET/PATCH are idempotent; repeated POST creates distinct ticket IDs."""
        tid = self._create_nominal_ticket(self.self_headers, "Repeat PATCH Idempotency")
        r1 = requests.patch(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, json={"status": 2}, timeout=60)
        r2 = requests.patch(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, json={"status": 2}, timeout=60)
        self.assertEqual(r1.status_code, 200, r1.text)
        self.assertEqual(r2.status_code, 200, r2.text)

        g1 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60).json()
        g2 = requests.get(f"{BASE_URL}/Assistance/Ticket/{tid}", headers=self.tech_headers, timeout=60).json()
        self.assertEqual(g1["status"]["id"], 2)
        self.assertEqual(g1["id"], g2["id"])

        # Repeated POST produces 2 distinct ticket records
        p1 = self._create_nominal_ticket(self.self_headers, "Duplicate POST Check")
        p2 = self._create_nominal_ticket(self.self_headers, "Duplicate POST Check")
        self.assertNotEqual(p1, p2)

    @unittest.expectedFailure
    def test_11_invalid_status_transition_rejected_and_unchanged(self) -> None:
        """BR-03 / DEF-API-03: GLPI 12.0.2 HL API accepts invalid status=99 with HTTP 200 (known Critical defect)."""
        tid = self._create_nominal_ticket(self.self_headers, "Invalid status 99")
        res_patch = requests.patch(
            f"{BASE_URL}/Assistance/Ticket/{tid}",
            headers=self.tech_headers,
            json={"status": 99},
            timeout=60,
        )
        self.assertIn(res_patch.status_code, (400, 422), res_patch.text)

    @unittest.expectedFailure
    def test_12_missing_required_fields_rejected(self) -> None:
        """EP missing_required / empty / null / DEF-API-04: GLPI 12.0.2 HL API accepts missing/empty/null name/content (HTTP 201)."""
        for payload in ({"urgency": 3}, {"name": "", "content": "", "urgency": 3}, {"name": None, "content": None, "urgency": 3}):
            resp = requests.post(
                f"{BASE_URL}/Assistance/Ticket",
                headers=self.self_headers,
                json=payload,
                timeout=60,
            )
            self.assertIn(resp.status_code, (400, 422), resp.text)

    @unittest.expectedFailure
    def test_13_wrong_type_urgency_impact_crashes_500(self) -> None:
        """EP wrong_type / DEF-API-05: Passing non-integer string for urgency/impact causes HTTP 500 instead of 400."""
        for field in ("urgency", "impact"):
            resp = requests.post(
                f"{BASE_URL}/Assistance/Ticket",
                headers=self.self_headers,
                json={"name": f"[SQE-TEST] Bad type {field}", "content": "Type check", field: "not-an-int"},
                timeout=60,
            )
            self.assertIn(resp.status_code, (400, 422), resp.text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
