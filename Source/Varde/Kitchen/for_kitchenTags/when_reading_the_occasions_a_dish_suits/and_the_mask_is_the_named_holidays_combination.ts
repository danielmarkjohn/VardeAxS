import { describe, expect, it } from 'vitest';

import { Occasion } from '../../Occasion';
import { occasionsIn } from '../../kitchenTags';

/*
 * ⚠ The composite guard, and the reason `occasionBits` is an explicit list rather than a walk over
 * `Occasion`'s declared members.
 *
 * `Occasion.holidays` is 56, which is `Christmas | Easter | SeventeenthOfMay` — a named combination
 * the balance and memory queries test against, not an eighth thing a household tags a dish with. A
 * decomposition that iterated every declared member would find it set and print a fourth chip, so a
 * dish the family has at all three holidays would say so three times and then say it again.
 *
 * This spec is what goes red if `holidays` is ever added to `occasionBits`, or if the bit test is
 * loosened to "any overlap".
 */
describe('when reading the occasions a dish suits and the mask is the named holidays combination', () => {
    const mask = Occasion.holidays;

    it('should be the three holiday bits and nothing else', () => {
        expect(mask).toBe(Occasion.christmas | Occasion.easter | Occasion.seventeenthOfMay);
    });

    it('should name exactly the three occasions the household chose', () => {
        expect(occasionsIn(mask)).toEqual(['christmas', 'easter', 'seventeenthOfMay']);
    });

    it('should not name the combination as a fourth occasion beside its own parts', () => {
        expect(occasionsIn(mask)).toHaveLength(3);
    });
});
