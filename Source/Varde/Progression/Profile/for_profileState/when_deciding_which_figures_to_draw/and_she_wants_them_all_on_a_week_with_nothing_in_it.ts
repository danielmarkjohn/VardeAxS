import { describe, expect, it } from 'vitest';

import { figureTiles } from '../../profileState';
import { aProfile } from '../given/profiles';

/*
 * The other side of both switches, and the case that pins the rule rather than the outcome: a member
 * who asked for the streak and the waiting money, on a week where both happen to be nothing. A zero
 * is not an absence. She opted in, so the flame and the dashed coin are facts about her week — while
 * the same two figures on a member who never asked for them are advertisements for mechanics she
 * declined.
 *
 * Kept beside its sibling deliberately: a rule reading the numbers instead of the flags would satisfy
 * the switched-off spec perfectly and fail here.
 */
describe('when deciding which figures to draw and she wants them all on a week with nothing in it', () => {
    const tiles = figureTiles(
        aProfile({ showsStreak: true, showsMoneyWaiting: true, streak: 0, owed: 0 })
    );

    it('should still draw the flame she asked for', () => {
        expect(tiles.showsStreak).toBe(true);
    });

    it('should still draw the dashed coin she asked for', () => {
        expect(tiles.showsWaiting).toBe(true);
    });

    it('should lay the row out for all four', () => {
        expect(tiles.count).toBe(4);
    });
});
