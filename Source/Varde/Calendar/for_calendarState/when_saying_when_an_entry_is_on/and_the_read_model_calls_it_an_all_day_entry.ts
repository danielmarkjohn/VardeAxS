import { describe, expect, it } from 'vitest';

import { occurrenceTimeFor } from '../../calendarState';

describe('when saying when an entry is on and the read model calls it an all-day entry', () => {
    const midnight = { hour: 0, minute: 0 };

    it('should say all day when the flag is set, whatever the clock fields hold', () => {
        expect(occurrenceTimeFor({ isAllDay: true, startsAt: midnight, endsAt: midnight })).toEqual({
            kind: 'all-day',
        });
    });

    /*
     * The trap this module exists to close. `TimeOnly.MinValue` is the unset sentinel, so an all-day
     * entry and an entry that genuinely starts at midnight carry the same `startsAt` — and only the
     * server's flag can tell them apart. An implementation that inferred "all day" from the time
     * would pass every other spec in this file and be wrong about exactly one entry a year.
     */
    it('should say a midnight start is a real time when the flag is not set', () => {
        expect(occurrenceTimeFor({ isAllDay: false, startsAt: midnight, endsAt: midnight })).toEqual(
            { kind: 'at', start: { hour: '00', minute: '00' } }
        );
    });
});

describe('when saying when an entry is on and it has a start and an end', () => {
    it('should give both ends of the range, zero-padded', () => {
        expect(
            occurrenceTimeFor({
                isAllDay: false,
                startsAt: { hour: 9, minute: 5 },
                endsAt: { hour: 15, minute: 0 },
            })
        ).toEqual({ kind: 'range', start: { hour: '09', minute: '05' }, end: { hour: '15', minute: '00' } });
    });

    it('should read a wire-format time string as readily as a deserialized one', () => {
        expect(
            occurrenceTimeFor({ isAllDay: false, startsAt: '14:30:00', endsAt: '15:00:00' })
        ).toEqual({ kind: 'range', start: { hour: '14', minute: '30' }, end: { hour: '15', minute: '00' } });
    });
});

describe('when saying when an entry is on and it has no end', () => {
    it('should say it starts at a time rather than drawing a range of no length', () => {
        expect(
            occurrenceTimeFor({
                isAllDay: false,
                startsAt: { hour: 14, minute: 30 },
                endsAt: { hour: 14, minute: 30 },
            })
        ).toEqual({ kind: 'at', start: { hour: '14', minute: '30' } });
    });

    it('should fall back to all day when there is no readable start at all', () => {
        expect(
            occurrenceTimeFor({ isAllDay: false, startsAt: undefined, endsAt: undefined })
        ).toEqual({ kind: 'all-day' });
    });
});
