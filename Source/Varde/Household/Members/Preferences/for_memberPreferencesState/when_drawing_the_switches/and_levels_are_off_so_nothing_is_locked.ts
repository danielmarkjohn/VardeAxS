import { describe, expect, it } from 'vitest';

import { gameSettingRows } from '../../memberPreferencesState';
import { preferences } from '../given/preferences';

/*
 * With levels off, `UnlockLadder.IsUnlocked` has already opened the whole catalogue — so there is
 * nothing locked for a teaser to preview and the "coming soon" switch changes nothing today. Drawing
 * it as live would be a lie about what the tap does. It stays in the list rather than disappearing,
 * because a panel that changes shape between visits cannot be navigated from memory.
 */
describe('when drawing the switches and levels are off so nothing is locked', () => {
    const rows = gameSettingRows(preferences({ showLevels: false, showLockedWork: true }));

    it('should still offer all four, in the same order as always', () => {
        expect(rows.map(row => row.setting)).toEqual(['levels', 'streak', 'comingSoon', 'money']);
    });

    // The teaser row is the only one levels can make inert. Money waiting has nothing to do with the
    // ladder, and a row that went quiet because of an unrelated switch would read as a fault.
    it('should leave the money switch live', () => {
        expect(rows.find(row => row.setting === 'money')?.inEffect).toBe(true);
    });

    it('should say the teaser switch would change nothing today', () => {
        expect(rows.find(row => row.setting === 'comingSoon')?.inEffect).toBe(false);
    });

    it('should still report the teaser choice she actually made', () => {
        expect(rows.find(row => row.setting === 'comingSoon')?.on).toBe(true);
    });

    it('should leave the switch she just used live', () => {
        expect(rows.find(row => row.setting === 'levels')?.inEffect).toBe(true);
    });
});
