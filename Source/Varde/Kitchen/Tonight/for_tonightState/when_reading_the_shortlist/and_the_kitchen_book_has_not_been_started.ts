import { describe, expect, it } from 'vitest';

import { tonightShortlistOf } from '../../tonightState';
import { aShortlist } from '../given/shortlist';

/*
 * The other empty, and the one that wants the other sentence. Nothing is written down at all, so the
 * answer is not "nothing makes itself" — it is that the book has not been started, which is a
 * statement about the record and something a parent can act on in one tap on the planner.
 */
describe('when reading the shortlist and the kitchen book has not been started', () => {
    const shortlist = tonightShortlistOf(aShortlist({ dinnersInTheBook: 0, options: [] }));

    it('should say the book is empty rather than that nothing is tagged', () => {
        expect(shortlist.state).toBe('book-empty');
    });

    it('should offer nothing', () => {
        expect(shortlist.rows).toEqual([]);
    });

    it('should read a missing count the same as an explicit zero', () => {
        expect(
            tonightShortlistOf(aShortlist({ dinnersInTheBook: undefined, options: [] })).state
        ).toBe('book-empty');
    });
});
