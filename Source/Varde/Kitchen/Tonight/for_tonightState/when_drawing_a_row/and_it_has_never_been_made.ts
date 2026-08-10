import { describe, expect, it } from 'vitest';

import { LastHad } from '../../../LastHad';
import { tonightRow } from '../../tonightState';
import { anOption } from '../given/shortlist';

/*
 * ⚠ The rule this module exists for. `LastHad.never` is a band, not a gap of nought weeks: a dish
 * written down and never cooked has no number to print, and a row reading "last time 0 weeks ago"
 * under it would be saying something false about the household's own history — on the one row where
 * the household has no memory to correct it with.
 *
 * The dish belongs on the list all the same. A household that has just filled in its kitchen book
 * and cooked nothing from it must not be told there is nothing it can eat.
 */
describe('when drawing a row and it has never been made', () => {
    const row = tonightRow(
        anOption({ name: 'Kålrabistappe', lastHad: LastHad.never, weeksSinceLastMade: 0 })
    );

    it('should say it has never been written up', () => {
        expect(row.since).toBe('never');
    });

    it('should still name the dish', () => {
        expect(row.name).toBe('Kålrabistappe');
    });

    it('should still carry the tags the registry does know about it', () => {
        expect(row.tags.effort).toBe('aheadOfTime');
        expect(row.tags.mainIngredients).toEqual(['lamb']);
    });
});
