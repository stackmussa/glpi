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

namespace Glpi\Tests\Team\Unit;

use CommonITILActor;
use CommonITILObject;
use ITILFollowup;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Ticket;

/**
 * White-box unit tests covering BR-01..BR-04, MC/DC pairs, and mutation-hardening in GLPI 12.0.2.
 */
final class TicketBusinessRulesTest extends TestCase
{
    private array $originalSession = [];
    private mixed $originalDb = null;
    private mixed $originalCache = null;

    protected function setUp(): void
    {
        global $DB, $GLPI_CACHE;
        $this->originalSession = $_SESSION ?? [];
        $this->originalDb      = $DB ?? null;
        $this->originalCache   = $GLPI_CACHE ?? null;
    }

    protected function tearDown(): void
    {
        global $DB, $GLPI_CACHE;
        $_SESSION   = $this->originalSession;
        $DB         = $this->originalDb;
        $GLPI_CACHE = $this->originalCache;
    }

    /**
     * BR-01: computePriority() uses matrix when present and falls back to rounded mean.
     */
    public function testComputePriorityMatrixAndFallback(): void
    {
        global $CFG_GLPI;
        $originalMatrix = $CFG_GLPI[Ticket::MATRIX_FIELD] ?? [];

        $CFG_GLPI[Ticket::MATRIX_FIELD] = [
            1 => [1 => 1, 3 => 2, 5 => 5],
            3 => [1 => 2, 3 => 3, 5 => 4],
            5 => [1 => 3, 3 => 4, 5 => 5],
        ];
        $this->assertSame(1, Ticket::computePriority(1, 1));
        $this->assertSame(5, Ticket::computePriority(1, 5)); // non-mean matrix override kills Coalesce mutant
        $this->assertSame(3, Ticket::computePriority(3, 3));
        $this->assertSame(5, Ticket::computePriority(5, 5));

        // Fallback branch when matrix cell is unset
        $matrix = $CFG_GLPI[Ticket::MATRIX_FIELD];
        unset($matrix[2][5]);
        $CFG_GLPI[Ticket::MATRIX_FIELD] = $matrix;
        $this->assertSame(4, Ticket::computePriority(2, 5));

        $CFG_GLPI[Ticket::MATRIX_FIELD] = $originalMatrix;
    }

    /**
     * BR-02: Complete MC/DC & MCC verification for Ticket::canAssignToMe().
     * Decision: !C1_inv && (C2 || (C3 && C4)), rewritten with positive C1:
     *   C1: !isDeletedOrClosed() (is_deleted == 0 && status != CLOSED)
     *   C2: Session::haveRight('ticket', Ticket::STEAL)
     *   C3: Session::haveRight('ticket', Ticket::OWN)
     *   C4: countUsers(ASSIGN) == 0
     *
     * Verified MC/DC Independence Pairs (holding other 3 conditions strictly constant):
     *   C1: Row 13 (T,T,F,F) -> T vs Row 5  (F,T,F,F) -> F
     *   C2: Row 13 (T,T,F,F) -> T vs Row 9  (T,F,F,F) -> F
     *   C3: Row 12 (T,F,T,T) -> T vs Row 10 (T,F,F,T) -> F
     *   C4: Row 12 (T,F,T,T) -> T vs Row 11 (T,F,T,F) -> F
     */
    #[DataProvider('provideCanAssignToMeTruthTable')]
    public function testCanAssignToMeTruthTable(
        int $isDeleted,
        int $status,
        int $ticketRights,
        int $assignedCount,
        bool $expected
    ): void {
        $_SESSION['glpiactiveprofile'] = ['ticket' => $ticketRights];

        $ticket = new class extends Ticket {
            public int $assignedCount = 0;

            public function countUsers($type = 0)
            {
                return $this->assignedCount;
            }
        };
        $ticket->assignedCount = $assignedCount;

        $ticket->fields = [
            'id'         => 101,
            'is_deleted' => $isDeleted,
            'status'     => $status,
        ];

        $this->assertSame($expected, $ticket->canAssignToMe());
    }

