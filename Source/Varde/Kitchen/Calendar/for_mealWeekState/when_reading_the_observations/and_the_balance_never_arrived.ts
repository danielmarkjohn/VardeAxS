import { describe, expect, it } from 'vitest';

import { balanceStripOf } from '../../mealWeekState';

/*
 * The strip's half of `queryReachState.ts`, at the one place a number reaches the screen.
 *
 * `Balancing.Today`'s generated `defaultValue` is `{}`, and Arc leaves a query that failed at the
 * transport holding exactly that for ever — `isSuccess: true`, no exceptions, `isPerforming` true.
 * So `balanceStripOf` is handed a balance with no `describedDinners` on precisely the path where the
 * household has learnt nothing, and `?? 0` used to turn that into the sentence «Ti beskrevne middager
 * skal til før noe merkes. Så langt: 0.» — a confident, ordinary claim about a household that may
 * have two hundred described dinners on record.
 *
 * The distinction is free, and that is the point worth keeping: `describedDinners` is ABSENT on the
 * default and a NUMBER on every real answer, so "no answer" and "answered with nought" were always
 * separable and the `??` was throwing the separation away. Same reason `hasWeek` reads `from` and
 * `tonightShortlistOf` reads `on` instead of counting rows.
 */
describe('when reading the observations and the balance never arrived', () => {
    it('should say nothing at all rather than start the count at zero', () => {
        expect(balanceStripOf({}).state).toBe('unanswered');
        expect(balanceStripOf(undefined).state).toBe('unanswered');
    });

    it('should still say nothing when only the observations are missing', () => {
        expect(balanceStripOf({ observations: [] }).state).toBe('unanswered');
    });

    it('should draw no lines, so nothing can be read off an absent answer', () => {
        expect(balanceStripOf({}).lines).toHaveLength(0);
    });

    /*
     * The other half of the distinction, and the reason this cannot be settled by checking for a
     * falsy value: a household that really has described nothing is a real, ordinary state the strip
     * has words for, and it must keep them.
     */
    it('should still let a household that has genuinely described nothing say so', () => {
        const strip = balanceStripOf({ describedDinners: 0 });

        expect(strip.state).toBe('not-started');
        expect(strip.describedDinners).toBe(0);
    });
});
