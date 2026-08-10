import { describe, expect, it } from 'vitest';

import { DishKind } from '../../../DishKind';
import { Occasion } from '../../../Occasion';
import { howManyToRemember, rememberedCards } from '../../usuallyState';

/*
 * `ForOccasion` unions two populations: dishes TAGGED for the occasion and dishes actually MADE
 * during the stretch of the year it occupies. The first half is why the julekake somebody wrote down
 * last winter and never got round to baking arrives on the Christmas list with no history behind it
 * — and why the never-made guard is load-bearing on this list in particular, rather than a corner
 * case. Without it the card would say the household last had julekake in the year 1, which reaches a
 * screen as a five-figure number of weeks.
 */
describe('when drawing the occasion list and one of them is only written down', () => {
    const cards = rememberedCards([
        {
            dish: '00000000-0000-0000-0000-000000000001',
            name: 'Ribbe',
            kind: DishKind.dinner,
            occasions: Occasion.christmas,
            timesMade: 6,
            weeksSinceLastMade: 46,
        },
        {
            dish: '00000000-0000-0000-0000-000000000002',
            name: 'Julekake',
            kind: DishKind.baking,
            occasions: Occasion.christmas,
            timesMade: 0,
            weeksSinceLastMade: 0,
        },
    ]);

    it('should keep both, in the order the server ranked them', () => {
        expect(cards.map(card => card.name)).toEqual(['Ribbe', 'Julekake']);
    });

    it('should print the history of the one that has one', () => {
        expect(cards[0].everMade).toBe(true);
        expect(cards[0].timesMade).toBe(6);
        expect(cards[0].weeksSinceLastMade).toBe(46);
    });

    it('should print no number at all beside the one nobody has made', () => {
        expect(cards[1].everMade).toBe(false);
        expect(cards[1].timesMade).toBeUndefined();
        expect(cards[1].weeksSinceLastMade).toBeUndefined();
    });

    it('should still say what the registry knows about the one nobody has made', () => {
        expect(cards[1].kind).toBe('baking');
        expect(cards[1].tags.occasions).toEqual(['christmas']);
    });

    it('should cap the list where the server does, so the card never scrolls', () => {
        const many = rememberedCards(
            Array.from({ length: howManyToRemember + 4 }, (_, index) => ({
                dish: `dish-${index}`,
                name: `Rett ${index}`,
                occasions: Occasion.christmas,
                timesMade: 1,
                weeksSinceLastMade: 2,
            }))
        );

        expect(many).toHaveLength(howManyToRemember);
    });
});
