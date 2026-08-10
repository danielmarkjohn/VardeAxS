import { describe, expect, it } from 'vitest';

import { DishKind } from '../../../DishKind';
import { MainIngredient } from '../../../MainIngredient';
import { howManyToRemember, rememberedCard, rememberedCards } from '../../usuallyState';

describe('when remembering a dish and the household has a history with it', () => {
    const card = rememberedCard({
        dish: '00000000-0000-0000-0000-000000000002',
        name: 'Fiskegrateng',
        kind: DishKind.dinner,
        mainIngredients: MainIngredient.whiteFish,
        occasions: 0,
        timesMade: 14,
        weeksSinceLastMade: 3,
    });

    it('should say it has been written up', () => {
        expect(card.everMade).toBe(true);
    });

    it('should print how many times, because that is a fact about the diary', () => {
        expect(card.timesMade).toBe(14);
    });

    it('should print how long since', () => {
        expect(card.weeksSinceLastMade).toBe(3);
    });

    it('should decompose its tags through the same reader as everything else', () => {
        expect(card.tags.mainIngredients).toEqual(['whiteFish']);
    });

    it('should keep a dish made this week at a gap of zero rather than hiding it', () => {
        const thisWeek = rememberedCard({ dish: 'x', name: 'Pølser', timesMade: 2, weeksSinceLastMade: 0 });

        expect(thisWeek.everMade).toBe(true);
        expect(thisWeek.weeksSinceLastMade).toBe(0);
    });
});

/*
 * "No scroll and no show-more" is a promise the SCREEN makes. The server already takes ten, but a
 * layout promise that depends on a remote `Take` is one broken query away from a list running off
 * the bottom of a wall tablet.
 */
describe('when remembering a dish and the list is longer than the screen', () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
        dish: `id-${index}`,
        name: `Rett ${index}`,
        timesMade: 25 - index,
    }));

    it('should stop at ten', () => {
        expect(rememberedCards(many)).toHaveLength(howManyToRemember);
    });

    it('should keep the order the server ranked them in', () => {
        expect(rememberedCards(many)[0].name).toBe('Rett 0');
        expect(rememberedCards(many)[9].name).toBe('Rett 9');
    });

    it('should be empty rather than broken before the query has answered', () => {
        expect(rememberedCards(undefined)).toEqual([]);
    });
});
