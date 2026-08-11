import { afterEach, describe, expect, it } from 'vitest';

import { focusablesWithin, wrapIndex } from '../../focusTrap';
import { aPanelOfButtons, clearPanels } from '../given/panels';

/*
 * The two keystrokes the trap exists for. Everything between them is left to the browser, which is
 * why `undefined` is an answer here rather than an omission.
 */
describe('when tabbing within an open sheet and focus is at an end of the ring', () => {
    afterEach(clearPanels);

    it('should bring Tab off the last control back to the first', () => {
        expect(wrapIndex(3, 2, false)).toBe(0);
    });

    it('should send Shift+Tab off the first control to the last', () => {
        expect(wrapIndex(3, 0, true)).toBe(2);
    });

    it('should leave the browser to move between the controls in the middle', () => {
        expect(wrapIndex(3, 1, false)).toBeUndefined();
        expect(wrapIndex(3, 1, true)).toBeUndefined();
    });

    it('should cycle a lone control onto itself rather than out of the sheet', () => {
        expect(wrapIndex(1, 0, false)).toBe(0);
        expect(wrapIndex(1, 0, true)).toBe(0);
    });

    it('should walk every control in order and come back where it started', () => {
        const ring = focusablesWithin(aPanelOfButtons(3));
        const visited: string[] = [];

        let at = -1;
        for (let step = 0; step < 4; step++) {
            at = wrapIndex(ring.length, at, false) ?? at + 1;
            visited.push(ring[at].textContent ?? '');
        }

        expect(visited).toEqual(['1', '2', '3', '1']);
    });

    it('should walk it backwards the same way', () => {
        const ring = focusablesWithin(aPanelOfButtons(3));
        const visited: string[] = [];

        let at = 0;
        for (let step = 0; step < 4; step++) {
            at = wrapIndex(ring.length, at, true) ?? at - 1;
            visited.push(ring[at].textContent ?? '');
        }

        expect(visited).toEqual(['3', '2', '1', '3']);
    });
});
