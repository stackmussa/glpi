<?php

declare(strict_types=1);

/**
 * Safe synthetic-data reset for GLPI SQE (`glpi_sqe` only).
 * Deletes only tickets prefixed with [SQE-SEED] or [SQE-TEST] and their linked rows.
 */

$root = dirname(__DIR__, 3);
require_once $root . '/vendor/autoload.php';

use Glpi\Kernel\Kernel;

$kernel = new Kernel('production', false);
$kernel->boot();

global $DB;
if (!$DB || !$DB->connected) {
    fwrite(STDERR, "ERROR: Database connection unavailable.\n");
    exit(1);
}

$dbName = $DB->dbdefault ?? '';
if ($dbName !== 'glpi_sqe') {
    fwrite(STDERR, "SAFETY ABORT: Refusing reset on non-SQE database '{$dbName}'.\n");
    exit(2);
}

$res = $DB->request([
    'SELECT' => ['id'],
    'FROM'   => 'glpi_tickets',
    'WHERE'  => [
        'OR' => [
            ['name' => ['LIKE', '[SQE-SEED]%']],
            ['name' => ['LIKE', '[SQE-TEST]%']],
        ],
    ],
]);

$deletedCount = 0;
foreach ($res as $row) {
    $tid = (int) $row['id'];
    $DB->delete('glpi_tickets_users', ['tickets_id' => $tid]);
    $DB->delete('glpi_groups_tickets', ['tickets_id' => $tid]);
    $DB->delete('glpi_itilfollowups', ['itemtype' => 'Ticket', 'items_id' => $tid]);
    $DB->delete('glpi_tickettasks', ['tickets_id' => $tid]);
    $DB->delete('glpi_logs', ['itemtype' => 'Ticket', 'items_id' => $tid]);
    $DB->delete('glpi_tickets', ['id' => $tid]);
    $deletedCount++;
}

echo json_encode([
    'status'          => 'reset_complete',
    'database'        => $dbName,
    'deleted_tickets' => $deletedCount,
], JSON_PRETTY_PRINT) . PHP_EOL;
