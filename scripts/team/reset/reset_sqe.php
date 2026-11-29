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
