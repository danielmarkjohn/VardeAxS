import { describe, expect, it } from 'vitest';

import { localDayKey, millisecondsUntilNextDay } from '../dayBoundaryState';

describe('when the browser reaches the end of a day', () => {
    const beforeMidnight = new Date(2026, 5, 14, 23, 59, 30);
    const afterMidnight = new Date(2026, 5, 15, 0, 0, 1);

    it('gives the incoming day a different remount key', () => {
        expect(localDayKey(beforeMidnight)).toBe('2026-06-14');
        expect(localDayKey(afterMidnight)).toBe('2026-06-15');
    });

    it('schedules one timer for the remaining part of the day', () => {
        expect(millisecondsUntilNextDay(beforeMidnight)).toBe(30_000);
    });

    it('never returns a non-positive browser timer delay', () => {
        expect(millisecondsUntilNextDay(afterMidnight)).toBeGreaterThan(0);
    });
});
