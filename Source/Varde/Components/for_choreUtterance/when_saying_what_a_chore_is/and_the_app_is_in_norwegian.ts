import { describe, expect, it } from 'vitest';

import { choreUtterance } from '../../choreUtterance';
import { speakingIn } from '../given/theLanguageTheAppIsIn';

/*
 * ⚠ This is the case that ships. `resolveLocale()` falls through to `'no'`, the household is
 * Norwegian and the primary user is seven — English is a language somebody chooses. Every browser
 * gate run before 2026-08-11 exercised English only, because headless Chrome reports `en-US`.
 *
 * «Oppdrag» never appears in the sentence and that is correct: the utterance is the card's own
 * accessible name, and the card does not draw the kind either. What crosses is the money, which is
 * the only visible difference between the two kinds.
 */
describe('when saying what a chore is and the app is in norwegian', () => {
    speakingIn('no');

    it('should say the oppdrag in norwegian', () => {
        expect(choreUtterance({ title: 'Vaske bilen', experience: 35, reward: 15 })).toBe(
            'Vaske bilen. Ikke gjort ennå. 35 erfaring, 15 kroner.'
        );
    });

    it('should say the plikt in norwegian, and say nothing about money', () => {
        expect(choreUtterance({ title: 'Re senga', experience: 18 })).toBe(
            'Re senga. Ikke gjort ennå. 18 erfaring.'
        );
    });

    it('should frame the first move in norwegian', () => {
        expect(
            choreUtterance({ title: 'Re senga', experience: 18, firstMove: 'dra dyna rett' })
        ).toBe('Re senga. Ikke gjort ennå. 18 erfaring. Først: dra dyna rett');
    });
});
