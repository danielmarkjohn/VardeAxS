import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../SettlementKind';
import {
    pendingSettlementReconciliations,
    settlementPlanIsActionable,
    unreconciledSettlements,
} from '../payoutQueueState';

describe('when a partial settlement awaits a fresh queue', () => {
    const before = [
        {
            memberId: 'emily',
            name: 'Emily',
            owed: 100,
            oldestUnsettledOn: '',
        },
    ];
    const recorded = [
        {
            memberId: 'emily',
            name: 'Emily',
            amount: 30,
            kind: SettlementKind.cash,
            outcome: 'recorded' as const,
            problems: [],
        },
    ];
    const pending = pendingSettlementReconciliations(recorded, before);

    it('locks the retained plan after a recorded command', () => {
        expect(settlementPlanIsActionable(false, false, true)).toBe(false);
    });

    it('keeps the plan locked while its refresh is pending', () => {
        expect(settlementPlanIsActionable(false, true, true)).toBe(false);
    });

    it('keeps the plan locked when its refresh failed', () => {
        expect(settlementPlanIsActionable(true, false, true)).toBe(false);
    });

    it('does not clear its durable marker against the cached old balance', () => {
        expect(unreconciledSettlements(pending, before)).toEqual(pending);
    });

    it('clears the marker only after the expected balance movement is visible', () => {
        expect(unreconciledSettlements(pending, [{ ...before[0], owed: 70 }])).toEqual(
            [],
        );
    });

    it('also clears when the fully settled member leaves the payout queue', () => {
        expect(unreconciledSettlements(pending, [])).toEqual([]);
    });

    it('reopens only after reconciliation removed the durable marker', () => {
        expect(settlementPlanIsActionable(false, false, false)).toBe(true);
    });
});
