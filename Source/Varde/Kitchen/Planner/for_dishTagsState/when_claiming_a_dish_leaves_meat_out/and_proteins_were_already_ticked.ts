import { describe, expect, it } from 'vitest';

import { Attention } from '../../../Attention';
import { Effort } from '../../../Effort';
import {
    attentionValueOf,
    effortValueOf,
    noTags,
    setAttention,
    setDiet,
    setEffort,
    toggleMainIngredient,
    toggleOccasion,
} from '../../dishTagsState';

/** The same invariant from the other side, plus the single-answer dimensions. */
describe('when claiming a dish leaves meat out and proteins were already ticked', () => {
    const withPorkAndBeef = toggleMainIngredient(
        toggleMainIngredient(noTags, 'pork'),
        'beef'
    );

    it('should clear every protein rather than refusing the claim', () => {
        const vegetarian = setDiet(withPorkAndBeef, 'vegetarian');

        expect(vegetarian.diet).toBe('vegetarian');
        expect(vegetarian.mainIngredients).toEqual([]);
    });

    it('should let a mis-tapped claim be undone by tapping it again', () => {
        const vegetarian = setDiet(noTags, 'vegetarian');
        expect(setDiet(vegetarian, 'vegetarian').diet).toBeUndefined();
    });

    it('should swap one claim for the other rather than holding both', () => {
        const vegan = setDiet(setDiet(noTags, 'vegetarian'), 'vegan');
        expect(vegan.diet).toBe('vegan');
    });

    it('should treat effort as a scale where one step is chosen at a time', () => {
        const quick = setEffort(noTags, 'quickFix');
        const project = setEffort(quick, 'project');

        expect(project.effort).toBe('project');
        expect(effortValueOf(project.effort)).toBe(Effort.project);
        expect(setEffort(project, 'project').effort).toBeUndefined();
    });

    it('should keep attention a question of its own, not a fifth step of effort', () => {
        const long = setEffort(noTags, 'aheadOfTime');
        const unattended = setAttention(long, 'makesItself');

        expect(unattended.effort).toBe('aheadOfTime');
        expect(attentionValueOf(unattended.attention)).toBe(Attention.makesItself);
    });

    it('should let a dish suit more than one occasion, because that is an ordinary sentence', () => {
        const both = toggleOccasion(toggleOccasion(noTags, 'christmas'), 'birthday');
        expect(both.occasions).toEqual(['christmas', 'birthday']);
    });
});
