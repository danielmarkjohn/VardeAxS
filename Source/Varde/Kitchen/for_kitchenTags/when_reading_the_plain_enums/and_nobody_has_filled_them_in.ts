import { describe, expect, it } from 'vitest';

import { Attention } from '../../Attention';
import { DietStyle } from '../../DietStyle';
import { DishKind } from '../../DishKind';
import { Effort } from '../../Effort';
import { attentionNameOf, dietNameOf, dishKindNameOf, effortNameOf, isUntagged, tagNamesOf } from '../../kitchenTags';

/*
 * Every one of the four plain enums has a zero member meaning "nobody has said", and each spells it
 * differently — `none`, `notStated`, `unspecified`. All three have to resolve to `undefined` so a
 * chip row can leave them out, rather than to a name a screen would then print as a tag.
 */
describe('when reading the plain enums and nobody has filled them in', () => {
    it('should read an unstated diet as nothing said', () => {
        expect(dietNameOf(DietStyle.notStated)).toBeUndefined();
        expect(dietNameOf(undefined)).toBeUndefined();
    });

    it('should read an unspecified effort as nothing said', () => {
        expect(effortNameOf(Effort.unspecified)).toBeUndefined();
    });

    it('should read an unspecified attention as nothing said', () => {
        expect(attentionNameOf(Attention.unspecified)).toBeUndefined();
    });

    it('should read a kindless entry as nothing said', () => {
        expect(dishKindNameOf(DishKind.none)).toBeUndefined();
    });

    it('should still name the values that were filled in', () => {
        expect(dietNameOf(DietStyle.vegan)).toBe('vegan');
        expect(effortNameOf(Effort.aheadOfTime)).toBe('aheadOfTime');
        expect(attentionNameOf(Attention.makesItself)).toBe('makesItself');
        expect(dishKindNameOf(DishKind.procedure)).toBe('procedure');
    });

    it('should report a wholly undescribed dish as untagged rather than as five unspecifieds', () => {
        const tags = tagNamesOf({
            mainIngredients: 0,
            diet: DietStyle.notStated,
            effort: Effort.unspecified,
            attention: Attention.unspecified,
            occasions: 0,
        });

        expect(isUntagged(tags)).toBe(true);
    });

    it('should stop reporting a dish as untagged once one dimension is filled in', () => {
        expect(isUntagged(tagNamesOf({ effort: Effort.quickFix }))).toBe(false);
    });
});
