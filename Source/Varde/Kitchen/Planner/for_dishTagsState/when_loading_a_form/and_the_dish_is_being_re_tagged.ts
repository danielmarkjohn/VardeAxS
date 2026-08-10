import { describe, expect, it } from 'vitest';

import { DietStyle } from '../../../DietStyle';
import { Effort } from '../../../Effort';
import { MainIngredient } from '../../../MainIngredient';
import { Occasion } from '../../../Occasion';
import { canRegister, canSuggest, selectionFrom, selectionFromProposal } from '../../dishTagsState';

describe('when loading a form and the dish is being re-tagged', () => {
    /*
     * ⚠ `Tag` replaces all five dimensions at once, never a delta. A re-tag form that started blank
     * would post an empty set and silently strip every tag the parent did not happen to re-enter.
     */
    const dish = {
        mainIngredients: MainIngredient.beef | MainIngredient.pork,
        diet: DietStyle.notStated,
        effort: Effort.aheadOfTime,
        attention: 2,
        occasions: Occasion.christmas | Occasion.guests,
    };

    it('should load every dimension the dish already carries', () => {
        expect(selectionFrom(dish)).toEqual({
            mainIngredients: ['beef', 'pork'],
            diet: undefined,
            effort: 'aheadOfTime',
            attention: 'makesItself',
            occasions: ['guests', 'christmas'],
        });
    });

    it('should pre-tick what a tag proposal points at, for a parent to undo', () => {
        const proposal = {
            mainIngredients: MainIngredient.whiteFish,
            diet: DietStyle.notStated,
            effort: Effort.quickFix,
            attention: 0,
            occasions: 0,
        };

        expect(selectionFromProposal(proposal)).toEqual({
            mainIngredients: ['whiteFish'],
            diet: undefined,
            effort: 'quickFix',
            attention: undefined,
            occasions: [],
        });
    });

    it('should tick nothing when there is no proposal to read', () => {
        expect(selectionFromProposal(undefined).mainIngredients).toEqual([]);
    });

    /*
     * ⚠ The two gates below are input affordances in front of CLIENT-SIDE validators whose messages
     * are hard-coded English inside `@cratis/arc`. `RegisterValidator` and the `ForValidator` on the
     * tag-suggestion query both carry `name` notEmpty, and either firing would put
     * `'name' must not be empty.` in front of a Norwegian household while the localized server
     * message never runs at all.
     */
    it('should refuse to send a registration with no name', () => {
        expect(canRegister('', 'dinner')).toBe(false);
        expect(canRegister('   ', 'dinner')).toBe(false);
    });

    it('should refuse to send a registration with no kind, which the server also refuses', () => {
        expect(canRegister('Fårikål', undefined)).toBe(false);
    });

    it('should send one that has both', () => {
        expect(canRegister('Fårikål', 'dinner')).toBe(true);
    });

    it('should not ask for a suggestion until there is a word to suggest from', () => {
        expect(canSuggest('')).toBe(false);
        expect(canSuggest('  ')).toBe(false);
        expect(canSuggest('torskefilet')).toBe(true);
    });
});
