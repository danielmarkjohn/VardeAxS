import { describe, expect, it } from 'vitest';

import { periodRows } from '../../periodsPanelState';
import { aPeriod, on, today } from '../given/register';

/*
 * Both ends are inclusive, the same reading `Periods.Covers` takes on the server. The two boundaries
 * are worth pinning separately because they fail in opposite directions and neither is visible:
 * an exclusive end moves a period out of "on now" on its own last day, and an exclusive start leaves
 * it reading "coming up" on the morning it began.
 */
describe('when listing what the household has declared and a period is on its first or last day', () => {
    it('should read as running on its first day', () => {
        const starting = aPeriod({ from: today, until: on(2026, 4, 9) });

        expect(periodRows([starting], today)[0].standing).toBe('now');
    });

    it('should still read as running on its last day', () => {
        const ending = aPeriod({ from: on(2026, 3, 28), until: today });

        expect(periodRows([ending], today)[0].standing).toBe('now');
    });

    it('should keep a one-day period on the table on the day itself', () => {
        // A planleggingsdag: From == Until, and perfectly ordinary.
        const planningDay = aPeriod({ name: 'Planleggingsdag', from: today, until: today });

        expect(periodRows([planningDay], today).map(row => row.name)).toEqual(['Planleggingsdag']);
    });

    it('should drop a period that ended yesterday', () => {
        const yesterday = aPeriod({ from: on(2026, 3, 28), until: on(2026, 4, 1) });

        expect(periodRows([yesterday], today)).toEqual([]);
    });
});
