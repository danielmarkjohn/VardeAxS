import { describe, expect, it } from 'vitest';

import { bannerFor } from '../../periodBannerState';
import { aDayAway, aHolidayAtHome, anOrdinaryDay } from '../given/days';

/*
 * ⚠ The spec this module exists for.
 *
 * A Ferie leaves the chore board completely alone — the house is still here and so is the
 * washing-up, and clearing the board for a fortnight of påske would teach that chores are something
 * school makes you do. So the board says nothing about it. A banner over a full board would be
 * explaining away work that is still perfectly doable and still on it, and the child reading it
 * would have been told the board was resting when it was not.
 *
 * The whole rule is one `if`, and it is exactly the sort of `if` that gets "simplified" into
 * `period.isInForce &&` by somebody reading only the view.
 */
describe('when deciding what the chore board says and it is a holiday at home', () => {
    it('should say nothing at all, because the board is untouched', () => {
        expect(bannerFor(aHolidayAtHome(), 'board')).toBeUndefined();
    });

    it('should still say something when the household is away', () => {
        expect(bannerFor(aDayAway(), 'board')).toEqual({ name: 'Hytta', kind: 'away' });
    });

    it('should say nothing on an ordinary day', () => {
        expect(bannerFor(anOrdinaryDay(), 'board')).toBeUndefined();
    });

    it('should carry the household own word rather than the kind', () => {
        // «Påske», «Hytta», «Besteforeldrene» — the word written on the actual board. Never
        // «Borte», which is a word this app uses about itself.
        expect(bannerFor(aDayAway('Besteforeldrene'), 'board')?.name).toBe('Besteforeldrene');
    });
});
