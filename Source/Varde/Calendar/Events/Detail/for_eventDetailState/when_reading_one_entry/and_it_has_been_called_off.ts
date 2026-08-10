import { describe, expect, it } from 'vitest';

import { Weekdays } from '../../../../../Chores/Weekdays';
import { buildEventDetail, buildMoves } from '../../eventDetailState';

const anEntry = (overrides = {}) => ({
    id: '22222222-2222-2222-2222-222222222222',
    title: 'Tannlege',
    notes: '',
    on: { year: 2026, month: 8, day: 11 },
    startsAt: { hour: 14, minute: 30 },
    endsAt: { hour: 15, minute: 0 },
    kind: 1,
    location: 'Tannlegen',
    owner: '00000000-0000-0000-0000-000000000000',
    repeatsOn: 0,
    repeatsEvery: 1,
    repeatsUntil: { year: 9999, month: 12, day: 31 },
    isCancelled: false,
    ...overrides,
});

describe('when reading one entry and it has been called off', () => {
    const detail = buildEventDetail(anEntry({ isCancelled: true }));

    it('should say so', () => {
        expect(detail.isCancelled).toBe(true);
    });

    /*
     * There is no uncancel and no delete, by design — a household that learns the dentist is back
     * on schedules it again, because the surgery gave them a new slot. Offering "move it" on an
     * entry the server will refuse to move is offering a control that cannot work.
     */
    it('should take the move and cancel controls away, because both are refused now', () => {
        expect(detail.canChange).toBe(false);
    });

    it('should still be an entry, so the day it left behind still makes sense', () => {
        expect(detail.exists).toBe(true);
        expect(detail.title).toBe('Tannlege');
    });
});

describe('when reading one entry and it is still on', () => {
    const detail = buildEventDetail(anEntry());

    it('should offer the move and cancel controls without asking who is looking', () => {
        expect(detail.canChange).toBe(true);
    });

    it('should read the day and the times off the entry', () => {
        expect(detail.date).toEqual({ year: 2026, month: 8, day: 11 });
        expect(detail.time).toEqual({
            kind: 'range',
            start: { hour: '14', minute: '30' },
            end: { hour: '15', minute: '00' },
        });
    });
});

describe('when reading one entry and it carries no clock time at all', () => {
    const detail = buildEventDetail(
        anEntry({ startsAt: { hour: 0, minute: 0 }, endsAt: { hour: 0, minute: 0 } })
    );

    it('should read both unset times as an all-day entry', () => {
        expect(detail.time).toEqual({ kind: 'all-day' });
    });
});

describe('when reading one entry and it comes back every other week', () => {
    const detail = buildEventDetail(
        anEntry({ repeatsOn: Weekdays.tuesday, repeatsEvery: 2 })
    );

    it('should say it repeats', () => {
        expect(detail.repeats).toBe(true);
    });

    it('should hand the whole rule through, because Recur replaces it whole and never a delta', () => {
        expect(detail.repeatsOn).toBe(Weekdays.tuesday);
        expect(detail.repeatsEvery).toBe(2);
    });
});

describe('when reading one entry and it does not come back', () => {
    it('should not claim a repeat from an interval of one with no days', () => {
        expect(buildEventDetail(anEntry({ repeatsOn: 0, repeatsEvery: 1 })).repeats).toBe(false);
    });

    it('should still count an interval alone as a repeat, on the entry\'s own weekday', () => {
        expect(buildEventDetail(anEntry({ repeatsOn: 0, repeatsEvery: 2 })).repeats).toBe(true);
    });
});

describe('when reading one entry and the URL named something that is not there', () => {
    /*
     * The snapshot query's `defaultValue` is `{}`, so `data` is truthy from the first render. Keying
     * "exists" on the id is what stops a bookmark to a deleted entry rendering as a real, blank one.
     */
    it('should not mistake an empty answer for a blank entry', () => {
        expect(buildEventDetail({}).exists).toBe(false);
    });

    it('should not mistake the unset id for a real one', () => {
        expect(
            buildEventDetail(anEntry({ id: '00000000-0000-0000-0000-000000000000' })).exists
        ).toBe(false);
    });

    it('should survive no answer at all', () => {
        expect(buildEventDetail(undefined).exists).toBe(false);
    });
});

describe('when reading what has moved about an entry', () => {
    const moves = buildMoves({
        moves: [
            {
                rescheduleId: '33333333-3333-3333-3333-333333333333',
                from: { year: 2026, month: 8, day: 6 },
                to: { year: 2026, month: 8, day: 11 },
            },
            {
                rescheduleId: '44444444-4444-4444-4444-444444444444',
                from: { year: 1, month: 1, day: 1 },
                to: { year: 2026, month: 8, day: 13 },
            },
        ],
    });

    it('should keep a move whose two ends both arrived', () => {
        expect(moves).toHaveLength(1);
        expect(moves[0].from).toEqual({ year: 2026, month: 8, day: 6 });
        expect(moves[0].to).toEqual({ year: 2026, month: 8, day: 11 });
    });

    it('should drop a half-readable move rather than drawing "moved from nothing"', () => {
        expect(moves.map(move => move.to.day)).not.toContain(13);
    });

    it('should have nothing to show for an entry that has never moved', () => {
        expect(buildMoves({ moves: [] })).toEqual([]);
        expect(buildMoves(undefined)).toEqual([]);
    });
});
