import { describe, expect, it } from 'vitest';

import { rowsOf } from '../../doneState';
import { aDoneList, anEntry } from '../given/done';

/*
 * ⚠ The order is decided on the server, where the dates still exist, and specified there. It is not
 * re-derived here and must not be: the only things on a row are a title, an experience figure and a
 * reward, so any ordering this module could compute would be an ordering of a member's own work by
 * how much it was worth — which is a ranking with one participant.
 *
 * A quiet week is not a short list either. The cap is a ceiling on the server, so a week in which
 * little happened gives the same rows reaching further back, and nothing here pads, trims or counts.
 */
describe('when turning completions into rows and the servers order is left alone', () => {
    const rows = rowsOf(
        aDoneList([
            anEntry({ title: 'Sortere sokker', experienceAwarded: 5 }),
            anEntry({ title: 'Vaske bilen', experienceAwarded: 35 }),
            anEntry({ title: 'Re senga', experienceAwarded: 18 }),
        ])
    );

    it('should hand the rows over in the order they arrived', () => {
        expect(rows.map(row => row.title)).toEqual(['Sortere sokker', 'Vaske bilen', 'Re senga']);
    });

    it('should not sort the cheapest work to the bottom', () => {
        // The failure this guards is a `.sort()` added in good faith to "put the best first".
        expect(rows[0].experience).toBe(5);
    });

    it('should give every row its own identity to be keyed on', () => {
        expect(new Set(rows.map(row => row.key)).size).toBe(3);
    });
});
