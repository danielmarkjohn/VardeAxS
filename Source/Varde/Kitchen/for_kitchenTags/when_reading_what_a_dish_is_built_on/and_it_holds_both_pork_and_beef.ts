import { describe, expect, it } from 'vitest';

import { MainIngredient } from '../../MainIngredient';
import { hasAnyProtein, mainIngredientMaskOf, mainIngredientsIn } from '../../kitchenTags';

/*
 * The lapskaus from `DishProteins`' own remarks: `Beef | Pork` is 48, which nobody declared, and it
 * is what took the projection down before the mask became a number.
 *
 * `MainIngredient.meat` is 248 and overlaps 48, so a decomposition testing `(mask & value) !== 0`
 * over every declared member would add a "Meat" chip the parent never ticked. The test has to be
 * `(mask & bit) === bit` over the SINGLE bits, which is what `mainIngredientBits` holds.
 */
describe('when reading what a dish is built on and it holds both pork and beef', () => {
    const mask = 48;

    it('should be the combination nobody gave a name to', () => {
        expect(mask).toBe(MainIngredient.beef | MainIngredient.pork);
    });

    it('should name both proteins', () => {
        expect(mainIngredientsIn(mask)).toEqual(['beef', 'pork']);
    });

    it('should not add the composite the two of them happen to overlap', () => {
        expect(mainIngredientsIn(mask)).not.toContain('meat');
        expect(mainIngredientsIn(mask)).toHaveLength(2);
    });

    it('should count as having a protein recorded', () => {
        expect(hasAnyProtein(mask)).toBe(true);
    });

    it('should build the same mask back out of the names', () => {
        expect(mainIngredientMaskOf(['beef', 'pork'])).toBe(mask);
    });
});
