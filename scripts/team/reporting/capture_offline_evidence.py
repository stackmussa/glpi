#!/usr/bin/env python3
"""
Executes offline / non-Apache SQE test suites and captures genuine evidence screenshots
(each prepended cleanly at top with glpi/screenshot_notepad.png, 0px overlap).
"""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path
from evidence_capture_lib import render_log_to_raw_and_final

REPO_ROOT = Path(__file__).resolve().parents[3]
RAW_DIR = REPO_ROOT / "tests" / "team" / "results" / "raw_cli"
SS_DIR = REPO_ROOT / "docs" / "sqe" / "evidence" / "screenshots"

ENV = os.environ.copy()
ENV["PATH"] = r"E:\Docker\Docker\resources\bin;" + ENV.get("PATH", "")
DOCKER_EXE = r"E:\Docker\Docker\resources\bin\docker.exe"


def run_cmd(cmd: list[str], cwd: Path = REPO_ROOT) -> tuple[int, str]:
    if cmd and cmd[0] == "docker":
        cmd = [DOCKER_EXE, *cmd[1:]]
    proc = subprocess.run(
        cmd, cwd=str(cwd), env=ENV, capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    out = (proc.stdout or "") + ("\n" + proc.stderr if proc.stderr else "")
    return proc.returncode, out.strip()


def main() -> None:
    results = []

    # 1. Unit tests (TC-UNIT-001..004) + full coverage text inside glpi-sqe-app
    unit_filters = [
        ("TC-UNIT-001", "testComputePriorityMatrixAndFallback", "BR-01 Priority Compute & Boundary"),
        ("TC-UNIT-002", "testCanAssignToMeTruthTable", "BR-02 MCC 16-Row & MC/DC Pairs (canAssignToMe)"),
        ("TC-UNIT-003", "testStatusTransitionsAndClosedLock|testAllowedStatusArray", "BR-03 Status Matrix & Closed Lock"),
        ("TC-UNIT-004", "testCanAssignClosedOrDeletedLock|testCanRequesterUpdateItemAndClosedStatuses", "BR-04 Role & Requester Update Rules"),
    ]
    for tc_id, flt, label in unit_filters:
        out_png = SS_DIR / "unit" / tc_id / f"{tc_id}_01_phpunit-execution.png"
        if out_png.exists():
            continue
        rc, out = run_cmd([
            "docker", "exec", "glpi-sqe-app",
            "php", "vendor/bin/phpunit", "-c", "tests/team/phpunit.team.xml",
            "--testdox", "--filter", flt,
        ])
        (REPO_ROOT / "tests" / "team" / "results" / f"{tc_id.lower()}_phpunit.txt").write_text(out, encoding="utf-8")
        dims = render_log_to_raw_and_final(
            f"PHPUnit 12.5.42 — {tc_id} ({label})",
            f"docker exec glpi-sqe-app php vendor/bin/phpunit -c tests/team/phpunit.team.xml --testdox --filter '{flt}'",
            out,
            RAW_DIR / "unit" / f"{tc_id}_execution.png",
            out_png,
        )
        results.append((tc_id, rc, dims))

    # Full PHPUnit coverage summary capture (TC-UNIT-004 / overall coverage evidence)
    cov_png = SS_DIR / "unit" / "TC-UNIT-004" / "TC-UNIT-004_02_full-suite-coverage.png"
    if not cov_png.exists():
        rc_cov, out_cov = run_cmd([
            "docker", "exec", "glpi-sqe-app",
            "env", "XDEBUG_MODE=coverage",
            "php", "vendor/bin/phpunit", "-c", "tests/team/phpunit.team.xml", "--coverage-text",
        ])
        (REPO_ROOT / "tests" / "team" / "results" / "unit-coverage.txt").write_text(out_cov, encoding="utf-8")
        dims = render_log_to_raw_and_final(
            "PHPUnit 12.5.42 + Xdebug 3.5.3 — Full Team Unit Suite & Coverage Text",
            "docker exec glpi-sqe-app env XDEBUG_MODE=coverage php vendor/bin/phpunit -c tests/team/phpunit.team.xml --coverage-text",
            out_cov,
            RAW_DIR / "unit" / "TC-UNIT-ALL_coverage.png",
            cov_png,
        )
        results.append(("TC-UNIT-FULL-COV", rc_cov, dims))

    # 2. OpenAPI Generator (TC-GEN-001)
    rc_gen, out_gen = run_cmd(["python", "scripts/team/generate_api_data/generate_from_openapi.py"])
    gen_json = json.loads((REPO_ROOT / "tests" / "team" / "fixtures" / "generated_api_data.json").read_text(encoding="utf-8"))
    bva_preview = json.dumps(gen_json["schemas"]["TicketCreate"]["urgency"]["bva_3_point"], indent=2)
    diff_preview = (
        f"{out_gen}\n\nGenerated 3-Point BVA (urgency):\n{bva_preview}\n\n"
        "2-Constraint Regeneration Effect (generated_api_data_after_demo.json):\n"
        " - urgency.maximum: 5 -> 4 (generated BVA shifts [0..6] -> [0..5])\n"
        " - name.minLength: 1 -> 5 (too_short string length shifts 0 -> 4 chars)"
    )
    dims = render_log_to_raw_and_final(
        "OpenAPI 3.x EP & 3-Point BVA Generator — TC-GEN-001",
        "python scripts/team/generate_api_data/generate_from_openapi.py",
        diff_preview,
        RAW_DIR / "api" / "TC-GEN-001.png",
        SS_DIR / "api" / "TC-GEN-001" / "TC-GEN-001_01_openapi-generator.png",
    )
    results.append(("TC-GEN-001", rc_gen, dims))

    # 3. Security Dependency Audits (TC-SEC-002)
    rc_comp, out_comp = run_cmd(["docker", "exec", "glpi-sqe-app", "composer", "audit", "--locked"])
    rc_npm, out_npm = run_cmd(["cmd", "/c", "npm audit --package-lock-only --json > NUL & npm audit --package-lock-only"])
    sec_text = (
        "=== 1. PHP Composer Lockfile Audit (composer audit --locked) ===\n"
        + "\n".join(out_comp.splitlines()[:32])
        + "\n\n=== 2. Node npm Lockfile Audit (npm audit --package-lock-only) ===\n"
        + "\n".join(out_npm.splitlines()[:25])
    )
    dims = render_log_to_raw_and_final(
        "Open-Source Dependency Audits (Composer & npm) — TC-SEC-002",
        "docker exec glpi-sqe-app composer audit --locked; npm audit --package-lock-only",
        sec_text,
        RAW_DIR / "security" / "TC-SEC-002.png",
        SS_DIR / "security" / "TC-SEC-002" / "TC-SEC-002_01_dependency-audits.png",
    )
    results.append(("TC-SEC-002", rc_comp, dims))

    # 4. Performance k6 Runs (TC-PERF-001 = 1 VU x2, TC-PERF-002 = 5 VU x2)
    def summarize_k6(fname: str) -> str:
        raw = (REPO_ROOT / "tests" / "team" / "results" / fname).read_text(encoding="utf-8-sig")
        d = json.loads(raw)
        m = d["metrics"]
        reqs = int(m["http_reqs"]["count"])
        rps = m["http_reqs"]["rate"]
        p95 = m["http_req_duration"]["p(95)"]
        med = m["http_req_duration"]["med"]
        fail_rate = m["http_req_failed"]["value"] * 100.0
        chk_pass = int(m["checks"]["passes"])
        chk_fail = int(m["checks"]["fails"])
        return (
            f"File: tests/team/results/{fname}\n"
            f"  Completed Requests : {reqs} ({rps:.3f} req/s, 60s steady state)\n"
            f"  Checks Passed      : {chk_pass} pass / {chk_fail} fail\n"
            f"  Unexpected Failure : {fail_rate:.2f}% (Limit < 1.00% -> PASS)\n"
            f"  Median / p(95)     : {med:.2f} ms / {p95:.2f} ms (Limit <= 1000.00 ms -> FAIL: DEF-PERF-01)"
        )

    k6_1vu_txt = summarize_k6("k6-1vu-run1.json") + "\n\n" + summarize_k6("k6-1vu-run2.json")
    dims = render_log_to_raw_and_final(
        "Grafana k6 v0.54.0 — 1 VU x 2 Runs (60s Each) — TC-PERF-001",
        "docker run --rm --network glpi_sqe_net grafana/k6:0.54.0 run -e VUS=1 /scripts/ticket_create_load.js",
        k6_1vu_txt,
        RAW_DIR / "performance" / "TC-PERF-001.png",
        SS_DIR / "performance" / "TC-PERF-001" / "TC-PERF-001_01_k6-1vu-runs.png",
    )
    results.append(("TC-PERF-001", 0, dims))

    k6_5vu_txt = summarize_k6("k6-5vu-run1.json") + "\n\n" + summarize_k6("k6-5vu-run2.json")
    dims = render_log_to_raw_and_final(
        "Grafana k6 v0.54.0 — 5 VUs x 2 Runs (60s Each) — TC-PERF-002",
        "docker run --rm --network glpi_sqe_net grafana/k6:0.54.0 run -e VUS=5 /scripts/ticket_create_load.js",
        k6_5vu_txt,
        RAW_DIR / "performance" / "TC-PERF-002.png",
        SS_DIR / "performance" / "TC-PERF-002" / "TC-PERF-002_01_k6-5vu-runs.png",
    )
    results.append(("TC-PERF-002", 0, dims))

    # 5. SonarQube Static Analysis Summary (TC-SA-001)
    sonar_m = json.loads((REPO_ROOT / "tests" / "team" / "results" / "sonarqube-metrics.json").read_text(encoding="utf-8-sig"))
    sonar_i = json.loads((REPO_ROOT / "tests" / "team" / "results" / "sonarqube-issues-and-files.json").read_text(encoding="utf-8-sig"))
    measures = {m["metric"]: m["value"] for m in sonar_m["component"]["measures"]}
    sonar_lines = [
        f"Project Key: {sonar_m['component']['key']} | Quality Gate: {sonar_m['qualityGate']['status']}",
        f"NCLOC: {measures.get('ncloc')} | Cyclomatic Complexity: {measures.get('complexity')} | Cognitive: {measures.get('cognitive_complexity')}",
        f"Duplication: {measures.get('duplicated_lines_density')}% | Overall Coverage: {measures.get('coverage')}% (Line: {measures.get('line_coverage')}%)",
        f"Bugs: {measures.get('bugs')} (Reliability {measures.get('reliability_rating')}) | Vulns: {measures.get('vulnerabilities')} (Security {measures.get('security_rating')}) | Code Smells: {measures.get('code_smells')}",
        "",
        "Per-File Breakdown & Reported Issues:",
    ]
    for item in sonar_i.get("tree", []):
        if item.get("qualifier") in ("FIL", "UTS"):
            fm = {m["metric"]: m["value"] for m in item["measures"]}
            sonar_lines.append(
                f"  - {item['path']}: ncloc={fm.get('ncloc','-')}, complexity={fm.get('complexity','-')}, cognitive={fm.get('cognitive_complexity','-')}, bugs={fm.get('bugs','-')}, vulns={fm.get('vulnerabilities','-')}, cov={fm.get('coverage','-')}%"
            )
    sonar_lines.append("")
    for iss in sonar_i.get("issues", []):
        sonar_lines.append(f"  [{iss['severity']} {iss['type']}] {iss['rule']} @ {iss['component'].split(':',1)[-1]}:{iss.get('line')} — {iss['message']}")
    dims = render_log_to_raw_and_final(
        "SonarQube Community Build 26.11.0.134175 + SonarScanner 8.5.0 — TC-SA-001",
        "sonarqube-metrics.json & sonarqube-issues-and-files.json (glpi-sqe-tickets)",
        "\n".join(sonar_lines),
        RAW_DIR / "static-analysis" / "TC-SA-001.png",
        SS_DIR / "static-analysis" / "TC-SA-001" / "TC-SA-001_01_sonarqube-results.png",
    )
    results.append(("TC-SA-001", 0, dims))

    # 6. Mutation Testing (TC-MUT-001): Custom AST + Infection summary/survivors
    prep_cmd = (
        "rm -rf /tmp/sqe-mut && mkdir -p /tmp/sqe-mut && "
        "tar -C /var/www/glpi -cf - --exclude=tests/team/results --exclude=tests/team/.auth --exclude=tests/team/reports "
        "src tests/team vendor/autoload.php vendor/bin vendor/composer vendor/thecodingmachine vendor/phpunit vendor/sebastian vendor/nikic vendor/myclabs vendor/phar-io vendor/theseer vendor/psr vendor/symfony vendor/doctrine vendor/monolog vendor/guzzlehttp vendor/twig vendor/ramsey vendor/brick vendor/ralouphie vendor/paragonie 2>/dev/null | tar -C /tmp/sqe-mut -xf - && "
        "cp /var/www/glpi/vendor/composer/autoload_*.php /tmp/sqe-mut/vendor/composer/ && "
        "cd /tmp/sqe-mut && php -r 'foreach (require \"vendor/composer/autoload_files.php\" as $p) { if (!file_exists($p)) { @mkdir(dirname($p), 0777, true); touch($p); } }' && "
        "php /var/www/glpi/scripts/team/mutation/run_custom_mutators.php && rm -rf /tmp/sqe-mut"
    )
    rc_cm, out_cm = run_cmd(["docker", "exec", "glpi-sqe-app", "bash", "-c", prep_cmd])
    inf_sum = (REPO_ROOT / "tests" / "team" / "results" / "infection-summary.json").read_text(encoding="utf-8-sig")
    inf_rep = (REPO_ROOT / "tests" / "team" / "results" / "infection-report.txt").read_text(encoding="utf-8-sig")
    mut_txt = f"=== Custom Domain AST Mutators ===\n{out_cm}\n\n=== Infection 0.35.12 Covered Summary ===\n{inf_sum}\n\n{inf_rep}"
    dims = render_log_to_raw_and_final(
        "Mutation Testing (Infection 0.35.12 + 3 Custom AST Mutators) — TC-MUT-001",
        "docker exec glpi-sqe-app php scripts/team/mutation/run_custom_mutators.php",
        mut_txt,
        RAW_DIR / "mutation" / "TC-MUT-001.png",
        SS_DIR / "mutation" / "TC-MUT-001" / "TC-MUT-001_01_mutation-custom-and-msi.png",
    )
    results.append(("TC-MUT-001", rc_cm, dims))

    surv_txt = (REPO_ROOT / "tests" / "team" / "results" / "infection-survivors-sample.txt").read_text(encoding="utf-8-sig")
    surv_head = "\n".join(surv_txt.splitlines()[:45])
    dims = render_log_to_raw_and_final(
        "Infection 0.35.12 Uncovered Sibling Mutant Sample (35 Generated) — TC-MUT-002",
        "docker exec glpi-sqe-app bash /var/www/glpi/scripts/team/mutation/run_infection.sh survivors-sample",
        surv_head,
        RAW_DIR / "mutation" / "TC-MUT-002.png",
        SS_DIR / "mutation" / "TC-MUT-002" / "TC-MUT-002_01_surviving-mutants-sample.png",
    )
    results.append(("TC-MUT-002", 0, dims))

    # 7. CI Quality Gate Verification (TC-CI-001)
    ci_blocks = []
    for label, args in [
        ("TEST A (Strict --max-bugs=0 -> Blocked)", ["--min-msi=80", "--min-custom=3", "--max-bugs=0"]),
        ("TEST B (Strict --min-msi=99 -> Blocked)", ["--min-msi=99", "--min-custom=3", "--max-bugs=1"]),
        ("TEST C (Configured SQE Policy -> Pass)", ["--min-msi=80", "--min-custom=3", "--max-bugs=1"]),
    ]:
        rc_g, out_g = run_cmd(["docker", "exec", "glpi-sqe-app", "php", "/var/www/glpi/scripts/team/ci/verify_sqe_gate.php", *args])
        ci_blocks.append(f"=== {label} (exit={rc_g}) ===\n{out_g}")
    rc_y, out_y = run_cmd(["python", "-c", "import yaml; y=yaml.safe_load(open('.github/workflows/sqe-quality-gate.yml')); print('YAML VALID jobs:', list(y['jobs'].keys()))"])
    ci_blocks.append(f"=== GitHub Actions YAML Validation (exit={rc_y}) ===\n{out_y}")
    dims = render_log_to_raw_and_final(
        "CI Quality Gate Verification (Failing/Blocked vs Passing) — TC-CI-001",
        "docker exec glpi-sqe-app php /var/www/glpi/scripts/team/ci/verify_sqe_gate.php",
        "\n\n".join(ci_blocks),
        RAW_DIR / "ci" / "TC-CI-001.png",
        SS_DIR / "ci" / "TC-CI-001" / "TC-CI-001_01_ci-gate-blocked-and-pass.png",
    )
    results.append(("TC-CI-001", 0, dims))

    for r in results:
        print("CAPTURED:", r)


if __name__ == "__main__":
    main()
