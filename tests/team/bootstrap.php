<?php

declare(strict_types=1);

use Glpi\Kernel\Kernel;

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

$kernel = new Kernel('production', false);
$kernel->boot();
