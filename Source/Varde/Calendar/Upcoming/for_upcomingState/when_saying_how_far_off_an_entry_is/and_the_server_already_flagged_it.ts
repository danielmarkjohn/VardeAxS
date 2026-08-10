import { describe, expect, it } from 'vitest';

import { buildUpcoming, nearnessFor, type UpcomingEventLike } from '../../upcomingState';

const anUpcoming = (overrides: Partial<UpcomingEventLike> = {}): UpcomingEventLike => ({
    eventId: '55555555-5555-5555-5555-555555555555',
    title: 'Svømming',
    kind: 3,
    location: '',
    owner: '00000000-0000-0000-0000-000000000000',
    isAllDay: false,
    startsAt: { hour: 17, minute: 0 },
    endsAt: { hour: 18, minute: 0 },
    daysAway: 4,
    isToday: false,
    isTomorrow: false,
    isRepeat: false,
    ...overrides,
});

describe('when saying how far off an entry is and the server already flagged it', () => {
    /*
     * The flags win over the count, always. The household's clock decided what today means in its
     * own time zone and published both; re-deriving the words from the number would put a second
     * opinion beside the one the backend took care to give.
     */
    it('should say today when the server said today, whatever the count reads', () => {
        expect(nearnessFor(anUpcoming({ isToday: true, daysAway: 3 }))).toEqual({ kind: 'today' });
    });

    it('should say tomorrow when the server said tomorrow', () => {
        expect(nearnessFor(anUpcoming({ isTomorrow: true, daysAway: 9 }))).toEqual({
            kind: 'tomorrow',
        });
    });

    it('should prefer today over tomorrow if both somehow arrived set', () => {
        expect(nearnessFor(anUpcoming({ isToday: true, isTomorrow: true }))).toEqual({
            kind: 'today',
        });
    });
});

describe('when saying how far off an entry is and the server flagged nothing', () => {
    it('should fall back to the count of days', () => {
        expect(nearnessFor(anUpcoming({ daysAway: 4 }))).toEqual({ kind: 'days', days: 4 });
    });

    it('should not round a zero-day count up into today the server did not claim', () => {
        expect(nearnessFor(anUpcoming({ daysAway: 0 }))).toEqual({ kind: 'days', days: 0 });
    });

    it('should never report a negative number of days', () => {
        expect(nearnessFor(anUpcoming({ daysAway: -3 }))).toEqual({ kind: 'days', days: 0 });
    });
});

describe('when building the upcoming panel', () => {
    const rows = buildUpcoming([
        anUpcoming({ title: 'Tannlege', isToday: true }),
        anUpcoming({ title: 'Svømming', daysAway: 2 }),
    ]);

    it('should stay flat and in the order the server sent, never bucketed by day', () => {
        expect(rows.map(row => row.event.title)).toEqual(['Tannlege', 'Svømming']);
    });

    it('should resolve how far off each one is', () => {
        expect(rows.map(row => row.nearness.kind)).toEqual(['today', 'days']);
    });

    it('should hand back nothing rather than throwing before the query answers', () => {
        expect(buildUpcoming(undefined)).toEqual([]);
    });
});
