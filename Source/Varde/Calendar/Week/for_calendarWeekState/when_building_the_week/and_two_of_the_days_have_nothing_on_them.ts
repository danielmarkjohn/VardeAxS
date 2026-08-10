import { describe, expect, it } from 'vitest';

import { anEvent } from '../../../Agenda/for_agendaState/given/days';
import { buildWeek, isCurrentWeek, weekAnchorFor } from '../../calendarWeekState';

/** Monday 10 August 2026 through Sunday the 16th. */
const aWeek = () => ({
    from: { year: 2026, month: 8, day: 10 },
    to: { year: 2026, month: 8, day: 16 },
    days: [10, 11, 12, 13, 14, 15, 16].map(day => ({
        date: { year: 2026, month: 8, day },
        isToday: day === 12,
        // Thursday and Friday are free, and the whole point of the grid is that a household can see
        // that at a glance.
        events: day === 13 || day === 14 ? [] : [anEvent()],
    })),
});

describe('when building the week and two of the days have nothing on them', () => {
    const days = buildWeek(aWeek());

    it('should draw all seven columns, so the free Thursday is visible', () => {
        expect(days).toHaveLength(7);
        expect(days.map(day => day.date?.day)).toEqual([10, 11, 12, 13, 14, 15, 16]);
    });

    it('should mark the empty columns as bare rather than dropping them', () => {
        expect(days.filter(day => day.isBare).map(day => day.date?.day)).toEqual([13, 14]);
    });

    it('should take today from the flag the household clock set, not from the browser', () => {
        expect(days.filter(day => day.isToday).map(day => day.date?.day)).toEqual([12]);
    });

    it('should say the week on screen is the one the household is living in', () => {
        expect(isCurrentWeek(days)).toBe(true);
    });
});

describe('when building the week and the household is looking at some other week', () => {
    const days = buildWeek({
        from: { year: 2026, month: 9, day: 7 },
        days: [{ date: { year: 2026, month: 9, day: 7 }, isToday: false, events: [] }],
    });

    it('should not claim it is the current week', () => {
        expect(isCurrentWeek(days)).toBe(false);
    });
});

describe('when building the week and the query has not answered yet', () => {
    it('should hand back no columns rather than throwing', () => {
        expect(buildWeek(undefined)).toEqual([]);
        expect(buildWeek({})).toEqual([]);
    });
});

describe('when paging from the week on screen', () => {
    const week = aWeek();
    const days = buildWeek(week);

    it('should ask about a day seven on for the week after', () => {
        expect(weekAnchorFor(week, days, 1)).toEqual({ year: 2026, month: 8, day: 17 });
    });

    it('should ask about a day seven back for the week before', () => {
        expect(weekAnchorFor(week, days, -1)).toEqual({ year: 2026, month: 8, day: 3 });
    });

    it('should page from the first column when the week never said where it started', () => {
        expect(weekAnchorFor({ days: week.days }, days, 1)).toEqual({
            year: 2026,
            month: 8,
            day: 17,
        });
    });

    it('should have nowhere to page to when there is no week at all', () => {
        expect(weekAnchorFor(undefined, [], 1)).toBeUndefined();
    });
});
