import { describe, expect, it } from 'vitest';

import { bannerFor } from '../../periodBannerState';
import { aDayAway } from '../given/days';

/*
 * The generated query's `defaultValue` is an empty object, so on the first render of every board and
 * every routine screen in the household, all four fields are `undefined`. That is the commonest
 * input this function ever sees.
 *
 * It has to answer "nothing to say" rather than throw or draw a blank banner: this runs on the wall
 * tablet a seven-year-old is standing in front of, and a heading with no word in it over an empty
 * board looks exactly like the explanation failing to load.
 */
describe('when the answer has not arrived yet and the query is still holding its default', () => {
    it('should say nothing for the empty default', () => {
        expect(bannerFor({}, 'board')).toBeUndefined();
        expect(bannerFor({}, 'routines')).toBeUndefined();
    });

    it('should say nothing when there is no period at all', () => {
        expect(bannerFor(undefined, 'routines')).toBeUndefined();
    });

    it('should say nothing for a period whose word has not arrived', () => {
        expect(bannerFor({ ...aDayAway(), name: undefined }, 'routines')).toBeUndefined();
    });

    it('should say nothing for a period whose word is only spaces', () => {
        expect(bannerFor({ ...aDayAway(), name: '   ' }, 'routines')).toBeUndefined();
    });

    it('should trim the word it does draw', () => {
        expect(bannerFor({ ...aDayAway(), name: ' Hytta ' }, 'routines')?.name).toBe('Hytta');
    });
});
