import { describe, expect, it } from 'vitest';

import { isUnchanged, type MoveDraft } from '../../rescheduleEventState';

const opened: MoveDraft = { day: '2026-08-11', startsAt: '14:30', endsAt: '15:00' };

describe('when deciding whether it actually moved and nothing was touched', () => {
    /*
     * The server would take this perfectly happily and append an EventRescheduled whose From and To
     * are the same day — and the entry's own screen would then grow a "Moved from Tuesday" line
     * about a move that never happened. CALENDAR.md §2 keeps the old day precisely because a move is
     * a change a family notices; writing no-ops into that log is how the surface fills with noise
     * until nobody reads it.
     */
    it('should report that nothing changed', () => {
        expect(isUnchanged({ ...opened }, opened)).toBe(true);
    });

    it('should not be fooled by whitespace typed around a value', () => {
        expect(isUnchanged({ ...opened, startsAt: ' 14:30 ' }, opened)).toBe(true);
    });
});

describe('when deciding whether it actually moved and one field changed', () => {
    it('should notice a different day', () => {
        expect(isUnchanged({ ...opened, day: '2026-08-18' }, opened)).toBe(false);
    });

    it('should notice a different start', () => {
        expect(isUnchanged({ ...opened, startsAt: '15:00' }, opened)).toBe(false);
    });

    it('should notice a different end', () => {
        expect(isUnchanged({ ...opened, endsAt: '16:00' }, opened)).toBe(false);
    });

    /*
     * Clearing both times is a real move: it turns a timed entry into an all-day one, which is
     * exactly the change somebody makes when a fixed appointment becomes "some time that day".
     */
    it('should treat dropping the times as a move rather than as nothing', () => {
        expect(isUnchanged({ ...opened, startsAt: '', endsAt: '' }, opened)).toBe(false);
    });
});
