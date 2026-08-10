import { describe, expect, it } from 'vitest';

import { dayHeadingFor, isForever, shiftDays, toDateParts, weekdayKeyFor } from '../../calendarState';

describe('when reading a day off the wire and it is the backend\'s unset sentinel', () => {
    it('should read DateOnly.MinValue as no day at all', () => {
        expect(toDateParts({ year: 1, month: 1, day: 1 })).toBeUndefined();
    });

    it('should read a real day as itself', () => {
        expect(toDateParts({ year: 2026, month: 8, day: 11 })).toEqual({
            year: 2026,
            month: 8,
            day: 11,
        });
    });

    it('should read a wire-format string as readily as a deserialized day', () => {
        expect(toDateParts('2026-08-11')).toEqual({ year: 2026, month: 8, day: 11 });
    });

    it('should hand back nothing rather than throwing on something unreadable', () => {
        expect(toDateParts('not a day')).toBeUndefined();
        expect(toDateParts(undefined)).toBeUndefined();
    });
});

describe("when reading a recurrence's end date and it runs to the end of time", () => {
    it('should read DateOnly.MaxValue as no end', () => {
        expect(isForever({ year: 9999, month: 12, day: 31 })).toBe(true);
    });

    it('should read a real end date as an end', () => {
        expect(isForever({ year: 2026, month: 6, day: 19 })).toBe(false);
    });

    it('should treat a missing end date as no end', () => {
        expect(isForever(undefined)).toBe(true);
    });
});

describe('when working out which weekday a day falls on', () => {
    it('should count the week from Monday, the way the household plans it', () => {
        // 10 August 2026 is a Monday.
        expect(weekdayKeyFor({ year: 2026, month: 8, day: 10 })).toBe('monday');
        expect(weekdayKeyFor({ year: 2026, month: 8, day: 16 })).toBe('sunday');
    });

    it('should give a heading the weekday, the day number and the month as keys', () => {
        expect(dayHeadingFor({ year: 2026, month: 8, day: 11 })).toEqual({
            weekday: 'tuesday',
            day: 11,
            month: 'august',
        });
    });

    it('should give no heading for a day that is not there', () => {
        expect(dayHeadingFor({ year: 1, month: 1, day: 1 })).toBeUndefined();
    });
});

describe('when paging the week by a whole number of days', () => {
    it('should move forward a week', () => {
        expect(shiftDays({ year: 2026, month: 8, day: 10 }, 7)).toEqual({
            year: 2026,
            month: 8,
            day: 17,
        });
    });

    it('should carry across a month boundary rather than producing day 38', () => {
        expect(shiftDays({ year: 2026, month: 8, day: 31 }, 7)).toEqual({
            year: 2026,
            month: 9,
            day: 7,
        });
    });

    it('should carry backwards across a year boundary', () => {
        expect(shiftDays({ year: 2026, month: 1, day: 5 }, -7)).toEqual({
            year: 2025,
            month: 12,
            day: 29,
        });
    });

    it('should have nothing to move when there was no day', () => {
        expect(shiftDays(undefined, 7)).toBeUndefined();
    });
});
