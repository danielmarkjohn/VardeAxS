import { describe, expect, it } from 'vitest';

import { affordancesFor, mealWeekDays, weekAway } from '../../mealWeekState';
import { anEmptyWeek, dayOf, monday } from '../given/week';

/*
 * ⚠ Affordances, not rules. `PlanValidator` rejects a day already past and `MakeValidator` rejects a
 * day that has not happened, both in the household's language, and those remain the only copies.
 * This decides what the UI *offers*, so a parent is not handed a control whose only outcome is a
 * refusal — and a refusal that happens anyway is rendered exactly as the server worded it.
 */
describe('when deciding what a day offers and it has already gone', () => {
    const days = mealWeekDays(anEmptyWeek(), dayOf(3));

    it('should not offer to plan something on a day that is over', () => {
        expect(affordancesFor(days[0]).canPlan).toBe(false);
    });

    it('should offer to write up what was actually had on it', () => {
        expect(affordancesFor(days[0]).canWriteUp).toBe(true);
    });

    it('should offer both on today itself', () => {
        expect(affordancesFor(days[3])).toEqual({ canPlan: true, canWriteUp: true });
    });

    it('should offer only planning on a day that has not happened', () => {
        expect(affordancesFor(days[5])).toEqual({ canPlan: true, canWriteUp: false });
    });

    it('should step a whole week at a time when paging', () => {
        expect(weekAway({ from: monday, to: dayOf(6) }, 1)).toEqual({
            year: 2026,
            month: 8,
            day: 10,
        });
        expect(weekAway({ from: monday, to: dayOf(6) }, -1)).toEqual({
            year: 2026,
            month: 7,
            day: 27,
        });
    });

    it('should have nowhere to page to before a week has arrived', () => {
        expect(weekAway(undefined, 1)).toBeUndefined();
    });
});
