import { describe, expect, it } from 'vitest';

import { focusedDayKeyOf, focusedDayOf } from '../../weekFocusState';
import { aWeek, dayOf } from '../given/days';

/*
 * The ordinary case, and the one the kitchen wall is for: the week on screen holds today, nobody has
 * tapped anything, and the day being lived in is the one worth the width.
 */
describe('when choosing which day the week opens on and the household is living in it', () => {
    const week = aWeek(3);

    it('should open on today rather than on the Monday', () => {
        expect(focusedDayKeyOf(week, undefined)).toBe(dayOf(3));
    });

    it('should hand back the day itself, not just its key', () => {
        expect(focusedDayOf(week, undefined)).toEqual({ key: dayOf(3), isToday: true });
    });

    it('should still open on today when it is the Sunday at the end', () => {
        expect(focusedDayKeyOf(aWeek(6), undefined)).toBe(dayOf(6));
    });
});
