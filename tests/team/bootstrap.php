<?php

declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

if (!defined('READ')) {
    define('READ', 1);
    define('UPDATE', 2);
    define('CREATE', 4);
    define('DELETE', 8);
    define('PURGE', 16);
}

global $DB;
if (!is_object($DB)) {
    $DB = new class {
        public function isReplica(): bool
        {
            return false;
        }
    };
}
