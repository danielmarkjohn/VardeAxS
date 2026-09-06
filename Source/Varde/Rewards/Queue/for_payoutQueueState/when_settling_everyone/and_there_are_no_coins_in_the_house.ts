import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../SettlementKind';
import {
    defaultSettlementChoice,
    paydayPlan,
    settlementKindOf,
} from '../../payoutQueueState';
import { aSaturdayMorning, owing } from '../given/the_household_on_payday';

/*
 * The Saturday the payout queue used to rot on. Emily is owed 90 kr, there is no cash in the house,
 * and the money goes into the sparegris instead — which the household can now say, rather than
 * choosing between writing down something false and leaving the promise open.
 *
 * ⚠ The choice records how a parent says they settled. It selects nothing the app performs, and
 * nothing about the arithmetic changes: `MemberStanding.TotalPaidOut` adds the amount either way.
 */

describe('when settling everyone and there are no coins in the house', () => {
    it('should start every untouched row on coins, so an ordinary payday costs no extra taps', () => {
        // The common case has to stay free. If this ever defaults to anything else, a parent settling
        // in cash has to say so on every row, every week.
        expect(defaultSettlementChoice).toEqual('cash');
        expect(paydayPlan(aSaturdayMorning, {}).map((line) => line.kind)).toEqual([
            SettlementKind.cash,
            SettlementKind.cash,
            SettlementKind.cash,
        ]);
    });

    it('should carry the alternative for the one member it was chosen for', () => {
        const plan = paydayPlan(aSaturdayMorning, {}, { emily: 'savings' });
        expect(plan.find((line) => line.name === 'Emily')?.kind).toEqual(
            SettlementKind.savings,
        );
    });

    it('should leave everybody else on coins', () => {
        // Per member, not per payday: one child can be handed coins on the same Saturday another's
        // goes into the sparegris.
        const plan = paydayPlan(aSaturdayMorning, {}, { emily: 'savings' });
        expect(
            plan.filter((line) => line.name !== 'Emily').map((line) => line.kind),
        ).toEqual([SettlementKind.cash, SettlementKind.cash]);
    });

    it('should never send an unset kind', () => {
        // `PayOutValidator` refuses `none`, on purpose — a settlement nobody described would
        // otherwise be filed under a guess. An absent choice has to resolve to the default here
        // rather than travel as an unset and earn a refusal the parent cannot act on.
        expect(
            paydayPlan(aSaturdayMorning, {}, {}).every(
                (line) => line.kind !== SettlementKind.none,
            ),
        ).toBe(true);
    });

    it('should not let the choice change what is settled', () => {
        // One pot. The kind says how the debt was discharged, never how much of it was.
        const coins = paydayPlan([owing('emily', 'Emily', 90)], {}, { emily: 'cash' });
        const putAway = paydayPlan(
            [owing('emily', 'Emily', 90)],
            {},
            { emily: 'savings' },
        );
        expect(putAway[0].amount).toEqual(coins[0].amount);
        expect(putAway[0].amount).toEqual(90);
    });

    it('should leave a member out of the payday when their amount is cleared, whatever the kind', () => {
        // Choosing the sparegris is not a way of settling nothing.
        expect(
            paydayPlan(aSaturdayMorning, { emily: 0 }, { emily: 'savings' }).map(
                (line) => line.name,
            ),
        ).toEqual(['Oskar', 'Mamma']);
    });

    it('should map each choice to the value the command carries', () => {
        expect(settlementKindOf('cash')).toEqual(SettlementKind.cash);
        expect(settlementKindOf('savings')).toEqual(SettlementKind.savings);
    });
});
