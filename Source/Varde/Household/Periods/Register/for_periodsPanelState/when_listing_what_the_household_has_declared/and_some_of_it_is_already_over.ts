import { describe, expect, it } from 'vitest';

import { periodRows } from '../../periodsPanelState';
import { aPeriod, on, today } from '../given/register';

/*
 * A period that has passed stays on the register for good: the fold that builds it is replayed from
 * the start of the log and cannot reach for a clock without making the same history reduce to a
 * different answer on a different day. So dropping the stale ones is the reader's job, and it is
 * done here.
 *
 * ⚠ Dropped, never counted. Nothing anywhere totals how many periods a household declared or how
 * many days it was away — those are numbers about a family's own choices.
 */
describe('when listing what the household has declared and some of it is already over', () => {
    const lastAutumn = aPeriod({ id: 'past', name: 'Høstferie', from: on(2025, 10, 3), until: on(2025, 10, 12) });
    const paske = aPeriod({ id: 'now', name: 'Påske', from: on(2026, 3, 30), until: on(2026, 4, 6) });
    const summer = aPeriod({ id: 'later', name: 'Sommerferie', from: on(2026, 6, 20), until: on(2026, 8, 17) });

    const rows = periodRows([summer, lastAutumn, paske], today);

    it('should leave out the one that has passed', () => {
        expect(rows.map(row => row.name)).toEqual(['Påske', 'Sommerferie']);
    });

    it('should put them in the order the year happens rather than the order they were declared', () => {
        expect(rows.map(row => row.id)).toEqual(['now', 'later']);
    });

    it('should mark the one covering today as running', () => {
        expect(rows[0].standing).toBe('now');
    });

    it('should mark the one still ahead as upcoming', () => {
        expect(rows[1].standing).toBe('upcoming');
    });
});
