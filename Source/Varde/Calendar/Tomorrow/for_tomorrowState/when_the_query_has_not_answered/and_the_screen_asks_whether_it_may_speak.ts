import { describe, expect, it } from 'vitest';

import { buildTomorrow, hasAnswered } from '../../tomorrowState';
import { aTomorrow } from '../given/aTomorrow';

/*
 * The single most important pair of assertions on this screen.
 *
 * «I morgen er en helt vanlig dag» is an ordinary-looking sentence and a claim about the world. The
 * generated proxy hands the page `{}` before the server has said anything, so if `hasAnswered` were
 * to wave that through, the screen would make the claim on no evidence — and a household reading it
 * has no way to tell a quiet Tuesday from a home server that is not answering.
 */
describe('when the query has not answered and the screen asks whether it may speak', () => {
    it('should refuse to speak for the generated default', () => {
        expect(hasAnswered({})).toBe(false);
    });

    it('should refuse to speak before anything at all has arrived', () => {
        expect(hasAnswered(undefined)).toBe(false);
    });

    // The other half, and the one that makes the guard a distinction rather than a blanket refusal:
    // an answered query saying nothing is on is a real answer and must be drawn as one.
    it('should speak for a day the house really did answer nothing for', () => {
        expect(hasAnswered(aTomorrow())).toBe(true);
    });

    // A date alone is not an answer. `date` was the tempting probe and it is the wrong one: a
    // missing string field and a genuinely empty one are the same value, where an array is either
    // there or it is not.
    it('should not be fooled by a day that carries only a date', () => {
        expect(hasAnswered({ date: '2026-03-03' })).toBe(false);
    });

    it('should draw nothing at all until it may speak', () => {
        const day = buildTomorrow(undefined);

        expect(day.events).toEqual([]);
        expect(day.meals).toEqual([]);
        expect(day.period).toBeUndefined();
    });
});
