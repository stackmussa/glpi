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
 * Team Custom AST Mutation Operators Runner (P12).
 * Uses nikic/php-parser inside an isolated temporary copy (never mutates repo src/).
 * Works both inside Docker (/var/www/glpi) and on GitHub Actions ($GITHUB_WORKSPACE).
 */

$repoRoot = dirname(__DIR__, 3);
require_once $repoRoot . '/vendor/autoload.php';

use PhpParser\Node;
use PhpParser\NodeTraverser;
use PhpParser\NodeVisitorAbstract;
use PhpParser\ParserFactory;
use PhpParser\PrettyPrinter\Standard;

$workDir = '/tmp/sqe-mut';
$createdTmp = false;
if (!is_dir($workDir . '/src')) {
    $workDir = sys_get_temp_dir() . '/sqe-custom-mut-' . getmypid();
    $createdTmp = true;
    $dirs = ['src', 'tests/team', 'vendor'];
    foreach ($dirs as $d) {
        $srcPath = $repoRoot . '/' . $d;
        $dstPath = $workDir . '/' . $d;
        mkdir($dstPath, 0o777, true);
        if (DIRECTORY_SEPARATOR === '/') {
            exec(sprintf('cp -a %s/. %s/', escapeshellarg($srcPath), escapeshellarg($dstPath)));
        }
    }
    if (!is_dir($workDir . '/src')) {
        fwrite(STDERR, "ERROR: Failed to stage {$workDir}/src.\n");
        exit(1);
    }
}

$parser = (new ParserFactory())->createForNewestSupportedVersion();
$printer = new Standard();

$operators = [
    [
        'id'          => 'CM-01-StealVsOwnSwap',
        'rule'        => 'BR-02 (Ticket::canAssignToMe)',
        'file'        => 'src/Ticket.php',
        'description' => 'Swaps self::STEAL to self::OWN in Ticket::canAssignToMe()',
        'visitor'     => new class extends NodeVisitorAbstract {
            public bool $mutated = false;
            private bool $inMethod = false;

            public function enterNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canAssignToMe') {
                    $this->inMethod = true;
                }
                if (
                    $this->inMethod
                    && !$this->mutated
                    && $node instanceof Node\Expr\ClassConstFetch
                    && $node->name instanceof Node\Identifier
                    && $node->name->toString() === 'STEAL'
                ) {
                    $node->name = new Node\Identifier('OWN');
                    $this->mutated = true;
                }
                return null;
            }

            public function leaveNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canAssignToMe') {
                    $this->inMethod = false;
                }
                return null;
            }
        },
    ],
    [
        'id'          => 'CM-02-ClosedGuardBypass',
        'rule'        => 'BR-02 / BR-03 (Ticket::canAssignToMe)',
        'file'        => 'src/Ticket.php',
        'description' => 'Replaces $this->isDeletedOrClosed() with false in Ticket::canAssignToMe()',
        'visitor'     => new class extends NodeVisitorAbstract {
            public bool $mutated = false;
            private bool $inMethod = false;

            public function enterNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canAssignToMe') {
                    $this->inMethod = true;
                }
                if (
                    $this->inMethod
                    && !$this->mutated
                    && $node instanceof Node\Expr\MethodCall
                    && $node->name instanceof Node\Identifier
                    && $node->name->toString() === 'isDeletedOrClosed'
                ) {
                    $this->mutated = true;
                    return new Node\Expr\ConstFetch(new Node\Name('false'));
                }
                return null;
            }

            public function leaveNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canAssignToMe') {
                    $this->inMethod = false;
                }
                return null;
            }
        },
    ],
    [
        'id'          => 'CM-03-StatusMatrixAllowAll',
        'rule'        => 'BR-03 (CommonITILObject::isAllowedStatus)',
        'file'        => 'src/CommonITILObject.php',
        'description' => 'Flips explicit matrix deny return false -> return true in isAllowedStatus()',
        'visitor'     => new class extends NodeVisitorAbstract {
            public bool $mutated = false;
            private bool $inMethod = false;

            public function enterNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'isAllowedStatus') {
                    $this->inMethod = true;
                }
                if (
                    $this->inMethod
                    && !$this->mutated
                    && $node instanceof Node\Stmt\Return_
                    && $node->expr instanceof Node\Expr\ConstFetch
                    && $node->expr->name->toString() === 'false'
                ) {
                    $this->mutated = true;
                    $node->expr = new Node\Expr\ConstFetch(new Node\Name('true'));
                }
                return null;
            }

            public function leaveNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'isAllowedStatus') {
                    $this->inMethod = false;
                }
                return null;
            }
        },
    ],
    [
        'id'          => 'CM-04-RequesterFollowupBypass',
        'rule'        => 'BR-04 (Ticket::canRequesterUpdateItem)',
        'file'        => 'src/Ticket.php',
        'description' => 'Swaps $this->numberOfFollowups() == 0 to != 0 (or >= 0 via true) by replacing == 0 check in canRequesterUpdateItem()',
        'visitor'     => new class extends NodeVisitorAbstract {
            public bool $mutated = false;
            private bool $inMethod = false;

            public function enterNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canRequesterUpdateItem') {
                    $this->inMethod = true;
                }
                if (
                    $this->inMethod
                    && !$this->mutated
                    && $node instanceof Node\Expr\BinaryOp\Equal
                    && $node->left instanceof Node\Expr\MethodCall
                    && $node->left->name instanceof Node\Identifier
                    && $node->left->name->toString() === 'numberOfFollowups'
                ) {
                    $this->mutated = true;
                    return new Node\Expr\BinaryOp\GreaterOrEqual($node->left, $node->right);
                }
                return null;
            }

            public function leaveNode(Node $node)
            {
                if ($node instanceof Node\Stmt\ClassMethod && $node->name->toString() === 'canRequesterUpdateItem') {
                    $this->inMethod = false;
                }
                return null;
            }
        },
    ],
];

