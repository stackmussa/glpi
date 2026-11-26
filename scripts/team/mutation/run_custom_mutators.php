<?php

declare(strict_types=1);

/**
 * Team Custom AST Mutation Operators Runner (P12).
 * Uses nikic/php-parser inside an isolated /tmp/sqe-mut copy (never mutates /var/www/glpi/src).
 */

require_once __DIR__ . '/../../../vendor/autoload.php';

use PhpParser\Node;
use PhpParser\NodeTraverser;
use PhpParser\NodeVisitorAbstract;
use PhpParser\ParserFactory;
use PhpParser\PrettyPrinter\Standard;

$workDir = '/tmp/sqe-mut';
if (!is_dir($workDir . '/src')) {
    fwrite(STDERR, "ERROR: {$workDir}/src not found. Prepare /tmp/sqe-mut first.\n");
    exit(1);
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
    $cmd = "cd {$workDir} && XDEBUG_MODE=off php -d opcache.enable_cli=1 vendor/bin/phpunit -c tests/team/phpunit.team.xml >/dev/null 2>&1";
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

$summary = [
    'total'   => count($results),
    'killed'  => $killed,
    'results' => $results,
];

$outFile = '/var/www/glpi/tests/team/results/custom-mutators.json';
file_put_contents($outFile, json_encode($summary, JSON_PRETTY_PRINT));
echo json_encode($summary, JSON_PRETTY_PRINT) . PHP_EOL;
exit($killed === count($operators) ? 0 : 1);
