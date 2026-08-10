import { describe, expect, it } from 'vitest';

import { runsOnDate, runsOnWeekday } from '../../anchorState';

/*
 * `Routine.days` crosses the wire as a number because a `[Flags]` enum cannot round-trip through
 * `Cratis.Json.EnumConverter`. The combination that broke it was Tuesday | Thursday — 10, which
 * nobody declared — so that is the one specced here, alongside the named combinations that kept
 * passing while the mask was broken and hid the defect.
 */
const tuesday = 1 << 1;
const thursday = 1 << 3;
const schoolDays = 0b0001_1111;
const weekend = (1 << 5) | (1 << 6);

/** `Date.prototype.getDay()` numbering: Sunday is zero. */
const sunday = 0;
const monday = 1;
const tuesdayIndex = 2;
const wednesday = 3;
const thursdayIndex = 4;
const saturday = 6;

describe('when reading the days a routine runs on and it runs on two days nobody named', () => {
    const twoMornings = tuesday | thursday;

    it('should run on the first of them', () => {
        expect(runsOnWeekday(twoMornings, tuesdayIndex)).toBe(true);
    });

    it('should run on the second of them', () => {
        expect(runsOnWeekday(twoMornings, thursdayIndex)).toBe(true);
    });

    it('should not run on the day between them', () => {
        expect(runsOnWeekday(twoMornings, wednesday)).toBe(false);
    });

    it('should put Sunday on the last bit rather than the first', () => {
        expect(runsOnWeekday(weekend, sunday)).toBe(true);
        expect(runsOnWeekday(schoolDays, sunday)).toBe(false);
    });

    it('should read a mask covering the school week', () => {
        expect(runsOnWeekday(schoolDays, monday)).toBe(true);
        expect(runsOnWeekday(schoolDays, saturday)).toBe(false);
    });

    it('should say no to every day when nothing was picked', () => {
        expect([sunday, monday, tuesdayIndex, wednesday, thursdayIndex, saturday]
            .map(day => runsOnWeekday(0, day))).toEqual([false, false, false, false, false, false]);
    });

    it('should refuse a weekday number that is not one', () => {
        expect(runsOnWeekday(schoolDays, 7)).toBe(false);
        expect(runsOnWeekday(schoolDays, -1)).toBe(false);
    });

    it('should read a date the same way it reads its weekday', () => {
        // 2026-08-11 is a Tuesday.
        expect(runsOnDate(twoMornings, new Date(2026, 7, 11))).toBe(true);
        // 2026-08-12 is a Wednesday.
        expect(runsOnDate(twoMornings, new Date(2026, 7, 12))).toBe(false);
    });
});
