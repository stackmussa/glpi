#!/usr/bin/env python3
"""Run the four k6 workloads (1 VU x2, 5 VUs x2, 60 s each) from the same starting data.

Before every run: reset the synthetic tickets, reseed, and fetch a fresh token.
Usage (from the repository root, stack running):  python3 performance/k6/run_perf.py
"""
from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import subprocess

import requests

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "tests" / "team" / "results" / "perf"
DOCKER = shutil.which("docker") or "docker"
API = os.environ.get("GLPI_API_BASE_URL", "http://127.0.0.1:8080/api.php/v2.1")
PASSWORD = os.environ.get("SQE_TEST_USER_PASSWORD", "SqeTest!2026")


def php(script: str) -> str:
    return subprocess.run([DOCKER, "exec", "glpi-sqe-app", "php", script], check=True, capture_output=True, text=True).stdout


def token() -> str:
    auth = json.loads((ROOT / "tests" / "team" / ".auth" / "oauth.local.json").read_text(encoding="utf-8"))
    resp = requests.post(
        f"{API}/token",
        json={"grant_type": "password", "client_id": auth["client_id"], "client_secret": auth["client_secret"],
              "username": "sqe_selfservice", "password": PASSWORD, "scope": "api user"},
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for vus in (1, 5):
        for run in (1, 2):
            name = f"k6-{vus}vu-run{run}"
            php("scripts/team/reset/reset_sqe.php")
            php("scripts/team/seed/seed_sqe.php")
            # The token goes through the environment so it never appears in a command line or log.
            env = dict(os.environ, GLPI_ACCESS_TOKEN=token())
            user = ["--user", f"{os.getuid()}:{os.getgid()}"] if hasattr(os, "getuid") else []
            proc = subprocess.run(
                [DOCKER, "run", "--rm", *user, "--network", "glpi_sqe_net",
                 "-e", "GLPI_ACCESS_TOKEN", "-e", f"VUS={vus}", "-e", "DURATION=60s",
                 "-e", "GLPI_API_BASE_URL=http://glpi-sqe-app/api.php/v2.1",
                 "-v", f"{ROOT / 'performance' / 'k6'}:/scripts:ro", "-v", f"{OUT}:/out",
                 "grafana/k6:0.54.0", "run", "--summary-export", f"/out/{name}.json", "/scripts/ticket_create_load.js"],
                env=env, capture_output=True, text=True,
            )
            (OUT / f"{name}.txt").write_text(proc.stdout + proc.stderr, encoding="utf-8")
            m = json.loads((OUT / f"{name}.json").read_text(encoding="utf-8"))["metrics"]
            print(f"{name}: requests={m['http_reqs']['count']} rps={m['http_reqs']['rate']:.3f} "
                  f"p95={m['http_req_duration']['p(95)']:.1f}ms failed={m['http_req_failed']['value'] * 100:.2f}% "
                  f"checks_failed={m['checks']['fails']} k6_exit={proc.returncode}", flush=True)


if __name__ == "__main__":
    main()
