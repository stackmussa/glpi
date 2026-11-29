<?php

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

// 1 = Self-Service, 6 = Technician (verified in glpi_profiles)
$selfServiceId = ensureUser('sqe_selfservice', 'SQE', 'SelfService', 1, $testPassword);
$technicianId  = ensureUser('sqe_technician', 'SQE', 'Technician', 6, $testPassword);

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
    mkdir($authDir, 0775, true);
}
file_put_contents($authDir . '/oauth.local.json', json_encode([
    'client_id'     => $oauthClient->fields['identifier'],
    'client_secret' => $key->decrypt($oauthClient->fields['secret']),
    'self_service'  => ['username' => 'sqe_selfservice', 'id' => $selfServiceId],
    'technician'    => ['username' => 'sqe_technician', 'id' => $technicianId],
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
        '_users_id_requester'=> [$selfServiceId],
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
    'seed_ticket_id'  => $ticketId,
    'oauth_client'    => $oauthClient->fields['name'],
], JSON_PRETTY_PRINT) . PHP_EOL;
