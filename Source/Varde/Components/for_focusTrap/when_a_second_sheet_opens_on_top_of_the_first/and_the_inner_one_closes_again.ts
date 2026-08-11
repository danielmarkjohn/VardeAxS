import { afterEach, describe, expect, it } from 'vitest';

import { isTopmostPanel, openPanelCount, popPanel, pushPanel, topmostPanel } from '../../focusTrap';
import { aPanelOfButtons, clearPanels } from '../given/panels';

/*
 * Two layers is where a per-sheet flag stops working, and all three failures below are silent.
 * Escape answered by both layers closes a form the member only meant to back out of; a scroll lock
 * released by the inner layer unlocks the page under the outer one; a scroll lock released by
 * whichever layer *saved* it leaves the page unscrollable for good if the two close out of order.
 */
describe('when a second sheet opens on top of the first and the inner one closes again', () => {
    afterEach(clearPanels);

    it('should let only the layer on top answer a key', () => {
        const outer = aPanelOfButtons(2);
        const inner = aPanelOfButtons(2);

        pushPanel(outer);
        expect(isTopmostPanel(outer)).toBe(true);

        pushPanel(inner);
        expect(isTopmostPanel(inner)).toBe(true);
        expect(isTopmostPanel(outer)).toBe(false);

        popPanel(inner);
        popPanel(outer);
    });

    it('should give the top back to the outer sheet when the inner one goes', () => {
        const outer = aPanelOfButtons(2);
        const inner = aPanelOfButtons(2);

        pushPanel(outer);
        pushPanel(inner);
        popPanel(inner);

        expect(topmostPanel()).toBe(outer);
        expect(openPanelCount()).toBe(1);

        popPanel(outer);
        expect(topmostPanel()).toBeUndefined();
    });

    it('should keep the page locked until the last layer closes', () => {
        const outer = aPanelOfButtons(2);
        const inner = aPanelOfButtons(2);

        pushPanel(outer);
        expect(document.body.style.overflow).toBe('hidden');

        pushPanel(inner);
        popPanel(inner);
        expect(document.body.style.overflow).toBe('hidden');

        popPanel(outer);
        expect(document.body.style.overflow).toBe('');
    });

    it('should give the page back the scroll it had, whichever order the layers close in', () => {
        document.body.style.overflow = 'scroll';
        const outer = aPanelOfButtons(2);
        const inner = aPanelOfButtons(2);

        pushPanel(outer);
        pushPanel(inner);

        // Outer first: React unmounts a parent's children with it, so this ordering is reachable.
        popPanel(outer);
        expect(document.body.style.overflow).toBe('hidden');

        popPanel(inner);
        expect(document.body.style.overflow).toBe('scroll');
    });

    it('should ignore a layer pushed twice, and a layer popped that was never open', () => {
        const only = aPanelOfButtons(2);
        const never = aPanelOfButtons(2);

        pushPanel(only);
        pushPanel(only);
        expect(openPanelCount()).toBe(1);

        popPanel(never);
        expect(openPanelCount()).toBe(1);

        popPanel(only);
        expect(openPanelCount()).toBe(0);
    });
});
