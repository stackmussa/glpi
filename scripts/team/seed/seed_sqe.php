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
 * Deterministic synthetic data seeder for GLPI SQE (`glpi_sqe` only).
 * Uses GLPI's own ORM classes (User, Profile_User, OAuthClient, Ticket).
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
    fwrite(STDERR, "SAFETY ABORT: Expected database 'glpi_sqe', got '{$dbName}'.\n");
    exit(2);
}

$testPassword = getenv('SQE_TEST_USER_PASSWORD') ?: 'SqeTest!2026';

function ensureUser(string $login, string $firstName, string $realName, int $profileId, string $password): int
{
    $user = new User();
    if ($user->getFromDBbyName($login)) {
        return (int) $user->getID();
    }

    $id = (int) $user->add([
        'name'          => $login,
        'firstname'     => $firstName,
        'realname'      => $realName,
        'password'      => $password,
        'password2'     => $password,
        'is_active'     => 1,
        'entities_id'   => 0,
        'profiles_id'   => $profileId,
        'authtype'      => Auth::DB_GLPI,
    ]);

    if ($id <= 0) {
        fwrite(STDERR, "ERROR: Failed to create synthetic user {$login}\n");
        exit(3);
    }

    $pu = new Profile_User();
    $existing = $pu->find(['users_id' => $id, 'profiles_id' => $profileId, 'entities_id' => 0]);
    if (empty($existing)) {
        $pu->add([
            'users_id'     => $id,
            'profiles_id'  => $profileId,
            'entities_id'  => 0,
            'is_recursive' => 1,
        ]);
    }

    return $id;
}

// Ensure GLPI HL API & legacy API are enabled for SQE automated API testing
Config::setConfigurationValues('core', [
    'enable_hlapi'                 => 1,
    'enable_api'                   => 1,
    'enable_api_login_credentials' => 1,
]);

// 1 = Self-Service, 6 = Technician (no ASSIGN right), 7 = Supervisor (ASSIGN, STEAL, CHANGEPRIORITY)
$selfServiceId = ensureUser('sqe_selfservice', 'SQE', 'SelfService', 1, $testPassword);
$technicianId  = ensureUser('sqe_technician', 'SQE', 'Technician', 6, $testPassword);
$supervisorId  = ensureUser('sqe_supervisor', 'SQE', 'Supervisor', 7, $testPassword);

// Ensure synthetic OAuth2 client for HL REST API (/api.php/v2.1/token)
$oauthClient = new OAuthClient();
$clients = $oauthClient->find(['name' => 'SQE Test Client']);
if (empty($clients)) {
    $clientId = (int) $oauthClient->add([
        'name'      => 'SQE Test Client',
        'is_active' => 1,
        'grants'    => ['password', 'refresh_token'],
        'scopes'    => ['api', 'user', 'email'],
    ]);
    if ($clientId <= 0) {
        fwrite(STDERR, "ERROR: Failed to create SQE OAuthClient\n");
        exit(4);
    }
    $oauthClient->getFromDB($clientId);
} else {
    $first = reset($clients);
    $oauthClient->getFromDB((int) $first['id']);
}

$key = new GLPIKey();
$authDir = $root . '/tests/team/.auth';
if (!is_dir($authDir)) {
    mkdir($authDir, 0o775, true);
}
file_put_contents($authDir . '/oauth.local.json', json_encode([
    'client_id'     => $oauthClient->fields['identifier'],
    'client_secret' => $key->decrypt($oauthClient->fields['secret']),
    'self_service'  => ['username' => 'sqe_selfservice', 'id' => $selfServiceId],
    'technician'    => ['username' => 'sqe_technician', 'id' => $technicianId],
    'supervisor'    => ['username' => 'sqe_supervisor', 'id' => $supervisorId],
], JSON_PRETTY_PRINT));

// Ensure 1 deterministic baseline synthetic ticket
$ticket = new Ticket();
$seedTitle = '[SQE-SEED] Baseline printer offline';
$existingTickets = $ticket->find(['name' => $seedTitle, 'is_deleted' => 0]);
if (empty($existingTickets)) {
    $ticketId = (int) $ticket->add([
        'name'               => $seedTitle,
        'content'            => 'Synthetic baseline ticket for SQE workflow verification.',
        'urgency'            => 3,
        'impact'             => 3,
        'users_id_recipient' => $selfServiceId,
        '_users_id_requester' => [$selfServiceId],
        'entities_id'        => 0,
    ]);
} else {
    $firstTicket = reset($existingTickets);
    $ticketId = (int) $firstTicket['id'];
}

echo json_encode([
    'status'          => 'seeded',
    'database'        => $dbName,
    'self_service_id' => $selfServiceId,
    'technician_id'   => $technicianId,
    'supervisor_id'   => $supervisorId,
    'seed_ticket_id'  => $ticketId,
    'oauth_client'    => $oauthClient->fields['name'],
], JSON_PRETTY_PRINT) . PHP_EOL;
