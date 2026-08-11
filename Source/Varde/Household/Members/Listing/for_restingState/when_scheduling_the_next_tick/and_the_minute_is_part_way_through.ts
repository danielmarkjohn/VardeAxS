import { describe, expect, it } from 'vitest';

import { msUntilNextMinute } from '../../restingState';

describe('when scheduling the next tick and the minute is part way through', () => {
    it('should wait only for the rest of this minute', () => {
        expect(msUntilNextMinute(new Date(2026, 7, 11, 21, 47, 13))).toBe(47_000);
    });

    it('should count the milliseconds too, so the digits change when the minute does', () => {
        expect(msUntilNextMinute(new Date(2026, 7, 11, 21, 47, 13, 250))).toBe(46_750);
    });

    it('should wait a whole minute when it is standing exactly on the boundary', () => {
        // Zero here would put the page into a timer loop at the top of every minute — the callback
        // reschedules itself from the moment it just read, and that moment is the boundary again.
        expect(msUntilNextMinute(new Date(2026, 7, 11, 21, 47, 0, 0))).toBe(60_000);
    });

    it('should never ask for a wait outside one minute, at any moment in the minute', () => {
        const waits = [0, 1, 59, 250, 999, 30_000].map(ms =>
            msUntilNextMinute(new Date(2026, 7, 11, 21, 47, Math.floor(ms / 1000), ms % 1000))
        );

        expect(waits.every(wait => wait > 0 && wait <= 60_000)).toBe(true);
    });

    it('should hand back a single millisecond rather than skipping the minute it is about to show', () => {
        // A timer that fires a hair early reschedules for the remainder and shows the minute on
        // time. Rounding that remainder up to a full minute instead would skip a minute outright.
        expect(msUntilNextMinute(new Date(2026, 7, 11, 21, 47, 59, 999))).toBe(1);
    });
});
