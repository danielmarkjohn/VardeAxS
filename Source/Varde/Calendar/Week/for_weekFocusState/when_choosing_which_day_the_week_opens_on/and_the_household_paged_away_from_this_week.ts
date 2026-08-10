import { describe, expect, it } from 'vitest';

import { focusedDayKeyOf, focusedDayOf } from '../../weekFocusState';
import { aWeek, dayOf } from '../given/days';

/*
 * A week the arrows reached. None of its seven days is today, so there is nothing to prefer, and the
 * Monday is the honest anchor — the same Monday `Balance.StartOfWeek` anchored on server-side, which
 * is what keeps the family week and the meal week lined up.
 */
describe('when choosing which day the week opens on and the household paged away from this week', () => {
    const week = aWeek();

    it('should open on the Monday', () => {
        expect(focusedDayKeyOf(week, undefined)).toBe(dayOf(0));
    });

    it('should hand back the Monday itself', () => {
        expect(focusedDayOf(week, undefined)).toEqual({ key: dayOf(0), isToday: false });
    });
});
