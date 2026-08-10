import { describe, expect, it } from 'vitest';

import { focusedDayKeyOf } from '../../weekFocusState';
import { aWeek, dayOf } from '../given/days';

/*
 * Somebody standing at the tablet asked for Thursday. That has to beat today, or the strip is
 * decoration: every re-render would walk them back to the day the app preferred, and the other six
 * days of the week would be unreachable.
 */
describe('when choosing which day the week opens on and somebody tapped a day in the strip', () => {
    const week = aWeek(1);

    it('should open on the day that was asked for, not on today', () => {
        expect(focusedDayKeyOf(week, dayOf(3))).toBe(dayOf(3));
    });

    it('should let today be asked for like any other day', () => {
        expect(focusedDayKeyOf(week, dayOf(1))).toBe(dayOf(1));
    });

    it('should fall back to today once paging has left the chosen day behind', () => {
        // The arrows keep the chosen key and replace all seven days. Without the membership check
        // the week would open on a day it no longer holds, and the screen below would be empty.
        expect(focusedDayKeyOf(week, '2026-09-17')).toBe(dayOf(1));
    });

    it('should fall back to the Monday when the week it paged to holds no today either', () => {
        expect(focusedDayKeyOf(aWeek(), '2026-09-17')).toBe(dayOf(0));
    });
});
