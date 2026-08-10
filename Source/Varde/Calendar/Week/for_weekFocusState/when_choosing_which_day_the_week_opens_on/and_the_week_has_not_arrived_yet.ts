import { describe, expect, it } from 'vitest';

import { focusedDayKeyOf, focusedDayOf } from '../../weekFocusState';
import { dayOf } from '../given/days';

/*
 * The first render, before the query answers. Both weeks build their days off a `from` that is not
 * there yet, so an empty array is the normal state of this screen for a frame or two — not a crash,
 * and not something to draw an error about.
 */
describe('when choosing which day the week opens on and the week has not arrived yet', () => {
    it('should choose no day at all rather than inventing one', () => {
        expect(focusedDayKeyOf([], undefined)).toBeUndefined();
    });

    it('should choose no day even when one was tapped before the week emptied', () => {
        expect(focusedDayKeyOf([], dayOf(3))).toBeUndefined();
    });

    it('should hand back no day for the view to draw', () => {
        expect(focusedDayOf([], undefined)).toBeUndefined();
    });
});
