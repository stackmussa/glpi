#!/usr/bin/env python3
"""
Applies screenshot_notepad.png cleanly at the top (0px overlap) of raw browser and Playwright captures
into docs/sqe/evidence/screenshots/.
"""
from __future__ import annotations

from pathlib import Path
from evidence_capture_lib import prepend_notepad_banner

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW_PW = REPO_ROOT / "tests" / "team" / "results" / "raw_pw"
RAW_BR = REPO_ROOT / "tests" / "team" / "results" / "raw_browser"
SS_DIR = REPO_ROOT / "docs" / "sqe" / "evidence" / "screenshots"

BROWSER_MAP = {
    "TC-SEC-001_01_zap-summary.png": SS_DIR / "security" / "TC-SEC-001" / "TC-SEC-001_01_zap-summary.png",
    "TC-SEC-001_02_zap-high-medium-alerts.png": SS_DIR / "security" / "TC-SEC-001" / "TC-SEC-001_02_zap-high-medium-alerts.png",
    "TC-A11Y-001_01_lighthouse-wf1.png": SS_DIR / "accessibility" / "TC-A11Y-001" / "TC-A11Y-001_01_lighthouse-wf1.png",
    "TC-A11Y-002_01_lighthouse-wf2.png": SS_DIR / "accessibility" / "TC-A11Y-002" / "TC-A11Y-002_01_lighthouse-wf2.png",
    "TC-A11Y-003_01_team-before-lh72.png": SS_DIR / "accessibility" / "TC-A11Y-003" / "TC-A11Y-003_01_team-before-lh72.png",
    "TC-A11Y-003_02_team-after-lh100.png": SS_DIR / "accessibility" / "TC-A11Y-003" / "TC-A11Y-003_02_team-after-lh100.png",
    "TC-A11Y-003_03_team-form-before.png": SS_DIR / "accessibility" / "TC-A11Y-003" / "TC-A11Y-003_03_team-form-before.png",
    "TC-A11Y-003_04_team-form-after.png": SS_DIR / "accessibility" / "TC-A11Y-003" / "TC-A11Y-003_04_team-form-after.png",
}


def main() -> None:
    count = 0
    for src_name, dst in BROWSER_MAP.items():
        src = RAW_BR / src_name
        if src.exists():
            dims = prepend_notepad_banner(src, dst)
            print(f"BROWSER -> {dst.relative_to(REPO_ROOT)} ({dims[0]}x{dims[1]})")
            count += 1
    if RAW_PW.exists():
        for raw_png in sorted(RAW_PW.rglob("*.png")):
            rel = raw_png.relative_to(RAW_PW)
            dst = SS_DIR / "playwright" / rel
            dims = prepend_notepad_banner(raw_png, dst)
            print(f"PLAYWRIGHT -> {dst.relative_to(REPO_ROOT)} ({dims[0]}x{dims[1]})")
            count += 1
    print("Total composed:", count)


if __name__ == "__main__":
    main()
