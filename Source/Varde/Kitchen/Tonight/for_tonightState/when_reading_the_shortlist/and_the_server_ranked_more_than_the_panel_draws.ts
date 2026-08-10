import { describe, expect, it } from 'vitest';

import { howManyToOffer, tonightShortlistOf } from '../../tonightState';
import { anOption, aShortlist, dishId } from '../given/shortlist';

/*
 * Two promises, and they pull in opposite directions if either is written carelessly.
 *
 * The cap is the *panel's* promise — "no scrolling for the answer" is a layout guarantee, and one
 * that depends on a remote `Take` is a query away from a list that runs off a wall tablet. The order
 * is the *server's*: `Unattended` decides which dinner comes first and why, and a second ordering
 * here would be a second answer to the one question the feature exists to answer.
 */
describe('when reading the shortlist and the server ranked more than the panel draws', () => {
    const options = Array.from({ length: howManyToOffer + 3 }, (_, ordinal) =>
        anOption({ dish: dishId(ordinal + 1), name: `Suppe ${ordinal + 1}` })
    );

    const shortlist = tonightShortlistOf(aShortlist({ options }));

    it('should draw no more than the panel promises', () => {
        expect(shortlist.rows).toHaveLength(howManyToOffer);
    });

    it('should keep the ones the server put first rather than choosing its own', () => {
        expect(shortlist.rows.map(row => row.name)).toEqual([
            'Suppe 1',
            'Suppe 2',
            'Suppe 3',
            'Suppe 4',
            'Suppe 5',
        ]);
    });

    it('should key every row on its own dish so React can tell them apart', () => {
        expect(new Set(shortlist.rows.map(row => row.key)).size).toBe(howManyToOffer);
    });
});
