import { afterEach, describe, expect, it } from 'vitest';

import { focusablesWithin } from '../../focusTrap';
import { clearPanels } from '../given/panels';

/*
 * The ring is only as good as the list it is built from. Two of the exclusions below are the ones
 * that actually occur in Varde's sheets: a footer's primary action is `disabled` until the form is
 * answerable, and the panel itself carries `tabindex="-1"` so a screen reader can be sent to it
 * without it becoming a tab stop of its own.
 */
describe('when reading what a sheet can tab to and only some of it can take focus', () => {
    afterEach(clearPanels);

    const aPanelHolding = (markup: string): HTMLDivElement => {
        const panel = document.createElement('div');
        panel.tabIndex = -1;
        panel.innerHTML = markup;
        document.body.append(panel);
        return panel;
    };

    it('should take the controls a member can reach, in the order they are written', () => {
        const panel = aPanelHolding(`
            <button id='close'>x</button>
            <input id='title' type='text' />
            <textarea id='note'></textarea>
            <select id='kind'></select>
            <a id='help' href='#help'>help</a>
            <div id='grab' tabindex='0'></div>
        `);

        expect(focusablesWithin(panel).map(element => element.id)).toEqual([
            'close',
            'title',
            'note',
            'kind',
            'help',
            'grab',
        ]);
    });

    it('should leave out a control that is disabled', () => {
        const panel = aPanelHolding(`
            <button id='cancel'>cancel</button>
            <button id='save' disabled>save</button>
        `);

        expect(focusablesWithin(panel).map(element => element.id)).toEqual(['cancel']);
    });

    it('should leave out anything held out of the tab order', () => {
        const panel = aPanelHolding(`
            <button id='cancel'>cancel</button>
            <div id='scroller' tabindex='-1'></div>
            <a id='anchor'>no href</a>
            <input id='token' type='hidden' />
        `);

        expect(focusablesWithin(panel).map(element => element.id)).toEqual(['cancel']);
    });

    it('should leave out anything hidden from assistive technology', () => {
        const panel = aPanelHolding(`
            <button id='cancel'>cancel</button>
            <button id='decoration' aria-hidden='true'>x</button>
        `);

        expect(focusablesWithin(panel).map(element => element.id)).toEqual(['cancel']);
    });

    it('should leave out a control the platform says is not being displayed', () => {
        const panel = aPanelHolding(`
            <button id='cancel'>cancel</button>
            <button id='collapsed'>collapsed</button>
        `);

        /*
         * ⚠ Standing in for the browser's answer, rather than writing `display:none` and trusting
         * the suite to notice. jsdom has no layout engine and answers `checkVisibility()` true for
         * everything, `display:none` subtrees included — measured, not assumed: this spec first
         * wrote the style and passed the collapsed button straight through the filter. An assertion
         * on jsdom's own answer would therefore hold whether the filter existed or not, which is
         * the shape of spec that turns an unchecked branch into a checked-looking one.
         */
        const collapsed = panel.querySelector<HTMLButtonElement>('#collapsed');
        if (collapsed) collapsed.checkVisibility = () => false;

        expect(focusablesWithin(panel).map(element => element.id)).toEqual(['cancel']);
    });

    it('should not count the panel it is reading as one of its own tab stops', () => {
        const panel = aPanelHolding(`<button id='cancel'>cancel</button>`);

        expect(focusablesWithin(panel)).not.toContain(panel);
    });
});
