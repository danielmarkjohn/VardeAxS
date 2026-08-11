import { describe, expect, it } from 'vitest';

import { choreUtterance } from '../../choreUtterance';
import { speakingIn } from '../given/theLanguageTheAppIsIn';

/*
 * A plikt carries no money at all — not «0 kroner» — so the sentence must not mention money either.
 * The voice and the screen reader are the two channels a child who cannot read the board has, and
 * neither may announce a reward the card deliberately does not draw. See `domain.md`.
 */
describe('when saying what a chore is and it is a plikt', () => {
    speakingIn('en');

    it('should have nothing at all to say about money', () => {
        expect(choreUtterance({ title: 'Re senga', experience: 18 })).toBe(
            'Re senga. Not done yet. 18 experience.'
        );
    });

    it('should not say the word kroner', () => {
        // The sharper assertion, and the one that survives a reworded template: the defect this is
        // here to catch is «0 kroner», which an equality check on a rewritten sentence would miss.
        expect(choreUtterance({ title: 'Re senga', experience: 18 })).not.toContain('kroner');
    });

    it('should still carry the first move', () => {
        expect(
            choreUtterance({ title: 'Re senga', experience: 18, firstMove: 'pull the duvet straight' })
        ).toBe('Re senga. Not done yet. 18 experience. First: pull the duvet straight');
    });
});
