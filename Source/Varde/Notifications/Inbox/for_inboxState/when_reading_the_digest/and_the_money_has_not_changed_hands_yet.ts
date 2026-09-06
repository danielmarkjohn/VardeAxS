import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../../Rewards/SettlementKind';
import { NotificationKind } from '../../../NotificationKind';
import { showsTotal, totalWasSettled } from '../../inboxState';
import { aGroup, aSaturdayMorning, aSettlement } from '../given/digest';

describe('when reading the digest and the money has not changed hands yet', () => {
    it('should draw a morning of paid work as an amount still owed', () => {
        expect(totalWasSettled(aSaturdayMorning())).toBe(false);
    });

    it('should draw a claim as an amount still owed, because the film evening has not happened', () => {
        const claim = aGroup({ kind: NotificationKind.rewardClaimed, total: 60 });

        expect(showsTotal(claim)).toBe(true);
        expect(totalWasSettled(claim)).toBe(false);
    });

    it('should draw a settlement as money the household no longer owes', () => {
        const settled = aSettlement(SettlementKind.cash);

        expect(showsTotal(settled)).toBe(true);
        expect(totalWasSettled(settled)).toBe(true);
    });

    // Nothing changed hands here, and the debt is discharged all the same. The distinction the
    // amount's tone draws is owed against settled, never in-hand against not.
    it('should draw money put away the same way, because it is no longer owed either', () => {
        expect(totalWasSettled(aSettlement(SettlementKind.savings))).toBe(true);
    });
});
