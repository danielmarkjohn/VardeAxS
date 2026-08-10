import { describe, expect, it } from 'vitest';

import { DishKind } from '../../../DishKind';
import { Occasion } from '../../../Occasion';
import { rememberedCard } from '../../usuallyState';

/*
 * ⚠ The rule this module exists for. `RememberedDish` says "read `timesMade` first" in its own param
 * doc, and it is not politeness: at zero makings `lastMadeOn` is `DateOnly.MinValue` and
 * `weeksSinceLastMade` is a placeholder zero. A card that printed them would say the household last
 * had julekake in the year 1, and that it had it nought weeks ago, in the same breath.
 *
 * A never-made dish belongs on the list all the same: `AtThisTimeOfYear` unions dishes actually made
 * around this date with dishes merely TAGGED for the season, and the julekake somebody wrote down
 * last winter is exactly the thing the list is for.
 */
describe('when remembering a dish and it has never actually been made', () => {
    const card = rememberedCard({
        dish: '00000000-0000-0000-0000-000000000001',
        name: 'Julekake',
        kind: DishKind.baking,
        occasions: Occasion.christmas,
        mainIngredients: 0,
        timesMade: 0,
        weeksSinceLastMade: 0,
    });

    it('should say it has never been written up', () => {
        expect(card.everMade).toBe(false);
    });

    it('should hold back the count rather than printing a zero', () => {
        expect(card.timesMade).toBeUndefined();
    });

    it('should hold back the gap, which is a placeholder and not a number of weeks', () => {
        expect(card.weeksSinceLastMade).toBeUndefined();
    });

    it('should still carry everything the registry does know about it', () => {
        expect(card.name).toBe('Julekake');
        expect(card.kind).toBe('baking');
        expect(card.tags.occasions).toEqual(['christmas']);
    });

    it('should read a missing count the same as an explicit zero', () => {
        const missing = rememberedCard({ dish: 'x', name: 'Gløgg' });

        expect(missing.everMade).toBe(false);
        expect(missing.timesMade).toBeUndefined();
    });
});
