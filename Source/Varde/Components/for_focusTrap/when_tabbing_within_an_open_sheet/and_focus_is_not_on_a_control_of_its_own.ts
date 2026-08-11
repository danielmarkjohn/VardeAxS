import { afterEach, describe, expect, it } from 'vitest';

import { focusOrigin, wrapIndex } from '../../focusTrap';
import {
    aControlOnThePage,
    aPanelOfButtons,
    anOverlayOutsideEverySheet,
    clearPanels,
} from '../given/panels';

/*
 * Focus is not always on one of the sheet's own controls, and the three places it can be instead
 * are three different things to do. Getting the third one wrong is what would break every `Select`
 * inside a sheet: PrimeReact renders the open list at `document.body`, so an option in it is
 * outside the panel, and a trap that pulls focus back on Tab makes the list impossible to use.
 */
describe('when tabbing within an open sheet and focus is not on a control of its own', () => {
    afterEach(clearPanels);

    it('should count the panel itself as inside the sheet', () => {
        const panel = aPanelOfButtons(2);

        expect(focusOrigin(panel, panel)).toBe('inside');
    });

    it('should count a control of the sheet as inside it', () => {
        const panel = aPanelOfButtons(2);

        expect(focusOrigin(panel, panel.children[1])).toBe('inside');
    });

    it('should count a document with nothing focused as nowhere', () => {
        const panel = aPanelOfButtons(2);

        expect(focusOrigin(panel, document.body)).toBe('nowhere');
        expect(focusOrigin(panel, document.documentElement)).toBe('nowhere');
        // `null` rather than `undefined` because that is what `document.activeElement` answers.
        expect(focusOrigin(panel, null)).toBe('nowhere');
    });

    it('should count an overlay rendered outside the sheet as elsewhere, and leave it alone', () => {
        const panel = aPanelOfButtons(2);

        expect(focusOrigin(panel, anOverlayOutsideEverySheet())).toBe('elsewhere');
    });

    it('should count the page behind as elsewhere too', () => {
        const panel = aPanelOfButtons(2);

        expect(focusOrigin(panel, aControlOnThePage('back-on-the-page'))).toBe('elsewhere');
    });

    it('should pull Tab onto the first control when focus has not landed on one', () => {
        expect(wrapIndex(3, -1, false)).toBe(0);
    });

    it('should pull Shift+Tab onto the last one, rather than off the top of the sheet', () => {
        expect(wrapIndex(3, -1, true)).toBe(2);
    });

    it('should have nothing to offer a sheet that holds no controls at all', () => {
        expect(wrapIndex(0, -1, false)).toBeUndefined();
        expect(wrapIndex(0, -1, true)).toBeUndefined();
    });
});
