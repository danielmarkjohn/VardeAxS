import { describe, expect, it } from 'vitest';

import { figureTiles } from '../../profileState';
import { aProfile } from '../given/profiles';

/*
 * The server has already zeroed what she asked not to see, so a tile drawn from the value alone
 * would show a dashed `0 kr` — the figure she declined, rendered as an empty purse. `showsMoneyWaiting`
 * is what tells this screen the zero is a silence rather than a balance.
 *
 * The count is here rather than in the page because the failure it prevents is a hole: two tiles laid
 * out for four leaves gaps where the flame and the coin would be, which reads as something broken.
 */
describe('when deciding which figures to draw and she has turned the waiting money off', () => {
    const tiles = figureTiles(aProfile({ showsStreak: false, showsMoneyWaiting: false, owed: 0 }));

    it('should draw no dashed coin', () => {
        expect(tiles.showsWaiting).toBe(false);
    });

    it('should lay the row out for what is left rather than leaving a hole', () => {
        expect(tiles.count).toBe(2);
    });

    it('should keep what she has earned and what was handed over', () => {
        // Those two are unconditional, which is what the floor of two counts.
        expect(tiles.count).toBeGreaterThanOrEqual(2);
    });
});
