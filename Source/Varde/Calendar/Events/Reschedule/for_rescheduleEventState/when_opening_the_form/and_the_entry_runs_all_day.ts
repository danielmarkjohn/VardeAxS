import { describe, expect, it } from 'vitest';

import { moveDraftFrom, toMoveValues } from '../../rescheduleEventState';

describe('when opening the form and the entry runs all day', () => {
    const draft = moveDraftFrom({
        date: { year: 2026, month: 12, day: 24 },
        time: { kind: 'all-day' },
    });

    it('should stand on the entry own day', () => {
        expect(draft.day).toBe('2026-12-24');
    });

    /*
     * Both boxes empty, never the midnight sentinel written out. TimeOfDay.NotSet is 00:00, so
     * pre-filling the control with it would show a household "00:00" and read as a real appointment
     * in the middle of the night — and the moment they left it alone, the entry would stop being an
     * all-day one on the way back.
     */
    it('should show no start rather than the midnight sentinel', () => {
        expect(draft.startsAt).toBe('');
    });

    it('should show no end rather than the midnight sentinel', () => {
        expect(draft.endsAt).toBe('');
    });

    it('should still be an all-day entry when it goes back untouched', () => {
        const values = toMoveValues(draft);
        expect(values.startsAt).toBeUndefined();
        expect(values.endsAt).toBeUndefined();
    });
});
