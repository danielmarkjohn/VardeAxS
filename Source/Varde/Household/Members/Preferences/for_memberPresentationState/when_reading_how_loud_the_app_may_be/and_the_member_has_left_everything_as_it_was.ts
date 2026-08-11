import { describe, expect, it } from 'vitest';

import { presentationOf } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * The other end of the same mapping, and the one that matters more than it looks. `FromSystem` and
 * `Standard` must both come back as "do nothing" rather than as a value of their own, because the
 * attributes they drive are REMOVED at these settings — and for motion that is the whole safety
 * property: an attribute that is never written cannot re-enable motion the operating system has
 * switched off.
 */
describe('when reading how loud the app may be and the member has left everything as it was', () => {
    const presentation = presentationOf(preferences({ celebration: 2, motion: 1, palette: 1 }));

    it('should leave motion to the operating system', () => {
        expect(presentation?.reduceMotion).toBe(false);
    });

    it('should keep the quiet completion that is the household baseline', () => {
        expect(presentation?.celebration).toBe('quiet');
    });

    it('should keep the household colours', () => {
        expect(presentation?.lowStimulus).toBe(false);
    });
});
