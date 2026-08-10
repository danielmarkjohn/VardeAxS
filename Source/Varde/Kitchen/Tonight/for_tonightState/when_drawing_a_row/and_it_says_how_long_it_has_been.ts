import { describe, expect, it } from 'vitest';

import { LastHad } from '../../../LastHad';
import { tonightRow } from '../../tonightState';
import { anOption } from '../given/shortlist';

/*
 * Three bands, three sentences, and the singular is a key of its own rather than a sentence assembled
 * here — "sist for 1 uker siden" is the sort of thing nobody notices in review and everybody notices
 * on a kitchen wall.
 *
 * Nothing here is a verdict. "På bordet denne uka" is a fact about the diary; a soup made on Sunday
 * is a perfectly ordinary Tuesday answer, and it stays on the list saying so.
 */
describe('when drawing a row and it says how long it has been', () => {
    it('should name the weeks when it has been a few', () => {
        const row = tonightRow(anOption({ lastHad: LastHad.notForAWhile, weeksSinceLastMade: 9 }));

        expect(row.since).toBe('weeks');
        expect(row.weeks).toBe(9);
    });

    it('should reach for the singular at one week rather than printing a plural', () => {
        expect(
            tonightRow(anOption({ lastHad: LastHad.notForAWhile, weeksSinceLastMade: 1 })).since
        ).toBe('oneWeek');
    });

    it('should say a dish from this week is from this week, and not sink it silently', () => {
        const row = tonightRow(
            anOption({ name: 'Lapskaus', lastHad: LastHad.plentyOfLately, weeksSinceLastMade: 0 })
        );

        expect(row.since).toBe('plentyOfLately');
        expect(row.name).toBe('Lapskaus');
    });

    it('should say nothing at all rather than guess when the band did not arrive', () => {
        expect(tonightRow(anOption({ lastHad: undefined })).since).toBeUndefined();
    });
});
