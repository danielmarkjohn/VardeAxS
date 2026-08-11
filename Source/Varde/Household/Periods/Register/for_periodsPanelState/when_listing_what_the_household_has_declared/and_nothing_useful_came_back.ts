import { describe, expect, it } from 'vitest';

import { PeriodKind } from '../../../PeriodKind';
import { periodKindKey, periodRows } from '../../periodsPanelState';
import { aPeriod, today } from '../given/register';

/*
 * `Current`'s default value is an empty object, so `periods` is `undefined` on the first render of
 * the household screen — before any household has declared anything, and every time the screen is
 * opened afterwards. It is the commonest input this function sees.
 */
describe('when listing what the household has declared and nothing useful came back', () => {
    it('should draw no rows before the query has answered', () => {
        expect(periodRows(undefined, today)).toEqual([]);
    });

    it('should draw no rows for a register with nothing on it', () => {
        expect(periodRows([], today)).toEqual([]);
    });

    it('should drop a period whose dates cannot be read', () => {
        // A row for it would be a name with two blanks beside it and a button that withdraws
        // something the parent cannot identify.
        expect(periodRows([aPeriod({ from: undefined })], today)).toEqual([]);
        expect(periodRows([aPeriod({ until: 'not a day' })], today)).toEqual([]);
    });

    it('should name every kind it can, and fall back rather than blanking a row', () => {
        expect(periodKindKey(PeriodKind.ferie)).toBe('ferie');
        expect(periodKindKey(PeriodKind.borte)).toBe('away');
        expect(periodKindKey(PeriodKind.none)).toBe('none');
        expect(periodKindKey(undefined)).toBe('none');
    });
});
