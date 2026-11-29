#!/usr/bin/env bash
# ---------------------------------------------------------------------
#
# GLPI - Gestionnaire Libre de Parc Informatique
#
# http://glpi-project.org
#
# @copyright 2015-2026 Teclib' and contributors.
# @copyright 2003-2014 by the INDEPNET Development Team.
# @licence   https://www.gnu.org/licenses/gpl-3.0.html
#
# ---------------------------------------------------------------------
#
# LICENSE
#
# This file is part of GLPI.
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU General Public License for more details.
#
# You should have received a copy of the GNU General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# ---------------------------------------------------------------------

set -euo pipefail

MODE="${1:-covered}"

rm -rf /tmp/sqe-mut
mkdir -p /tmp/sqe-mut/tests/team/results /tmp/sqe-mut/.sqe-tools

cp /var/www/glpi/.sqe-tools/infection.phar /tmp/sqe-mut/.sqe-tools/
tar -C /var/www/glpi -cf - \
    --exclude="tests/team/results" \
    --exclude="tests/team/.auth" \
    --exclude="tests/team/reports" \
    src \
    tests/team \
    vendor/autoload.php \
    vendor/bin \
    vendor/composer \
    vendor/thecodingmachine \
    vendor/phpunit \
    vendor/sebastian \
    vendor/nikic \
    vendor/myclabs \
    vendor/phar-io \
    vendor/theseer \
    vendor/psr \
    vendor/symfony \
    vendor/doctrine \
    vendor/monolog \
    vendor/guzzlehttp \
    vendor/twig \
    vendor/ramsey \
    vendor/brick \
    vendor/ralouphie \
    vendor/paragonie \
    2>/dev/null | tar -C /tmp/sqe-mut -xf -

cd /tmp/sqe-mut
cp /var/www/glpi/vendor/composer/autoload_*.php /tmp/sqe-mut/vendor/composer/
php -r '
foreach (require "vendor/composer/autoload_files.php" as $p) {
    if (!file_exists($p)) { @mkdir(dirname($p), 0777, true); touch($p); }
}
'

XDEBUG_MODE=coverage php -d opcache.enable_cli=1 vendor/bin/phpunit -c tests/team/phpunit.team.xml --coverage-xml=tests/team/results/coverage-xml --log-junit=tests/team/results/coverage-xml/junit.xml

if [ "${MODE}" = "survivors-sample" ]; then
    mkdir -p /tmp/sqe-mut/src-sample
    cp /tmp/sqe-mut/src/Ticket.php /tmp/sqe-mut/src-sample/
    php -r '$c=json_decode(file_get_contents("tests/team/infection.json5"),true); $c["source"]=["directories"=>["../../src-sample"]]; file_put_contents("tests/team/infection-sample.json5", json_encode($c));'
    XDEBUG_MODE=off php -d memory_limit=1G -d opcache.enable_cli=1 .sqe-tools/infection.phar run \
        -c tests/team/infection-sample.json5 \
        --coverage=/tmp/sqe-mut/tests/team/results/coverage-xml \
        --with-uncovered \
        --no-progress -j 2 --show-mutations=40 \
        --logger-text=/var/www/glpi/tests/team/results/infection-survivors-sample.txt \
        Ticket::prepareInputForUpdate Ticket::canViewItem Ticket::canAssignToGroup
else
    XDEBUG_MODE=off php -d memory_limit=1G -d opcache.enable_cli=1 .sqe-tools/infection.phar run \
        -c tests/team/infection.json5 \
        --coverage=/tmp/sqe-mut/tests/team/results/coverage-xml \
        --only-covering-test-cases \
        --no-progress -j 4 --show-mutations=max \
        Ticket::canAssignToMe Ticket::canAssign Ticket::canAssignToUser Ticket::canRequesterUpdateItem Ticket::canUpdateItem Ticket::canUpdate Ticket::ownItem Ticket::canReopen Ticket::canDelete Ticket::canDeleteItem CommonITILObject::isAllowedStatus CommonITILObject::getAllowedStatusArray CommonITILObject::computePriority CommonITILObject::isNotSolved CommonITILObject::isSolved CommonITILObject::isClosed
    mkdir -p /var/www/glpi/tests/team/results
    cp /tmp/sqe-mut/tests/team/results/infection-report.txt /tmp/sqe-mut/tests/team/results/infection-summary.json /var/www/glpi/tests/team/results/
fi

rm -rf /tmp/sqe-mut
