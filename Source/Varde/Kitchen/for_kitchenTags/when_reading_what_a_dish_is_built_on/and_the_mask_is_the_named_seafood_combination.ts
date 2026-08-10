import { describe, expect, it } from 'vitest';

import { MainIngredient } from '../../MainIngredient';
import { mainIngredientsIn } from '../../kitchenTags';

/*
 * `MainIngredient` carries three composites, and `seafood` contains `fish`, which contains two
 * single bits. A fiskesuppe tagged as seafood is 7, and every one of `fish` (3) and `seafood` (7)
 * tests true against it — so a decomposition that walked the declared members would print five
 * chips for a dish with three things in it.
 */
describe('when reading what a dish is built on and the mask is the named seafood combination', () => {
    const mask = MainIngredient.seafood;

    it('should be the three single bits it is composed of', () => {
        expect(mask).toBe(
            MainIngredient.whiteFish | MainIngredient.oilyFish | MainIngredient.shellfish
        );
    });

    it('should name only the three things actually in it', () => {
        expect(mainIngredientsIn(mask)).toEqual(['whiteFish', 'oilyFish', 'shellfish']);
    });

    it('should name neither of the two composites that also test true', () => {
        expect(mainIngredientsIn(mask)).not.toContain('fish');
        expect(mainIngredientsIn(mask)).not.toContain('seafood');
    });
});
