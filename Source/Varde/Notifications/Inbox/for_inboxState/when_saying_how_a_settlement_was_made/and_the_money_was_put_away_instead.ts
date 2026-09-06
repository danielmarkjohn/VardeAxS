import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../../Rewards/SettlementKind';
import { groupKey, settlementWordingOf, totalWasSettled } from '../../inboxState';
import { aSettlement } from '../given/digest';

describe('when saying how a settlement was made and the money was put away instead', () => {
    const putAway = aSettlement(SettlementKind.savings);

    it('should say the money was put away rather than that she was paid', () => {
        expect(settlementWordingOf(putAway)).toBe('savings');
    });

    it('should never read as coins in her hand', () => {
        expect(settlementWordingOf(putAway)).not.toBe('cash');
    });

    // Two settlements of different kinds on one day are two groups on the server. If the key ignored
    // how they were settled, both cards would carry the same key and React would draw one of them —
    // and the one it dropped would be a settlement nobody was ever told about.
    it('should be a different card from the coins settled the same day', () => {
        expect(groupKey(putAway)).not.toBe(groupKey(aSettlement(SettlementKind.cash)));
    });

    // The debt is discharged either way. Nothing is outstanding, so the amount is not drawn as owed.
    it('should still be money the household no longer owes', () => {
        expect(totalWasSettled(putAway)).toBe(true);
    });
});
