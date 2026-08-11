import { describe, expect, it } from 'vitest';

import { bannerFor } from '../../periodBannerState';
import { aDayAway, aHolidayAtHome, anOrdinaryDay } from '../given/days';

/*
 * Unlike the chore board, both kinds reach the routine screen — and for opposite reasons.
 *
 * Away empties the day outright. A holiday at home is precisely the case where *etter skolen* stops
 * happening and everything else carries on, so the day is genuinely different and genuinely still
 * has things in it: a holiday morning still has a «når jeg våkner». Either way the child gets a day
 * missing a part she was expecting, and without a word for it she cannot tell that from the app
 * having lost it.
 */
describe('when deciding what the routine screen says and the day is different either way', () => {
    it('should explain a day the household is away', () => {
        expect(bannerFor(aDayAway(), 'routines')).toEqual({ name: 'Hytta', kind: 'away' });
    });

    it('should explain a holiday at home too', () => {
        expect(bannerFor(aHolidayAtHome(), 'routines')).toEqual({ name: 'Påske', kind: 'holiday' });
    });

    it('should say nothing on an ordinary day', () => {
        expect(bannerFor(anOrdinaryDay(), 'routines')).toBeUndefined();
    });

    it('should say nothing for a period that changes neither thing', () => {
        // A kind the frontend does not understand, or the unset sentinel arriving on an event
        // stored before the rule existed. Nothing was suppressed, so there is nothing to explain —
        // and a banner over a full day would be a lie in the household's own word.
        const inert = anOrdinaryDay({ isInForce: true, name: 'Noe annet' });

        expect(bannerFor(inert, 'routines')).toBeUndefined();
        expect(bannerFor(inert, 'board')).toBeUndefined();
    });
});
