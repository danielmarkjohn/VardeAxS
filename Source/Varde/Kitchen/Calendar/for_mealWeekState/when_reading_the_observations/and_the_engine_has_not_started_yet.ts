import { describe, expect, it } from 'vitest';

import { balanceStripOf, dinnersBeforeNoticing } from '../../mealWeekState';
import { anObservation, dayOf } from '../given/week';

/*
 * `describedDinners` exists on the read model to tell an empty observation list apart from a silent
 * one, and this is the whole use of it. Below ten described dinners the engine has not started, and
 * saying "nothing stands out this week" there would imply a verdict the app has no evidence for —
 * on the household's very first week, which is the worst possible moment to be confidently wrong.
 */
describe('when reading the observations and the engine has not started yet', () => {
    it('should say so rather than implying the week was unremarkable', () => {
        const strip = balanceStripOf({ on: dayOf(2), describedDinners: 4, observations: [] });

        expect(strip.state).toBe('not-started');
        expect(strip.describedDinners).toBe(4);
        expect(strip.lines).toEqual([]);
    });

    it('should hold that reading right up to the threshold', () => {
        const strip = balanceStripOf({ describedDinners: dinnersBeforeNoticing - 1 });
        expect(strip.state).toBe('not-started');
    });

    /*
     * ⚠ **This spec used to assert the opposite, and it was pinning a defect rather than a rule.**
     * It read *"should treat a balance that has not arrived as not started"* and required
     * `balanceStripOf(undefined)` and `balanceStripOf({})` to come back `'not-started'` — which is
     * how the strip came to tell a household with two hundred described dinners «Så langt: 0»
     * whenever the query failed at the transport. `Balancing.Today` defaults to `{}`, so that is
     * exactly the value an outage delivers.
     *
     * The spec was doing its job: it was green, it was specific, and it faithfully described what
     * the code did. What it never asked was whether the two cases it merged were the same fact. They
     * are not — "the engine has not started" is a statement about the household, and "no answer
     * arrived" is a statement about the network — and a spec that asserts a conflation makes the
     * conflation harder to remove than no spec would have.
     *
     * The case now lives next door in `and_the_balance_never_arrived.ts`, and this file keeps only
     * the reading it is named for.
     */
    it('should keep saying so for a household that really has described nothing', () => {
        expect(balanceStripOf({ describedDinners: 0 }).state).toBe('not-started');
    });

    it('should not print an observation that arrived before the engine had enough history', () => {
        const strip = balanceStripOf({ describedDinners: 3, observations: [anObservation()] });
        expect(strip.lines).toEqual([]);
    });
});
