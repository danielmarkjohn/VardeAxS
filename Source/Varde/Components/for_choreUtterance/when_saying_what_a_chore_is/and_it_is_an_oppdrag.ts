import { describe, expect, it } from 'vitest';

import { choreUtterance } from '../../choreUtterance';
import { speakingIn } from '../given/theLanguageTheAppIsIn';

/*
 * The sentence a card says about itself. English here; the Norwegian side of the same sentence is
 * pinned in `and_the_app_is_in_norwegian.ts`, and that is the one that actually ships.
 */
describe('when saying what a chore is and it is an oppdrag', () => {
    speakingIn('en');

    it('should name the chore, its state, its experience and its money', () => {
        expect(choreUtterance({ title: 'Vaske bilen', experience: 35, reward: 15 })).toBe(
            'Vaske bilen. Not done yet. 35 experience, 15 kroner.'
        );
    });

    it('should append the first move with its framing word when there is one', () => {
        expect(
            choreUtterance({
                title: 'Vaske bilen',
                experience: 35,
                reward: 15,
                firstMove: 'find the bucket',
            })
        ).toBe('Vaske bilen. Not done yet. 35 experience, 15 kroner. First: find the bucket');
    });

    it('should say nothing about a first move nobody wrote', () => {
        // An empty string is what an unfilled form field arrives as, and «Først: » with nothing
        // after it is a cue that leads nowhere.
        expect(
            choreUtterance({ title: 'Vaske bilen', experience: 35, reward: 15, firstMove: '' })
        ).toBe('Vaske bilen. Not done yet. 35 experience, 15 kroner.');
    });

    it('should still price an oppdrag worth nothing rather than falling into the plikt branch', () => {
        // `0` and `undefined` are different claims. A parent who priced an oppdrag at zero made a
        // mistake they can see and fix; silently reading it as a plikt hides it.
        expect(choreUtterance({ title: 'Vaske bilen', experience: 35, reward: 0 })).toBe(
            'Vaske bilen. Not done yet. 35 experience, 0 kroner.'
        );
    });
});