    public static function provideCanAssignToMeTruthTable(): array
    {
        $in = CommonITILObject::INCOMING;
        $cl = CommonITILObject::CLOSED;

        return [
            // Row 1 (MCC): C1=F (deleted), C2=T, C3=T, C4=T -> F (short-circuit)
            'deleted_blocks_even_with_steal'  => [1, $in, Ticket::STEAL | Ticket::OWN, 0, false],
            // Row 5 (MC/DC C1 partner): C1=F (closed), C2=T, C3=F, C4=F -> F
            'closed_blocks_steal_when_assigned' => [0, $cl, Ticket::STEAL, 1, false],
            // Row 6 (MCC): C1=F (closed), C2=T, C3=F, C4=T -> F
            'closed_blocks_even_with_steal'   => [0, $cl, Ticket::STEAL, 0, false],
            // Row 9 (MC/DC C2 partner): C1=T, C2=F, C3=F, C4=F -> F
            'open_no_rights_when_assigned'    => [0, $in, READ, 1, false],
            // Row 10 (MC/DC C3 partner): C1=T, C2=F, C3=F, C4=T -> F
            'open_no_rights_unassigned'       => [0, $in, READ, 0, false],
            // Row 11 (MC/DC C4 partner): C1=T, C2=F, C3=T, C4=F -> F
            'open_own_fails_when_assigned'    => [0, $in, Ticket::OWN, 1, false],
            // Row 12 (MC/DC C3 & C4): C1=T, C2=F, C3=T, C4=T -> T
            'open_own_when_unassigned'        => [0, $in, Ticket::OWN, 0, true],
            // Row 13 (MC/DC C1 & C2): C1=T, C2=T, C3=F, C4=F -> T
            'open_steal_when_assigned'        => [0, $in, Ticket::STEAL, 1, true],
        ];
    }

    /**
     * BR-02 (Sibling DB-coupled method): Ticket::canAssignToUser(int $user_id).
     * Exercises deleted/closed guards, entities_id null-coalescing (0 vs explicit entity),
     * STEAL, OWN, and countUsers(ASSIGN) == 0 via an isolated $DB stub.
     */
    #[DataProvider('provideCanAssignToUserCases')]
    public function testCanAssignToUser(
        array $fields,
        array $userRightsByEntity,
        int $assignedCount,
        bool $expected
    ): void {
        global $DB, $GLPI_CACHE;

        $GLPI_CACHE = new class {
            public function get(string $key, mixed $default = null): mixed
            {
                if ($key === 'ancestors_cache_glpi_entities_5') {
                    return [0 => 0, 5 => 5];
                }
                return $default;
            }
        };

        $DB = new class ($userRightsByEntity) {
            public function __construct(private array $rightsMap)
            {
            }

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

            public function request(array $criteria): object
            {
                $where   = $criteria['WHERE'] ?? [];
                $mask    = (int) ($where['glpi_profilerights.rights'][1] ?? 0);
                $matched = 0;

                // Extract all entity IDs recursively from getEntitiesRestrictCriteria('glpi_profiles_users', '', $entity_id, true)
                $entities = [];
                $collect  = static function (array $node) use (&$collect, &$entities): void {
                    foreach ($node as $k => $v) {
                        if ($k === 'glpi_profiles_users.entities_id') {
                            if (is_array($v)) {
                                foreach ($v as $item) {
                                    $entities[] = (int) $item;
                                }
                            } else {
                                $entities[] = (int) $v;
                            }
                        } elseif (is_array($v)) {
                            $collect($v);
                        }
                    }
                };
                $collect($where);

                foreach (array_unique($entities) as $eid) {
                    $granted = (int) ($this->rightsMap[$eid] ?? 0);
                    if (($granted & $mask) === $mask && $mask > 0) {
                        $matched = 1;
                        break;
                    }
                }

                return new class ($matched) {
                    public function __construct(private int $cpt)
                    {
                    }

                    public function current(): array
                    {
                        return ['cpt' => $this->cpt];
                    }
                };
            }
        };

        $ticket = new class extends Ticket {
            public int $assignedCount = 0;

            public function countUsers($type = 0)
            {
                return $this->assignedCount;
            }
        };
        $ticket->assignedCount = $assignedCount;
        $ticket->fields        = $fields;

        $this->assertSame($expected, $ticket->canAssignToUser(8));
    }

