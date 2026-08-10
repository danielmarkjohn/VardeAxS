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

    it('should treat a balance that has not arrived as not started', () => {
        expect(balanceStripOf(undefined).state).toBe('not-started');
        expect(balanceStripOf({}).state).toBe('not-started');
    });

    it('should not print an observation that arrived before the engine had enough history', () => {
        const strip = balanceStripOf({ describedDinners: 3, observations: [anObservation()] });
        expect(strip.lines).toEqual([]);
    });
});
