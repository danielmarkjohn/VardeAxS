import { describe, expect, it } from 'vitest';

import { lookChoices, presentationOf } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * Two failure directions, and they are answered differently on purpose.
 *
 * An unrecognised CELEBRATION tier means "this record has not really answered" — it is the probe
 * `hasResolved` uses — so it takes the whole presentation down with it. An unrecognised LOOK does
 * not: by the time a look is being read, the question of whether the record answered is settled, and
 * a look this build has never heard of is a record written by a newer build on a device that has not
 * reloaded. Painting the base accent is right there; refusing would blank a member's app over a
 * decoration.
 */
describe('when choosing which colours the app is drawn in and the record names a look this build does not know', () => {
    it('should fall back to the base accent rather than refusing the whole presentation', () => {
        const presentation = presentationOf(preferences({ look: 99 }));
        expect(presentation?.look).toBe('blueberry');
    });

    it('should still answer everything else the record carried', () => {
        const presentation = presentationOf(preferences({ look: 99 }));
        expect(presentation?.celebration).toBe('still');
        expect(presentation?.reduceMotion).toBe(true);
    });

    /*
     * The unset sentinel never reaches a browser — the server normalises it away in
     * `MemberPreferences.Look` before the query answers — but if that ever stopped being true, this
     * says what should happen rather than leaving it to whatever a lookup miss does.
     */
    it('should treat the unset sentinel the same way', () => {
        expect(presentationOf(preferences({ look: 0 }))?.look).toBe('blueberry');
    });

    /*
     * ⛔ Four, and all four always on offer. None is earned, none expires, none is seasonal and none
     * is visible-but-locked — a locked look a child can see and cannot have is a visible ranking,
     * which D3 refuses. The backend has the hard guard (`for_Look/`); this is the reminder on the
     * screen side, where somebody would add a fifth "unlockable" entry.
     */
    it('should offer every look to everybody', () => {
        expect(lookChoices).toEqual(['blueberry', 'rose', 'fjord', 'sand']);
    });
});