    public static function provideCanAssignToUserCases(): array
    {
        $in = CommonITILObject::INCOMING;
        $cl = CommonITILObject::CLOSED;

        return [
            'deleted_blocks' => [
                ['id' => 11, 'is_deleted' => 1, 'status' => $in, 'entities_id' => 0],
                [0 => Ticket::STEAL | Ticket::OWN],
                0,
                false,
            ],
            'closed_blocks' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $cl, 'entities_id' => 0],
                [0 => Ticket::STEAL],
                0,
                false,
            ],
            // Kills ?? 1 and ?? -1 and Coalesce mutants when entities_id is missing
            'missing_entity_defaults_to_zero_steal' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in],
                [0 => Ticket::STEAL, 1 => 0],
                1,
                true,
            ],
            'missing_entity_defaults_to_zero_denied_if_only_entity1_has_right' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in],
                [0 => 0, 1 => Ticket::STEAL],
                0,
                false,
            ],
            // Kills Coalesce (0 ?? entities_id) when right is granted only on entity 5
            'explicit_entity5_right_only' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in, 'entities_id' => 5],
                [0 => 0, 5 => Ticket::STEAL],
                1,
                true,
            ],
            'steal_without_own_when_assigned' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in, 'entities_id' => 0],
                [0 => Ticket::STEAL],
                1,
                true,
            ],
            'own_when_unassigned' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in, 'entities_id' => 0],
                [0 => Ticket::OWN],
                0,
                true,
            ],
            'own_fails_when_assigned' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in, 'entities_id' => 0],
                [0 => Ticket::OWN],
                1,
                false,
            ],
            'no_rights_when_unassigned' => [
                ['id' => 11, 'is_deleted' => 0, 'status' => $in, 'entities_id' => 0],
                [0 => READ],
                0,
                false,
            ],
        ];
    }

    /**
     * BR-03: isAllowedStatus(), getAllowedStatusArray(), isStatusExists(), isSolved(), isClosed(), isNotSolved().
     */
    public function testIsAllowedStatusAndAllowedStatusArray(): void
    {
        // Self-Service profile matrix: all cross-status transitions blocked (0)
        $_SESSION['glpiactiveprofile'] = [
            'ticket_status' => [
                CommonITILObject::INCOMING => [
                    CommonITILObject::ASSIGNED => 0,
                    CommonITILObject::SOLVED   => 0,
                    CommonITILObject::CLOSED   => 0,
                ],
                CommonITILObject::ASSIGNED => [
                    CommonITILObject::INCOMING => 0,
                    CommonITILObject::SOLVED   => 0,
                ],
            ],
        ];

        $this->assertFalse(Ticket::isAllowedStatus(CommonITILObject::INCOMING, CommonITILObject::ASSIGNED));
        $allowedSelfService = Ticket::getAllowedStatusArray(CommonITILObject::INCOMING);
        $this->assertArrayHasKey(CommonITILObject::INCOMING, $allowedSelfService);
        $this->assertArrayNotHasKey(CommonITILObject::ASSIGNED, $allowedSelfService);

        $allowedAssignedSelfService = Ticket::getAllowedStatusArray(CommonITILObject::ASSIGNED);
        $this->assertArrayHasKey(CommonITILObject::ASSIGNED, $allowedAssignedSelfService);
        $this->assertArrayNotHasKey(CommonITILObject::INCOMING, $allowedAssignedSelfService);

        // Technician profile matrix: empty restrictions => valid statuses allowed, invalid status rejected
        $_SESSION['glpiactiveprofile'] = ['ticket_status' => []];
        $this->assertTrue(Ticket::isAllowedStatus(CommonITILObject::INCOMING, CommonITILObject::ASSIGNED));
        $this->assertTrue(Ticket::isAllowedStatus(CommonITILObject::ASSIGNED, CommonITILObject::SOLVED));
        $this->assertFalse(Ticket::isAllowedStatus(CommonITILObject::INCOMING, 999));
        $this->assertTrue(Ticket::isStatusExists(CommonITILObject::INCOMING));
        $this->assertFalse(Ticket::isStatusExists(999));
        $defaultStatuses = Ticket::getAllStatusArray();
        $this->assertArrayNotHasKey('notclosed', $defaultStatuses);
        $this->assertSame('Approval', $defaultStatuses[Ticket::APPROVAL]);
        $this->assertArrayHasKey('notclosed', Ticket::getAllStatusArray(true));

        $allowedAssignedTech = Ticket::getAllowedStatusArray(CommonITILObject::ASSIGNED);
        $this->assertArrayHasKey(CommonITILObject::ASSIGNED, $allowedAssignedTech);
        $this->assertArrayHasKey(CommonITILObject::SOLVED, $allowedAssignedTech);

        // Missing matrix key branch (e.g., uninitialized profile)
        $_SESSION['glpiactiveprofile'] = [];
        $this->assertFalse(Ticket::isAllowedStatus(CommonITILObject::INCOMING, CommonITILObject::ASSIGNED));

        // Invalid current status fallback in getAllowedStatusArray()
        $_SESSION['glpiactiveprofile'] = ['ticket_status' => []];
        $allowedFallback = Ticket::getAllowedStatusArray(999);
        $this->assertArrayHasKey(CommonITILObject::INCOMING, $allowedFallback);
        $this->assertArrayHasKey(CommonITILObject::ASSIGNED, $allowedFallback);

        // State predicates isNotSolved(), isSolved(), isClosed()
        $t = new Ticket();
        $t->fields = ['status' => CommonITILObject::INCOMING];
        $this->assertTrue($t->isNotSolved());
        $this->assertFalse($t->isSolved(false));
        $this->assertFalse($t->isSolved(true));
        $this->assertFalse($t->isClosed());

        $t->fields = ['status' => CommonITILObject::SOLVED];
        $this->assertFalse($t->isNotSolved());
        $this->assertTrue($t->isSolved(false));
        $this->assertTrue($t->isSolved(true));
        $this->assertFalse($t->isClosed());

        $t->fields = ['status' => CommonITILObject::CLOSED];
        $this->assertFalse($t->isNotSolved());
        $this->assertFalse($t->isSolved());
        $this->assertFalse($t->isSolved(false));
        $this->assertTrue($t->isSolved(true));
        $this->assertTrue($t->isClosed());
    }

    /**
     * BR-03 / BR-04: Ticket::canAssign() blocks deleted or closed existing tickets while allowing new items.
     */
    public function testCanAssignChecksDeletedClosedAndRight(): void
    {
        $_SESSION['glpiactiveprofile'] = ['ticket' => Ticket::ASSIGN];
        $ticket = new Ticket();

        $ticket->fields = ['id' => 10, 'is_deleted' => 0, 'status' => CommonITILObject::INCOMING];
        $this->assertTrue($ticket->canAssign());

        $ticket->fields = ['id' => 10, 'is_deleted' => 1, 'status' => CommonITILObject::INCOMING];
        $this->assertFalse($ticket->canAssign());

        $ticket->fields = ['id' => 10, 'is_deleted' => 0, 'status' => CommonITILObject::CLOSED];
        $this->assertFalse($ticket->canAssign());

        // New item with status CLOSED is still permitted at creation time if user has ASSIGN right
        $ticket->fields = ['is_deleted' => 0, 'status' => CommonITILObject::CLOSED];
        $this->assertTrue($ticket->canAssign());

        $_SESSION['glpiactiveprofile'] = ['ticket' => READ];
        $ticket->fields = ['id' => 10, 'is_deleted' => 0, 'status' => CommonITILObject::INCOMING];
        $this->assertFalse($ticket->canAssign());
    }

    /**
     * BR-02 / BR-04: Ticket::ownItem() checks both OWN right and ASSIGN actor membership.
     */
    public function testOwnItemChecksRightAndAssignedActor(): void
    {
        $_SESSION['glpiID'] = 8;

        $makeTicket = static function (bool $isAssigned): Ticket {
            $t = new class extends Ticket {
                public bool $assigned = false;

                public function isUser($type, $users_id)
                {
                    return $type === CommonITILActor::ASSIGN && $users_id === 8 && $this->assigned;
                }
            };
            $t->assigned = $isAssigned;
            return $t;
        };

        $_SESSION['glpiactiveprofile'] = ['ticket' => Ticket::OWN];
        $this->assertTrue($makeTicket(true)->ownItem());
        $this->assertFalse($makeTicket(false)->ownItem());

        $_SESSION['glpiactiveprofile'] = ['ticket' => READ];
        $this->assertFalse($makeTicket(true)->ownItem());
        $this->assertFalse($makeTicket(false)->ownItem());
    }

    /**
     * BR-03: Ticket::canReopen() checks followup CREATE right, closed status, and allowed transition to INCOMING or ASSIGNED.
     */
    #[DataProvider('provideCanReopenCases')]
    public function testCanReopen(
        int $followupRights,
        int $status,
        array $ticketStatusMatrix,
        bool $expected
    ): void {
        $_SESSION['glpiactiveprofile'] = [
            'followup'      => $followupRights,
            'ticket_status' => $ticketStatusMatrix,
        ];

        $ticket = new Ticket();
        $ticket->fields = ['id' => 77, 'status' => $status];

        $this->assertSame($expected, $ticket->canReopen());
    }

    public static function provideCanReopenCases(): array
    {
        $cl  = CommonITILObject::CLOSED;
        $in  = CommonITILObject::INCOMING;
        $as  = CommonITILObject::ASSIGNED;

        return [
            'allow_both_incoming_and_assigned' => [
                CREATE,
                $cl,
                [],
                true,
            ],
            'allow_incoming_only' => [
                CREATE,
                $cl,
                [$cl => [$in => 1, $as => 0]],
                true,
            ],
            'allow_assigned_only' => [
                CREATE,
                $cl,
                [$cl => [$in => 0, $as => 1]],
                true,
            ],
            'deny_when_both_reopen_targets_blocked' => [
                CREATE,
                $cl,
                [$cl => [$in => 0, $as => 0]],
                false,
            ],
            'deny_when_not_closed_status' => [
                CREATE,
                $as,
                [],
                false,
            ],
            'deny_without_followup_create_right' => [
                READ,
                $cl,
                [],
                false,
            ],
        ];
    }

    /**
     * BR-04: Complete MC/DC verification for Ticket::canRequesterUpdateItem().
     * Decision: (C1 || C2) && C3 && C4 && C5 && C6
     *   C1: isUser(REQUESTER, uid)
     *   C2: users_id_recipient === uid
     *   C3: status != SOLVED
     *   C4: status != CLOSED
     *   C5: numberOfFollowups() == 0
     *   C6: numberOfTasks() == 0
     *
     * Verified MC/DC Independence Pairs (all 5 other conditions strictly constant):
     *   C1: Row B (T,F,T,T,T,T)->T vs Row A (F,F,T,T,T,T)->F
     *   C2: Row C (F,T,T,T,T,T)->T vs Row A (F,F,T,T,T,T)->F
     *   C3: Row D (T,T,T,T,T,T)->T vs Row E (T,T,F,T,T,T)->F
     *   C4: Row D (T,T,T,T,T,T)->T vs Row F (T,T,T,F,T,T)->F
     *   C5: Row D (T,T,T,T,T,T)->T vs Row G (T,T,T,T,F,T)->F
     *   C6: Row D (T,T,T,T,T,T)->T vs Row H (T,T,T,T,T,F)->F
     */
    #[DataProvider('provideCanRequesterUpdateItemCases')]
    public function testCanRequesterUpdateItem(
        bool $isRequester,
        int $recipientId,
        int $status,
        int $followups,
        int $tasks,
        bool $expected
    ): void {
        $_SESSION['glpiID'] = 7;

        $ticket = new class extends Ticket {
            public bool $isReq = false;
            public int $followups = 0;
            public int $tasks = 0;

            public function isUser($type, $users_id)
            {
                return $this->isReq;
            }

            public function numberOfFollowups($with_private = false)
            {
                return $this->followups;
            }

            public function numberOfTasks($with_private = false)
            {
                return $this->tasks;
            }
        };
        $ticket->isReq     = $isRequester;
        $ticket->followups = $followups;
        $ticket->tasks     = $tasks;

        $ticket->fields = [
            'id'                 => 55,
            'users_id_recipient' => $recipientId,
            'status'             => $status,
        ];

        $this->assertSame($expected, $ticket->canRequesterUpdateItem());
    }

    public static function provideCanRequesterUpdateItemCases(): array
    {
        return [
            // Row A (F,F,T,T,T,T) -> F (C1 & C2 partner)
            'unrelated_user_denied'         => [false, 99, CommonITILObject::INCOMING, 0, 0, false],
            // Row B (T,F,T,T,T,T) -> T (C1=T)
            'requester_open_no_items'       => [true, 99, CommonITILObject::INCOMING, 0, 0, true],
            // Row C (F,T,T,T,T,T) -> T (C2=T)
            'recipient_open_no_items'       => [false, 7, CommonITILObject::INCOMING, 0, 0, true],
            // Row D (T,T,T,T,T,T) -> T (baseline True for C3..C6)
            'requester_and_recipient_open'  => [true, 7, CommonITILObject::INCOMING, 0, 0, true],
            // Row E (T,T,F,T,T,T) -> F (C3=F)
            'solved_ticket_denied'          => [true, 7, CommonITILObject::SOLVED, 0, 0, false],
            // Row F (T,T,T,F,T,T) -> F (C4=F)
            'closed_ticket_denied'          => [true, 7, CommonITILObject::CLOSED, 0, 0, false],
            // Row G (T,T,T,T,F,T) -> F (C5=F)
            'has_followup_denied'           => [true, 7, CommonITILObject::INCOMING, 1, 0, false],
            // Row H (T,T,T,T,T,F) -> F (C6=F)
            'has_task_denied'               => [true, 7, CommonITILObject::INCOMING, 0, 1, false],
        ];
    }

    /**
     * BR-04: Ticket::canUpdate() & Ticket::canUpdateItem() authorization branches.
     */
    #[DataProvider('provideCanUpdateItemCases')]
    public function testCanUpdateAndCanUpdateItem(
        array $activeEntities,
        string $interface,
        int $ticketRights,
        bool $reqCanUpdate,
        bool $ownsItem,
        bool $expected
    ): void {
        $_SESSION['glpiactiveentities'] = $activeEntities;
        $_SESSION['glpiactiveprofile']  = [
            'interface' => $interface,
            'ticket'    => $ticketRights,
        ];

        $ticket = new class extends Ticket {
            public bool $reqUpdate = false;
            public bool $owns = false;

            public function canRequesterUpdateItem()
            {
                return $this->reqUpdate;
            }

            public function ownItem()
            {
                return $this->owns;
            }
        };
        $ticket->reqUpdate = $reqCanUpdate;
        $ticket->owns      = $ownsItem;
        $ticket->fields = ['id' => 88, 'entities_id' => 0];

        $this->assertSame($expected, $ticket->canUpdateItem());
    }

    public function testCanUpdateHelpdeskRight(): void
    {
        $_SESSION['glpiactiveprofile'] = ['interface' => 'helpdesk', 'ticket' => CREATE];
        $this->assertTrue(Ticket::canUpdate());

        $_SESSION['glpiactiveprofile'] = ['interface' => 'helpdesk', 'ticket' => READ];
        $this->assertFalse(Ticket::canUpdate());
    }

    public static function provideCanUpdateItemCases(): array
    {
        return [
            'entity_denied'                          => [[99], 'central', UPDATE, true, true, false],
            'requester_allowed_helpdesk'             => [[0], 'helpdesk', CREATE, true, false, true],
            'helpdesk_blocked_after_fup'             => [[0], 'helpdesk', CREATE, false, false, false],
            'helpdesk_blocked_even_with_update'      => [[0], 'helpdesk', UPDATE | CREATE, false, false, false],
            'central_without_update_or_own'          => [[0], 'central', READ, false, false, false],
            'central_has_assign_not_update_or_own'   => [[0], 'central', Ticket::ASSIGN, false, false, false],
            'central_via_own_item'                   => [[0], 'central', Ticket::OWN, false, true, true],
            'central_via_global_update'              => [[0], 'central', UPDATE, false, false, true],
            'central_via_update_and_own'             => [[0], 'central', UPDATE, false, true, true],
        ];
    }

    /**
     * BR-04: Ticket::canDelete() & Ticket::canDeleteItem() self-service vs central guards.
     */
    public function testCanDeleteAndCanDeleteItem(): void
    {
        $_SESSION['glpiID']             = 7;
        $_SESSION['glpiactiveentities'] = [0];

        $makeDelTicket = static function (bool $isReq, int $fup, int $tasks, string $dateMod, int $entity = 0): Ticket {
            $t = new class extends Ticket {
                public bool $req = false;
                public int $f = 0;
                public int $tk = 0;

                public function isUser($type, $users_id)
                {
                    return $this->req;
                }

                public function numberOfFollowups($with_private = false)
                {
                    return $this->f;
                }

                public function numberOfTasks($with_private = false)
                {
                    return $this->tk;
                }
            };
            $t->req = $isReq;
            $t->f   = $fup;
            $t->tk  = $tasks;
            $t->fields = [
                'id'                 => 90,
                'entities_id'        => $entity,
                'users_id_recipient' => 99,
                'date'               => '2026-11-26 10:00:00',
                'date_mod'           => $dateMod,
            ];
            return $t;
        };

        // Helpdesk can delete own unmodified ticket with CREATE right, blocked if modified/followup/other entity
        $_SESSION['glpiactiveprofile'] = ['interface' => 'helpdesk', 'ticket' => CREATE];
        $this->assertTrue(Ticket::canDelete());
        $this->assertTrue($makeDelTicket(true, 0, 0, '2026-11-26 10:00:00')->canDeleteItem());
        $this->assertFalse($makeDelTicket(true, 0, 0, '2026-11-26 11:00:00')->canDeleteItem());
        $this->assertFalse($makeDelTicket(true, 1, 0, '2026-11-26 10:00:00')->canDeleteItem());
        $this->assertFalse($makeDelTicket(false, 0, 0, '2026-11-26 10:00:00')->canDeleteItem());
        $this->assertFalse($makeDelTicket(true, 0, 0, '2026-11-26 10:00:00', 99)->canDeleteItem());

        // Central uses DELETE right
        $_SESSION['glpiactiveprofile'] = ['interface' => 'central', 'ticket' => READ];
        $this->assertFalse(Ticket::canDelete());
        $this->assertFalse($makeDelTicket(false, 1, 1, '2026-11-26 11:00:00')->canDeleteItem());

        $_SESSION['glpiactiveprofile'] = ['interface' => 'central', 'ticket' => DELETE];
        $this->assertTrue(Ticket::canDelete());
        $this->assertTrue($makeDelTicket(false, 1, 1, '2026-11-26 11:00:00')->canDeleteItem());
    }
}
