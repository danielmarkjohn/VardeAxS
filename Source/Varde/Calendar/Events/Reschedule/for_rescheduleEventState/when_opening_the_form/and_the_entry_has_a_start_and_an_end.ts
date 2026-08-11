import { describe, expect, it } from 'vitest';

import { moveDraftFrom, type MovableLike } from '../../rescheduleEventState';

const anEntry = (overrides: Partial<MovableLike> = {}): MovableLike => ({
    date: { year: 2026, month: 8, day: 11 },
    time: {
        kind: 'range',
        start: { hour: '14', minute: '30' },
        end: { hour: '15', minute: '00' },
    },
    ...overrides,
});

describe('when opening the form and the entry has a start and an end', () => {
    const draft = moveDraftFrom(anEntry());

    /*
     * The whole reason the form is bearable. A move is the case where almost nothing has changed —
     * the surgery rang and offered Tuesday — and CALENDAR.md names manual entry as the failure point
     * of family calendars. Re-typing an appointment the household already owns is that tax.
     */
    it('should stand on the day the entry is already on', () => {
        expect(draft.day).toBe('2026-08-11');
    });

    it('should carry the start it already has', () => {
        expect(draft.startsAt).toBe('14:30');
    });

    it('should carry the end it already has', () => {
        expect(draft.endsAt).toBe('15:00');
    });
});

describe('when opening the form and the entry has a start but no end', () => {
    const draft = moveDraftFrom(
        anEntry({ time: { kind: 'at', start: { hour: '09', minute: '05' } } })
    );

    it('should carry the start', () => {
        expect(draft.startsAt).toBe('09:05');
    });

    it('should leave the end empty rather than inventing one', () => {
        expect(draft.endsAt).toBe('');
    });
});

describe('when opening the form and the query has not answered yet', () => {
    const draft = moveDraftFrom(anEntry({ date: undefined }));

    /*
     * An empty day rather than today's. Nothing in this module may ask the browser what day it is,
     * and a form that quietly proposed a date the household never chose would move the entry there
     * on the first tap of Save.
     */
    it('should leave the day empty rather than guessing one', () => {
        expect(draft.day).toBe('');
    });
});
