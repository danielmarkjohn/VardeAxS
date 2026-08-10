import { describe, expect, it } from 'vitest';

import { formatDayAndMonth, toDateParts } from '../../kitchenDates';

/*
 * The backend never sends `null`. An unset `DateOnly` is C# `DateOnly.MinValue` — year 1 — and
 * `RememberedDish.lastMadeOn` is exactly that for a dish that has never been made. Printed as it
 * arrives, it tells a household it last had julekake two thousand years ago.
 *
 * The tolerance for a raw `'YYYY-MM-DD'` string is not defensive noise: whether a value arrives as a
 * deserialized `DateOnly` or as the string it was on the wire depends on which path it took, and the
 * one thing a meal calendar must not do is throw on the tablet in the kitchen.
 */
describe('when reading a day off the wire and it is the unset sentinel', () => {
    it('should refuse to read the year-one sentinel as a day', () => {
        expect(toDateParts({ year: 1, month: 1, day: 1 })).toBeUndefined();
    });

    it('should refuse it in string form too', () => {
        expect(toDateParts('0001-01-01')).toBeUndefined();
    });

    it('should print nothing at all rather than a date', () => {
        expect(formatDayAndMonth({ year: 1, month: 1, day: 1 }, 'no')).toBe('');
    });

    it('should read a real day, whichever form it arrives in', () => {
        expect(toDateParts({ year: 2026, month: 8, day: 10 })).toEqual({
            year: 2026,
            month: 8,
            day: 10,
        });
        expect(toDateParts('2026-08-10')).toEqual({ year: 2026, month: 8, day: 10 });
    });

    it('should treat a missing field and an unreadable one alike', () => {
        expect(toDateParts(undefined)).toBeUndefined();
        expect(toDateParts('not a date')).toBeUndefined();
    });
});
