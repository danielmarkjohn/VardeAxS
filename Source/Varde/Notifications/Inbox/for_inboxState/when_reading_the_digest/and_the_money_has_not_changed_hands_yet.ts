import { describe, expect, it } from 'vitest';

import { NotificationKind } from '../../../NotificationKind';
import { showsTotal, totalChangedHands } from '../../inboxState';
import { aGroup, aSaturdayMorning } from '../given/digest';

describe('when reading the digest and the money has not changed hands yet', () => {
    it('should draw a morning of paid work as an amount still owed', () => {
        expect(totalChangedHands(aSaturdayMorning())).toBe(false);
    });

    it('should draw a claim as an amount still owed, because the film evening has not happened', () => {
        const claim = aGroup({ kind: NotificationKind.rewardClaimed, total: 60 });

        expect(showsTotal(claim)).toBe(true);
        expect(totalChangedHands(claim)).toBe(false);
    });

    it('should draw a settlement as money that arrived', () => {
        const settled = aGroup({ kind: NotificationKind.rewardSettled, total: 40 });

        expect(showsTotal(settled)).toBe(true);
        expect(totalChangedHands(settled)).toBe(true);
    });
});
