import { afterEach, describe, expect, it } from 'vitest';

import { canRestoreFocus } from '../../focusTrap';
import { aControlOnThePage, clearPanels } from '../given/panels';

/*
 * Closing a sheet has to put focus back where it came from, and the failure is quiet in both
 * directions: focusing a detached element does nothing at all and leaves focus on `<body>`, which
 * is the defect the trap exists to remove, while giving up too early strands a keyboard member at
 * the top of the page after every single sheet.
 */
describe('when a sheet hands focus back and the control that opened it may have gone', () => {
    afterEach(clearPanels);

    it('should hand it back to a control that is still on the page', () => {
        expect(canRestoreFocus(aControlOnThePage('set-pin'))).toBe(true);
    });

    it('should refuse a control the page has re-rendered away underneath it', () => {
        const opener = aControlOnThePage('set-pin');
        opener.remove();

        expect(canRestoreFocus(opener)).toBe(false);
    });

    it('should refuse a control that has since been disabled', () => {
        const opener = aControlOnThePage('set-pin');
        opener.disabled = true;

        expect(canRestoreFocus(opener)).toBe(false);
    });

    it('should refuse a control the platform says is not being displayed', () => {
        // See `when_reading_what_a_sheet_can_tab_to` for why the answer is stood in for rather
        // than written as a style: jsdom has no layout and calls everything visible.
        const opener = aControlOnThePage('set-pin');
        opener.checkVisibility = () => false;

        expect(canRestoreFocus(opener)).toBe(false);
    });

    it('should refuse nothing at all', () => {
        expect(canRestoreFocus(undefined)).toBe(false);
    });
});
