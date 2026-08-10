import { describe, expect, it } from 'vitest';

import { DietStyle } from '../../../DietStyle';
import { MainIngredient } from '../../../MainIngredient';
import { dietValueOf, noTags, setDiet, toggleMainIngredient } from '../../dishTagsState';
import { mainIngredientMaskOf } from '../../../kitchenTags';

/*
 * ⚠ The module's central invariant, on the input side: **"vegan and beef" must be unpickable, not
 * merely rejected.**
 *
 * `DietStyle` is a claim about ABSENCE, and absence cannot be a flag beside the things it denies.
 * The server enforces it at `Register` and at `Tag` and answers in the household's language; this is
 * the affordance in front of that rule, and it works by making the state unable to hold both rather
 * than by checking afterwards.
 */
describe('when ticking a protein and a diet claim was already made', () => {
    const vegan = setDiet(noTags, 'vegan');

    it('should have a claim and no proteins to start with', () => {
        expect(vegan.diet).toBe('vegan');
        expect(vegan.mainIngredients).toEqual([]);
    });

    it('should drop the claim the moment a protein is ticked', () => {
        const withBeef = toggleMainIngredient(vegan, 'beef');

        expect(withBeef.mainIngredients).toEqual(['beef']);
        expect(withBeef.diet).toBeUndefined();
    });

    it('should let the claim come back once the last protein is unticked', () => {
        const withBeef = toggleMainIngredient(vegan, 'beef');
        const withoutBeef = toggleMainIngredient(withBeef, 'beef');

        expect(withoutBeef.mainIngredients).toEqual([]);
        expect(setDiet(withoutBeef, 'vegan').diet).toBe('vegan');
    });

    it('should keep the other three dimensions out of it', () => {
        const seasoned = { ...vegan, effort: 'ordinary' as const, attention: 'makesItself' as const };
        const withBeef = toggleMainIngredient(seasoned, 'beef');

        expect(withBeef.effort).toBe('ordinary');
        expect(withBeef.attention).toBe('makesItself');
    });

    it('should send a mask and a claim that cannot both be set', () => {
        const withBeef = toggleMainIngredient(vegan, 'beef');

        expect(mainIngredientMaskOf(withBeef.mainIngredients)).toBe(MainIngredient.beef);
        expect(dietValueOf(withBeef.diet)).toBe(DietStyle.notStated);
    });
});
