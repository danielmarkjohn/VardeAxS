import { describe, expect, it } from 'vitest';

import { withGameSetting } from '../../memberPreferencesState';
import { preferences } from '../given/preferences';

/*
 * Leaving the game must not quietly rewrite anything else she chose. The board already shows nothing
 * locked while levels are off, so forcing `showLockedWork` off here would change a stored answer to
 * no visible effect — and turning levels back on has to restore HER teaser choice, not one this
 * function invented on the way past. "Nothing is lost by it" is the whole promise of the switch.
 */
describe('when moving one switch and she leaves the levelling game', () => {
    const current = preferences({ showLevels: true, showLockedWork: true });
    const wanted = withGameSetting(current, 'levels', false);

    it('should take her out of the levelling game', () => {
        expect(wanted.showLevels).toBe(false);
    });

    it('should keep the teaser choice she made, so turning levels back on restores it', () => {
        expect(wanted.showLockedWork).toBe(true);
    });
});