$results = [];
$killed = 0;

foreach ($operators as $op) {
    $targetPath = $workDir . '/' . $op['file'];
    $original = file_get_contents($targetPath);
    $stmts = $parser->parse($original);

    $traverser = new NodeTraverser();
    $traverser->addVisitor($op['visitor']);
    $mutatedStmts = $traverser->traverse($stmts);

    if (!$op['visitor']->mutated) {
        $results[] = ['id' => $op['id'], 'status' => 'NOT_APPLIED', 'rule' => $op['rule']];
        continue;
    }

    file_put_contents($targetPath, $printer->prettyPrintFile($mutatedStmts));
    $cmd = 'cd ' . escapeshellarg($workDir) . ' && XDEBUG_MODE=off php -d opcache.enable_cli=1 vendor/bin/phpunit -c tests/team/phpunit.team.xml >/dev/null 2>&1';
    $out = [];
    $exitCode = 0;
    exec($cmd, $out, $exitCode);
    file_put_contents($targetPath, $original);

    $status = $exitCode !== 0 ? 'KILLED' : 'SURVIVED';
    if ($status === 'KILLED') {
        $killed++;
    }
    $results[] = [
        'id'          => $op['id'],
        'rule'        => $op['rule'],
        'description' => $op['description'],
        'status'      => $status,
        'phpunit_rc'  => $exitCode,
    ];
}

if ($createdTmp && DIRECTORY_SEPARATOR === '/') {
    exec('rm -rf ' . escapeshellarg($workDir));
}

$summary = [
    'total'   => count($results),
    'killed'  => $killed,
    'results' => $results,
];

$resultsDir = $repoRoot . '/tests/team/results';
if (!is_dir($resultsDir)) {
    mkdir($resultsDir, 0o775, true);
}
$outFile = $resultsDir . '/custom-mutators.json';
file_put_contents($outFile, json_encode($summary, JSON_PRETTY_PRINT));
echo json_encode($summary, JSON_PRETTY_PRINT) . PHP_EOL;
exit($killed === count($operators) ? 0 : 1);
