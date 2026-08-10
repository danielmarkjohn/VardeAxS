import { describe, expect, it } from 'vitest';

import { Occasion } from '../../../Occasion';
import { occasionInFocus, seasonOn } from '../../usuallyState';

/*
 * The three windows, at both edges of each.
 *
 * `seasonOn` is a port of `OccasionExtensions.SeasonOn`, and these six dates are the only thing
 * holding the copy to the original — 1–31 December, 20 March–25 April, 10–18 May. A window moved on
 * the C# side has to move here too, and this is where that goes red.
 */
describe('when choosing which occasion to open on and the season speaks for itself', () => {
    const on = (month: number, day: number) => ({ year: 2026, month, day });

    it('should open on jul through the whole of December', () => {
        expect(occasionInFocus(on(12, 1))).toBe(Occasion.christmas);
        expect(occasionInFocus(on(12, 24))).toBe(Occasion.christmas);
        expect(occasionInFocus(on(12, 31))).toBe(Occasion.christmas);
    });

    it('should open on påske across the span Easter can land in', () => {
        expect(occasionInFocus(on(3, 20))).toBe(Occasion.easter);
        expect(occasionInFocus(on(4, 5))).toBe(Occasion.easter);
        expect(occasionInFocus(on(4, 25))).toBe(Occasion.easter);
    });

    it('should open on 17. mai in the week around it', () => {
        expect(occasionInFocus(on(5, 10))).toBe(Occasion.seventeenthOfMay);
        expect(occasionInFocus(on(5, 17))).toBe(Occasion.seventeenthOfMay);
        expect(occasionInFocus(on(5, 18))).toBe(Occasion.seventeenthOfMay);
    });

    it('should let go of a season the day after it ends', () => {
        expect(seasonOn(on(4, 26))).toBe(Occasion.none);
        expect(seasonOn(on(5, 19))).toBe(Occasion.none);
        expect(seasonOn(on(3, 19))).toBe(Occasion.none);
        expect(seasonOn(on(5, 9))).toBe(Occasion.none);
        expect(seasonOn(on(11, 30))).toBe(Occasion.none);
    });

    it('should never call an occasion that is a situation rather than a time of year in season', () => {
        const situations = Occasion.everyday | Occasion.weekend | Occasion.guests | Occasion.birthday;

        for (let month = 1; month <= 12; month++) {
            for (let day = 1; day <= 28; day++) {
                expect(seasonOn(on(month, day)) & situations).toBe(0);
            }
        }
    });
});
