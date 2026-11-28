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

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

if (!defined('READ')) {
    define('READ', 1);
    define('UPDATE', 2);
    define('CREATE', 4);
    define('DELETE', 8);
    define('PURGE', 16);
}

global $DB, $GLPI_CACHE;
if (!is_object($DB)) {
    $DB = new class {
        public function isReplica(): bool
        {
            return false;
        }

        public function fieldExists(string $table, string $field): bool
        {
            return $field === 'is_deleted';
        }

        public function listFields(string $table, bool $use_cache = true): array
        {
            return [
                'is_deleted'  => ['Field' => 'is_deleted'],
                'status'      => ['Field' => 'status'],
                'entities_id' => ['Field' => 'entities_id'],
            ];
        }

        public function request(array $criteria): \ArrayObject
        {
            return new \ArrayObject([['cpt' => 0]]);
        }
    };
}

if (!is_object($GLPI_CACHE)) {
    $GLPI_CACHE = new class {
        private array $store = [];

        public function get(string $key, mixed $default = null): mixed
        {
            return $this->store[$key] ?? $default;
        }

        public function set(string $key, mixed $value, mixed $ttl = null): bool
        {
            $this->store[$key] = $value;
            return true;
        }

        public function getMultiple(iterable $keys, mixed $default = null): array
        {
            $out = [];
            foreach ($keys as $k) {
                $out[$k] = $this->store[$k] ?? $default;
            }
            return $out;
        }
    };
}
