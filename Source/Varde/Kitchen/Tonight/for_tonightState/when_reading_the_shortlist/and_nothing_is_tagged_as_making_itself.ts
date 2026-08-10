import { describe, expect, it } from 'vitest';

import { tonightShortlistOf } from '../../tonightState';
import { aShortlist } from '../given/shortlist';

/*
 * ⚠ The state every household is in on the day it starts, and for a good while after — the registry
 * is filled in as the household learns, and a dish is typically made several times before anybody
 * gets round to describing it. `dinnersInTheBook` exists on the read model for exactly this
 * distinction, and it is the whole reason the panel is more than a filter: an empty shortlist means
 * two completely different things, and the two want opposite sentences.
 *
 * Collapsing them into one "nothing to suggest" would answer a brand-new household with a sentence
 * about its cooking instead of one about its kitchen book.
 */
describe('when reading the shortlist and nothing is tagged as making itself', () => {
    it('should point at the missing tags rather than at an empty book', () => {
        const shortlist = tonightShortlistOf(aShortlist({ dinnersInTheBook: 12, options: [] }));

        expect(shortlist.state).toBe('nothing-tagged');
        expect(shortlist.rows).toEqual([]);
    });

    it('should say the same of a book holding a single untagged dinner', () => {
        expect(tonightShortlistOf(aShortlist({ dinnersInTheBook: 1, options: [] })).state).toBe(
            'nothing-tagged'
        );
    });

    it('should read a missing options list the same as an empty one', () => {
        expect(tonightShortlistOf(aShortlist({ options: undefined })).state).toBe('nothing-tagged');
    });
});
