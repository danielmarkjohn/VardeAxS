import { describe, expect, it } from 'vitest';

import { gameSettingRows, hasResolved } from '../../memberPreferencesState';
import { preferences } from '../given/preferences';

/*
 * The generated query's `defaultValue` is `{}`, so the first render gets a record whose every field
 * is `undefined`. That matters beyond a blank panel: `Set` replaces the whole record, so a switch
 * tapped before the answer arrived would post `celebration: undefined` and be refused with
 * `Preferences_CelebrationMustBeChosen` — which reads, to the member, as the switch being broken.
 *
 * `celebration` is the honest probe because the resolver never returns `CelebrationLevel.None`.
 */
describe('when drawing the switches and the query has not answered yet', () => {
    it('should offer nothing to tap while the record is empty', () => {
        expect(gameSettingRows({} as never)).toEqual([]);
    });

    it('should offer nothing to tap while there is no record at all', () => {
        expect(gameSettingRows(undefined)).toEqual([]);
    });

    it('should not mistake an unanswered query for a member who chose nothing', () => {
        expect(hasResolved({} as never)).toBe(false);
        expect(hasResolved(preferences({ celebration: 0 }))).toBe(false);
    });

    it('should recognise a real answer', () => {
        expect(hasResolved(preferences())).toBe(true);
    });
});
