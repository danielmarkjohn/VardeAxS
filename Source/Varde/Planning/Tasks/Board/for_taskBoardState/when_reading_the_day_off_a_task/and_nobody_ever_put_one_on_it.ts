import { describe, expect, it } from 'vitest';

import { formatDay, hasDueDate, toDateParts } from '../../taskBoardState';
import { aTask, noDay } from '../given/entries';

describe('when reading the day off a task and nobody ever put one on it', () => {
    it('should treat the unset sentinel as no day at all', () => {
        expect(toDateParts(noDay)).toBeUndefined();
    });

    it('should say a task with the sentinel on it has no day', () => {
        expect(hasDueDate(aTask({ due: noDay }))).toBe(false);
    });

    it('should say a task with nothing in the field has no day', () => {
        expect(hasDueDate(aTask({ due: undefined }))).toBe(false);
    });

    it('should say a task somebody dated does have one', () => {
        expect(hasDueDate(aTask({ due: { year: 2026, month: 8, day: 3 } }))).toBe(true);
    });

    it('should read a day the server sent as a plain string', () => {
        expect(toDateParts('2026-08-03')).toEqual({ year: 2026, month: 8, day: 3 });
    });

    it('should print nothing rather than a day two thousand years ago', () => {
        expect(formatDay(noDay, 'no')).toBe('');
        expect(formatDay(undefined, 'en')).toBe('');
    });

    it('should write a real day in the language being read', () => {
        expect(formatDay({ year: 2026, month: 8, day: 3 }, 'en')).toContain('3');
        expect(formatDay({ year: 2026, month: 8, day: 3 }, 'no')).toContain('3');
    });
});
