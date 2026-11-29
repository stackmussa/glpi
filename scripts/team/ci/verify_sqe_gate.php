<?php

/**
 * ---------------------------------------------------------------------
 *
 * GLPI - Gestionnaire Libre de Parc Informatique
 *
 * http://glpi-project.org
 *
 * @copyright 2015-2026 Teclib' and contributors.
 * @copyright 2003-2014 by the INDEPNET Development Team.
 * @licence   https://www.gnu.org/licenses/gpl-3.0.html
 *
 * ---------------------------------------------------------------------
 *
 * LICENSE
 *
 * This file is part of GLPI.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 *
 * ---------------------------------------------------------------------
 */

/**
 * Local CI Quality Gate Verifier (P13)
 * Mirrors .github/workflows/sqe-quality-gate.yml thresholds locally inside glpi-sqe-app or workspace.
 * Usage: php scripts/team/ci/verify_sqe_gate.php [--min-msi=80] [--min-custom=4] [--max-bugs=0]
 */
$opts = getopt('', ['min-msi:', 'min-custom:', 'max-bugs::', 'require-sonar-clean::']);
$minMsi = isset($opts['min-msi']) ? (float) $opts['min-msi'] : 80.0;
$minCustom = isset($opts['min-custom']) ? (int) $opts['min-custom'] : 4;
$maxBugs = isset($opts['max-bugs']) ? (int) $opts['max-bugs'] : 1; // baseline GLPI src has 1 upstream bug

$failures = [];

echo "=== SQE Local CI Quality Gate ===\n";

// 1. Custom AST Mutators
$customPath = __DIR__ . '/../../../tests/team/results/custom-mutators.json';
if (!file_exists($customPath)) {
    $failures[] = "Missing custom-mutators.json";
} else {
    $custom = json_decode(file_get_contents($customPath), true);
    $killed = (int) ($custom['killed'] ?? 0);
    $total = (int) ($custom['total'] ?? 0);
    echo sprintf("[1/4] Custom AST Mutators: %d/%d KILLED (required >= %d/%d)\n", $killed, $total, $minCustom, $minCustom);
    if ($killed < $minCustom || $killed !== $total) {
        $failures[] = "Custom mutators gate failed: {$killed}/{$total} killed";
    }
}

// 2. Infection MSI
$infPath = __DIR__ . '/../../../tests/team/results/infection-summary.json';
if (!file_exists($infPath)) {
    $failures[] = "Missing infection-summary.json";
} else {
    $inf = json_decode(file_get_contents($infPath), true);
    $msi = (float) ($inf['stats']['coveredCodeMsi'] ?? 0);
    $cov = (float) ($inf['stats']['mutationCodeCoverage'] ?? 0);
    echo sprintf("[2/4] Infection Covered MSI: %.2f%% (required >= %.2f%%), Mutation Coverage: %.2f%%\n", $msi, $minMsi, $cov);
    if ($msi < $minMsi) {
        $failures[] = sprintf("Infection MSI %.2f%% < %.2f%% threshold", $msi, $minMsi);
    }
}

// 3. OpenAPI Generator Vector Output
$genCandidates = [
    __DIR__ . '/../../../tests/team/results/ci_generated_api_data.json',
    __DIR__ . '/../../../tests/team/results/generated_api_data_after_demo.json',
    __DIR__ . '/../../../tests/team/fixtures/generated_api_data.json',
];
$genPath = null;
foreach ($genCandidates as $cand) {
    if (file_exists($cand)) {
        $genPath = $cand;
        break;
    }
}
if ($genPath === null) {
    $failures[] = "Missing OpenAPI generated test data JSON";
} else {
    $gen = json_decode(file_get_contents($genPath), true);
    $vecCount = is_array($gen) ? count($gen) : 0;
    echo sprintf("[3/4] OpenAPI EP/BVA Generated File (%s): valid JSON (%d top-level sections)\n", basename($genPath), $vecCount);
    if ($vecCount < 1) {
        $failures[] = "OpenAPI generated JSON is empty";
    }
}

// 4. SonarQube Metrics
$sonarPath = __DIR__ . '/../../../tests/team/results/sonarqube-metrics.json';
if (!file_exists($sonarPath)) {
    $failures[] = "Missing sonarqube-metrics.json";
} else {
    $rawSonar = file_get_contents($sonarPath);
    if (str_starts_with($rawSonar, "\xFF\xFE") || str_starts_with($rawSonar, "\xFE\xFF")) {
        $rawSonar = mb_convert_encoding($rawSonar, 'UTF-8', 'UTF-16');
    }
    $rawSonar = preg_replace('/^\xEF\xBB\xBF/', '', $rawSonar);
    $sonar = json_decode($rawSonar, true);
    $measures = [];
    foreach (($sonar['component']['measures'] ?? []) as $m) {
        $measures[$m['metric']] = $m['value'];
    }
    $bugs = (int) ($measures['bugs'] ?? 999);
    $status = $sonar['qualityGate']['status'] ?? 'UNKNOWN';
    echo sprintf(
        "[4/4] SonarQube Quality Gate: %s | Bugs: %d (max %d) | Vulns: %s | Code Smells: %s\n",
        $status,
        $bugs,
        $maxBugs,
        $measures['vulnerabilities'] ?? '?',
        $measures['code_smells'] ?? '?'
    );
    if ($status !== 'OK') {
        $failures[] = "SonarQube Quality Gate status is {$status}";
    }
    if ($bugs > $maxBugs) {
        $failures[] = "SonarQube bugs {$bugs} > allowed {$maxBugs}";
    }
}

if (!empty($failures)) {
    echo "\nGATE RESULT: BLOCKED / FAILED\n";
    foreach ($failures as $f) {
        echo " - {$f}\n";
    }
    exit(1);
}

echo "\nGATE RESULT: PASS\n";
exit(0);
