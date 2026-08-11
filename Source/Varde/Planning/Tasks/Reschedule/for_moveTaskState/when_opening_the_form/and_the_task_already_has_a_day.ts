import { describe, expect, it } from 'vitest';

import { openingDayFor } from '../../moveTaskState';

/*
 * ⚠ The box opens on the task's own day, never blank — and the day it opens on has to be the day the
 * household is looking at on the card.
 *
 * The interesting case is the one that cannot be seen by reading: a `Date` built from parts and read
 * back through `toISOString` is in UTC, so anywhere east of Greenwich the box would open on the day
 * before for the whole morning. One day out is not a bug anybody reports; it is a bug everybody
 * works around. `openingDayFor` never builds a `Date`, and these assertions are what says so.
 */
describe('when opening the form and the task already has a day', () => {
    it('should open on the day the task is wanted by', () => {
        expect(openingDayFor({ year: 2026, month: 3, day: 20 })).toBe('2026-03-20');
    });

    it('should pad a single-digit month and day, which is what a date input requires', () => {
        expect(openingDayFor({ year: 2026, month: 3, day: 4 })).toBe('2026-03-04');
    });

    it('should read a day that arrived as a string just as well as one that arrived as parts', () => {
        expect(openingDayFor('2026-12-31')).toBe('2026-12-31');
    });

    it('should open empty on a task nobody dated rather than on the year 1', () => {
        expect(openingDayFor({ year: 1, month: 1, day: 1 })).toBe('');
        expect(openingDayFor('0001-01-01')).toBe('');
        expect(openingDayFor(undefined)).toBe('');
    });
});
