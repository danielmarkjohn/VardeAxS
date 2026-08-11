import { describe, expect, it } from 'vitest';

import { sensorySettingRows } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * The panel's shape, pinned. Two properties matter and neither is visible from a screenshot:
 *
 *  1. The rows and the segments within them are in a FIXED order that never changes between visits.
 *     A settings control that moves cannot be navigated from memory, which is the whole reason the
 *     panel is not behind a disclosure either.
 *  2. Every row runs loudest-first, so the quietest choice — the one somebody reaches for on the
 *     worst day — is the segment furthest from the edge of a tablet held in one hand, and all three
 *     rows read left-to-right as "more" to "less".
 */
describe('when drawing the sensory rows and the member has never changed anything', () => {
    const rows = sensorySettingRows(preferences({ celebration: 2, motion: 1, palette: 1 }));

    it('should draw one row per sensory dimension', () => {
        expect(rows.map(row => row.setting)).toEqual(['celebration', 'motion', 'palette']);
    });

    it('should show each row standing on what the member has in force', () => {
        expect(rows.map(row => row.choice)).toEqual(['quiet', 'fromSystem', 'standard']);
    });

    it('should offer the completion tiers loudest first', () => {
        expect(rows[0].choices).toEqual(['full', 'quiet', 'still']);
    });

    it('should offer the motion choices loudest first', () => {
        expect(rows[1].choices).toEqual(['fromSystem', 'reduced']);
    });

    it('should offer the palettes loudest first', () => {
        expect(rows[2].choices).toEqual(['standard', 'lowStimulus']);
    });
});
