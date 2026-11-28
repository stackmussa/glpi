<?php

declare(strict_types=1);

namespace Glpi\Tests\Team\Unit;

use CommonITILObject;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Ticket;

/**
 * White-box unit tests covering BR-01..BR-04 in GLPI 12.0.2.
 */
final class TicketBusinessRulesTest extends TestCase
{
    private array $originalSession = [];

    protected function setUp(): void
    {
        $this->originalSession = $_SESSION ?? [];
    }

    protected function tearDown(): void
    {
        $_SESSION = $this->originalSession;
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
     * Conditions:
     *   C1: !isDeletedOrClosed() (is_deleted == 0 && status != CLOSED)
     *   C2: Session::haveRight('ticket', Ticket::STEAL)
     *   C3: Session::haveRight('ticket', Ticket::OWN)
     *   C4: countUsers(ASSIGN) == 0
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
            // Row 1: C1=F (deleted), C2=T, C3=T, C4=T -> F (short-circuit)
            'deleted_blocks_even_with_steal' => [1, $in, Ticket::STEAL | Ticket::OWN, 0, false],
            // Row 2: C1=F (closed), C2=T, C3=F, C4=T -> F
            'closed_blocks_even_with_steal'  => [0, $cl, Ticket::STEAL, 0, false],
            // Row 3: C1=T, C2=T, C3=F, C4=F -> T (STEAL overrides already-assigned)
            'open_steal_when_assigned'       => [0, $in, Ticket::STEAL, 1, true],
            // Row 4: C1=T, C2=F, C3=T, C4=T -> T (OWN when unassigned)
            'open_own_when_unassigned'       => [0, $in, Ticket::OWN, 0, true],
            // Row 5: C1=T, C2=F, C3=T, C4=F -> F (OWN fails when already assigned)
            'open_own_fails_when_assigned'   => [0, $in, Ticket::OWN, 1, false],
            // Row 6: C1=T, C2=F, C3=F, C4=T -> F (neither STEAL nor OWN)
            'open_no_rights_unassigned'      => [0, $in, READ, 0, false],
        ];
    }

    /**
     * BR-03: isAllowedStatus() & getAllowedStatusArray() enforce role status matrix.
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
    }

    /**
     * BR-03 / BR-04: Ticket::canAssign() blocks deleted or closed tickets.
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

        $_SESSION['glpiactiveprofile'] = ['ticket' => READ];
        $ticket->fields = ['id' => 10, 'is_deleted' => 0, 'status' => CommonITILObject::INCOMING];
        $this->assertFalse($ticket->canAssign());
    }

    /**
     * BR-04: Ticket::canRequesterUpdateItem() enforces 5 Boolean conditions.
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
            'requester_open_no_items'    => [true, 99, CommonITILObject::INCOMING, 0, 0, true],
            'recipient_open_no_items'    => [false, 7, CommonITILObject::ASSIGNED, 0, 0, true],
            'unrelated_user_denied'      => [false, 99, CommonITILObject::INCOMING, 0, 0, false],
            'solved_ticket_denied'       => [true, 7, CommonITILObject::SOLVED, 0, 0, false],
            'closed_ticket_denied'       => [true, 7, CommonITILObject::CLOSED, 0, 0, false],
            'has_followup_denied'        => [true, 7, CommonITILObject::INCOMING, 1, 0, false],
            'has_task_denied'            => [true, 7, CommonITILObject::INCOMING, 0, 1, false],
        ];
    }
}
