import { describe, expect, it } from 'vitest';

import { addDays, compareDays, isSameDay, startOfWeek } from '../../kitchenDates';

/*
 * Monday-anchored, to match `Balance.StartOfWeek` on the server. A week that started on Sunday in
 * the browser and on Monday in the read model would draw the calendar one column out of step with
 * the observations underneath it — and `getDay()` returns 0 for Sunday, which is exactly the
 * off-by-six that produces it.
 */
describe('when placing a day in its week and it is a Sunday', () => {
    // 9 August 2026 is a Sunday; the Monday it belongs to is the 3rd.
    const sunday = { year: 2026, month: 8, day: 9 };

    it('should anchor it on the Monday six days behind, not the one the day after', () => {
        expect(startOfWeek(sunday)).toEqual({ year: 2026, month: 8, day: 3 });
    });

    it('should leave a Monday where it is', () => {
        expect(startOfWeek({ year: 2026, month: 8, day: 3 })).toEqual({
            year: 2026,
            month: 8,
            day: 3,
        });
    });

    it('should put every day of that week on the same Monday', () => {
        for (let offset = 0; offset < 7; offset++) {
            const day = addDays({ year: 2026, month: 8, day: 3 }, offset);
            expect(startOfWeek(day)).toEqual({ year: 2026, month: 8, day: 3 });
        }
    });

    it('should cross a month boundary without losing the day', () => {
        expect(addDays({ year: 2026, month: 8, day: 31 }, 1)).toEqual({
            year: 2026,
            month: 9,
            day: 1,
        });
        expect(addDays({ year: 2026, month: 1, day: 1 }, -1)).toEqual({
            year: 2025,
            month: 12,
            day: 31,
        });
    });

    it('should order two days without going through a Date', () => {
        expect(compareDays({ year: 2026, month: 8, day: 3 }, sunday)).toBeLessThan(0);
        expect(compareDays(sunday, { year: 2026, month: 8, day: 3 })).toBeGreaterThan(0);
        expect(isSameDay(sunday, { year: 2026, month: 8, day: 9 })).toBe(true);
    });
});
