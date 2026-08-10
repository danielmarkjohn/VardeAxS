import { describe, expect, it } from 'vitest';

import { Occasion } from '../../Occasion';
import { occasionMaskOf, occasionsIn } from '../../kitchenTags';

/*
 * The exact combination `DishOccasions` was written for. "Vi har dette til jul OG i bursdager" is
 * `Christmas | Birthday`, which is 72, which nobody declared — it is why the mask travels as a
 * number and reaches this module as one.
 */
describe('when reading the occasions a dish suits and it suits Christmas and a birthday', () => {
    const mask = 72;

    it('should be the two bits nobody gave a name to', () => {
        expect(mask).toBe(Occasion.christmas | Occasion.birthday);
    });

    it('should name both occasions', () => {
        expect(occasionsIn(mask)).toEqual(['christmas', 'birthday']);
    });

    it('should not invent an occasion the household did not choose', () => {
        expect(occasionsIn(mask)).not.toContain('easter');
        expect(occasionsIn(mask)).not.toContain('everyday');
    });

    it('should build the same mask back out of the names', () => {
        expect(occasionMaskOf(['christmas', 'birthday'])).toBe(mask);
    });
});
