import { describe, expect, it } from 'vitest';

import { readClock } from '../../restingState';

describe('when reading the clock and the hour or the minute is a single digit', () => {
    it('should pad the hour, so the glyph run never changes width', () => {
        // Without the pad the whole run shifts sideways at 10:00 and back at midnight — a small
        // movement in peripheral vision, twice a day, for years. `.home-tnum` handles the digits
        // being different widths; only the pad handles there being a different number of them.
        expect(readClock(new Date(2026, 7, 11, 7, 5), 'no').time).toBe('07:05');
    });

    it('should read midnight as zero rather than as twelve or twenty-four', () => {
        expect(readClock(new Date(2026, 7, 11, 0, 0), 'no').time).toBe('00:00');
    });

    it('should read one minute to midnight as still that day', () => {
        const reading = readClock(new Date(2026, 7, 11, 23, 59), 'no');

        expect(reading.time).toBe('23:59');
        expect(reading.machineDate).toBe('2026-08-11');
    });

    it('should turn the date over with the hour, not a moment after it', () => {
        const reading = readClock(new Date(2026, 7, 12, 0, 0), 'no');

        expect(reading.time).toBe('00:00');
        expect(reading.date).toBe('onsdag 12. august');
        expect(reading.machineDate).toBe('2026-08-12');
    });

    it('should pad the month and the day in the machine form', () => {
        expect(readClock(new Date(2026, 0, 3, 6, 30), 'no').machineDate).toBe('2026-01-03');
    });
});
