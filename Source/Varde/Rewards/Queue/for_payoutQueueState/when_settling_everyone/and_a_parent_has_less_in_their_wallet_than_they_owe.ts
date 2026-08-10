import { describe, expect, it } from 'vitest';

import { paydayPlan } from '../../payoutQueueState';
import { aSaturdayMorning, owing } from '../given/the_household_on_payday';

describe('when settling everyone and a parent has less in their wallet than they owe', () => {
    it('should offer the whole balance for everybody who has not been touched', () => {
        expect(paydayPlan(aSaturdayMorning, {}).map(line => line.amount)).toEqual([90, 10, 50]);
    });

    it('should send the smaller amount a parent typed', () => {
        // 50 kr in the wallet against 90 kr owed is the ordinary case, not the exception.
        const plan = paydayPlan(aSaturdayMorning, { emily: 50 });
        expect(plan.find(line => line.name === 'Emily')?.amount).toEqual(50);
    });

    it('should leave the rest of the household on their own full balances', () => {
        const plan = paydayPlan(aSaturdayMorning, { emily: 50 });
        expect(plan.map(line => line.amount)).toEqual([50, 10, 50]);
    });

    it('should leave out anybody whose amount was cleared to nothing', () => {
        // How a parent settles one person mid-week: clear the other fields. Sending a zero would earn
        // a refusal saying an amount must be entered, about a request nobody meant to make.
        expect(paydayPlan(aSaturdayMorning, { oskar: 0, mamma: 0 }).map(line => line.name)).toEqual([
            'Emily',
        ]);
    });

    it('should never offer to hand over more than is owed', () => {
        const plan = paydayPlan(aSaturdayMorning, { oskar: 999 });
        expect(plan.find(line => line.name === 'Oskar')?.amount).toEqual(10);
    });

    it('should round a typed amount to whole kroner', () => {
        // There is no coin that pays 3.75 kr, and RewardAmount is an int on the server.
        expect(paydayPlan([owing('emily', 'Emily', 90)], { emily: 3.75 })[0].amount).toEqual(4);
    });

    it('should plan nothing at all when nobody is owed anything', () => {
        // The confirm is absent rather than a no-op that reports a payday happened.
        expect(paydayPlan([], {})).toEqual([]);
    });

    it('should plan nothing when every amount has been cleared', () => {
        expect(paydayPlan(aSaturdayMorning, { emily: 0, oskar: 0, mamma: 0 })).toEqual([]);
    });
});
