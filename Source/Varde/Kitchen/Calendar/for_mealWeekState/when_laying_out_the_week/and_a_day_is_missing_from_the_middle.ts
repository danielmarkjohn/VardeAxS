import { describe, expect, it } from 'vitest';

import { hasWeek, mealWeekDays } from '../../mealWeekState';
import { aDay, aPlannedEntry, aWeek, dayOf, monday } from '../given/week';

/*
 * The server composes seven days and always will. This is about the first render, where `KitchenWeek`
 * has `{}` for a default value and `days` is simply not there yet — and about the one failure that
 * would be invisible if the days were taken by index instead of matched on their date: Wednesday's
 * dinner sliding into Tuesday's column.
 */
describe('when laying out the week and a day is missing from the middle', () => {
    const today = dayOf(0);

    it('should still draw seven columns', () => {
        const week = aWeek([aDay(0), aDay(2, [aPlannedEntry('Lapskaus', 1)])]);
        expect(mealWeekDays(week, today)).toHaveLength(7);
    });

    it('should leave the dish on the day it names rather than sliding it up the week', () => {
        const week = aWeek([aDay(0), aDay(2, [aPlannedEntry('Lapskaus', 1)])]);
        const days = mealWeekDays(week, today);

        expect(days[1].planned).toEqual([]);
        expect(days[2].planned.map(entry => entry.name)).toEqual(['Lapskaus']);
    });

    it('should draw an anchored week that carries no days at all as seven empty ones', () => {
        const days = mealWeekDays({ from: monday, to: dayOf(6) }, today);

        expect(days).toHaveLength(7);
        expect(days.every(day => day.planned.length === 0 && day.made.length === 0)).toBe(true);
    });

    it('should draw nothing when there is no week to anchor on', () => {
        expect(mealWeekDays(undefined, today)).toEqual([]);
        expect(mealWeekDays({}, today)).toEqual([]);
    });

    it('should be able to say whether a week arrived at all', () => {
        expect(hasWeek(undefined)).toBe(false);
        expect(hasWeek({})).toBe(false);
        expect(hasWeek({ from: monday })).toBe(true);
    });
});
