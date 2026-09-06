import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../../Rewards/SettlementKind';
import { settlementWordingOf, showsTotal, totalWasSettled } from '../../inboxState';
import { aSettlement } from '../given/digest';

describe('when saying how a settlement was made and the coins were handed over', () => {
    const settled = aSettlement(SettlementKind.cash);

    it('should say the money is in her hand, which is the one case where that is true', () => {
        expect(settlementWordingOf(settled)).toBe('cash');
    });

    it('should print the amount', () => {
        expect(showsTotal(settled)).toBe(true);
    });

    it('should draw it as money the household no longer owes', () => {
        expect(totalWasSettled(settled)).toBe(true);
    });
});
