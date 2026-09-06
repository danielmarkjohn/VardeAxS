import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../SettlementKind';
import { accountFor, totalsByKind } from '../../payoutQueueState';
import { attempted } from '../given/the_household_on_payday';

/*
 * What a parent is told after a mixed payday.
 *
 * ⚠ These are totals for ONE BATCH and nothing else. A standing "in the sparegris" figure would be a
 * second balance the app keeps about money it cannot see — it never learns when the child takes some
 * out — and the drift would surface as the app telling her she has money she has already spent. One
 * pot, and the pot is `MemberStanding.Owed()`. If a spec ever appears here that adds today's savings
 * to last week's, that is the defect, not the fix.
 */

describe('when settling everyone and some of it was coins and some was put away', () => {
    const mixed = [
        attempted('Emily', 90, 'recorded', [], SettlementKind.savings),
        attempted('Oskar', 10, 'recorded'),
        attempted('Mamma', 50, 'recorded'),
    ];

    it('should split what was recorded by how the parent says they settled it', () => {
        expect(totalsByKind(mixed)).toEqual({ cash: 60, savings: 90 });
    });

    it('should still report one total over the whole batch', () => {
        // The split explains the total; it never replaces it, and the two must agree.
        const account = accountFor(mixed);
        expect(account.recordedTotal).toEqual(150);
        expect(account.recordedByKind.cash + account.recordedByKind.savings).toEqual(
            account.recordedTotal,
        );
    });

    it('should count only what was actually recorded', () => {
        // A refusal appended nothing, so it is not money the household has settled in any form.
        const account = accountFor([
            attempted(
                'Emily',
                90,
                'refused',
                ['That is more than is owed'],
                SettlementKind.savings,
            ),
            attempted('Oskar', 10, 'recorded'),
        ]);
        expect(account.recordedByKind).toEqual({ cash: 10, savings: 0 });
    });

    it('should say the split is worth printing only when both were used', () => {
        expect(accountFor(mixed).recordedInMoreThanOneWay).toBe(true);
    });

    it('should keep an ordinary all-coins payday reading exactly as it did before', () => {
        // No second sentence on the Saturday nothing unusual happened.
        const account = accountFor([
            attempted('Emily', 90, 'recorded'),
            attempted('Oskar', 10, 'recorded'),
        ]);
        expect(account.recordedInMoreThanOneWay).toBe(false);
        expect(account.recordedByKind).toEqual({ cash: 100, savings: 0 });
    });

    it('should not offer a split when everything went into savings either', () => {
        const account = accountFor([
            attempted('Emily', 90, 'recorded', [], SettlementKind.savings),
        ]);
        expect(account.recordedInMoreThanOneWay).toBe(false);
        expect(account.recordedByKind).toEqual({ cash: 0, savings: 90 });
    });
});
