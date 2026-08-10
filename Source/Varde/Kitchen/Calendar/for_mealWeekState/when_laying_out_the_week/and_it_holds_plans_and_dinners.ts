import { describe, expect, it } from 'vitest';

import { mealWeekDays } from '../../mealWeekState';
import { aDay, aMadeEntry, aPlannedEntry, aWeek, dayOf, planId } from '../given/week';

/*
 * The split that the whole view rests on: planned and made are two lists, and nothing derives a
 * third from both. Before dinner the question is "what are we having"; after it, "what did we have".
 */
describe('when laying out the week and it holds plans and dinners', () => {
    const today = dayOf(2);

    const week = aWeek([
        aDay(0, [aPlannedEntry('Fiskegrateng', 1)], [aMadeEntry('Pølser i lompe', 2)]),
        aDay(1),
        aDay(2, [aPlannedEntry('Fårikål', 3)]),
        aDay(3),
        aDay(4),
        aDay(5),
        aDay(6),
    ]);

    const days = mealWeekDays(week, today);

    it('should draw all seven days, empty ones included', () => {
        expect(days).toHaveLength(7);
    });

    it('should keep what was intended apart from what was eaten', () => {
        expect(days[0].planned.map(entry => entry.name)).toEqual(['Fiskegrateng']);
        expect(days[0].made.map(entry => entry.name)).toEqual(['Pølser i lompe']);
    });

    it('should give a planned entry the plan behind it, so it can be moved or cleared', () => {
        expect(days[0].planned[0].planId).toBe(planId(1));
    });

    it('should give a made entry no plan at all, because there is nothing left to decide', () => {
        expect(days[0].made[0].planId).toBeUndefined();
    });

    it('should mark the day the household is actually in', () => {
        expect(days.map(day => day.isToday)).toEqual([false, false, true, false, false, false, false]);
    });

    it('should mark the days that have been and gone', () => {
        expect(days.map(day => day.isPast)).toEqual([true, true, false, false, false, false, false]);
    });

    it('should name every day it drew, including the ones with nothing on them', () => {
        expect(days[1].planned).toEqual([]);
        expect(days[1].made).toEqual([]);
        expect(days[1].date).toEqual(dayOf(1));
    });
});
