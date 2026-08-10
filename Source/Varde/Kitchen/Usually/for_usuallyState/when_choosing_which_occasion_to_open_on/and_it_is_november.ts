import { describe, expect, it } from 'vitest';

import { Occasion } from '../../../Occasion';
import { occasionsIn } from '../../../kitchenTags';
import { occasionInFocus, seasonOn } from '../../usuallyState';

/*
 * The case the default exists for, and the one an in-season rule gets wrong.
 *
 * A household works out what it usually has at Christmas in the weeks BEFORE Christmas — a parent
 * planning in November, not one already carving the ribbe. `seasonOn` says nothing at all in
 * November: the Christmas window is 1–31 December, so containment is false for the whole month, and
 * a default that followed it would open the headline list on `Occasion.none` and draw an empty card
 * at exactly the moment the question is being asked.
 */
describe('when choosing which occasion to open on and it is November', () => {
    const november = { year: 2026, month: 11, day: 12 };

    it('should find no season, which is what makes the fallback load-bearing', () => {
        expect(seasonOn(november)).toBe(Occasion.none);
    });

    it('should open on Christmas rather than on nothing', () => {
        expect(occasionInFocus(november)).toBe(Occasion.christmas);
    });

    it('should name an occasion the household can read off the heading', () => {
        expect(occasionsIn(occasionInFocus(november))).toEqual(['christmas']);
    });

    it('should never hand the query an empty mask, whatever day it is asked about', () => {
        for (let month = 1; month <= 12; month++) {
            for (const day of [1, 15, 28]) {
                expect(occasionInFocus({ year: 2026, month, day })).not.toBe(Occasion.none);
            }
        }
    });
});
