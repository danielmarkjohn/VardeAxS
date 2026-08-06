import { describe, expect, it } from 'vitest';

import {
    breakdownExplainsBalance,
    breakdownTotal,
    formatDay,
    toDateParts,
    totalOutstanding,
    type QueueEntryLike,
} from '../payoutQueueState';

const entry = (owed: number, unsettled: { title: string; reward: number; day: number }[]): QueueEntryLike => ({
    name: 'Emily',
    owed,
    oldestUnsettledOn: { year: 2026, month: 8, day: unsettled[0]?.day ?? 1 },
    unsettled: unsettled.map(completion => ({
        title: completion.title,
        completedOn: { year: 2026, month: 8, day: completion.day },
        reward: completion.reward,
    })),
});

describe('when reading a day off a queue entry', () => {
    it('should pass a deserialized DateOnly straight through', () => {
        expect(toDateParts({ year: 2026, month: 8, day: 6 })).toEqual({ year: 2026, month: 8, day: 6 });
    });

    it('should read a raw ISO date string', () => {
        // Tolerated rather than assumed: the field is typed DateOnly, but a screen a parent opens
        // with a wallet in their hand must not throw because a shape shifted underneath it.
        expect(toDateParts('2026-08-06')).toEqual({ year: 2026, month: 8, day: 6 });
    });

    it('should treat DateOnly.MinValue as no day at all', () => {
        // What the server sends when the completion log has not caught up with the balance. Printed
        // literally it reads as a chore done in the year 1.
        expect(toDateParts({ year: 1, month: 1, day: 1 })).toBeUndefined();
    });

    it('should treat nothing, rubbish and empty strings as no day', () => {
        expect(toDateParts(undefined)).toBeUndefined();
        expect(toDateParts(null)).toBeUndefined();
        expect(toDateParts('')).toBeUndefined();
        expect(toDateParts('not a date')).toBeUndefined();
    });

    it('should format a day without a year, in both languages', () => {
        const day = { year: 2026, month: 8, day: 6 };
        expect(formatDay(day, 'en')).not.toEqual('');
        expect(formatDay(day, 'no')).not.toEqual('');
        expect(formatDay(day, 'en')).not.toContain('2026');
        expect(formatDay(day, 'no')).not.toContain('2026');
    });

    it('should format nothing as an empty string rather than as Invalid Date', () => {
        expect(formatDay(undefined, 'no')).toEqual('');
    });
});

describe('when totalling the queue', () => {
    it('should add up what every member is owed', () => {
        const entries = [entry(18, []), entry(4, [])];
        expect(totalOutstanding(entries)).toEqual(22);
    });

    it('should total an empty queue as nothing', () => {
        expect(totalOutstanding([])).toEqual(0);
    });
});

describe('when checking that an itemisation explains the balance', () => {
    it('should add the line items up', () => {
        const subject = entry(18, [
            { title: 'Empty the dishwasher', reward: 12, day: 4 },
            { title: 'Make your bed', reward: 6, day: 5 },
        ]);
        expect(breakdownTotal(subject)).toEqual(18);
        expect(breakdownExplainsBalance(subject)).toBe(true);
    });

    it('should refuse to vouch for a breakdown that does not add up', () => {
        // The balance and the completion log are two read models and the log can lag. Line items
        // that do not add up to the number above them are how a child stops believing the number.
        const subject = entry(18, [{ title: 'Empty the dishwasher', reward: 12, day: 4 }]);
        expect(breakdownExplainsBalance(subject)).toBe(false);
    });

    it('should refuse to vouch for an empty breakdown', () => {
        expect(breakdownExplainsBalance(entry(18, []))).toBe(false);
    });

    it('should survive a member whose completion log has not arrived at all', () => {
        // Two read models, one of which can lag. The queue still has to chase the right amount.
        const subject: QueueEntryLike = {
            name: 'Emily',
            owed: 18,
            oldestUnsettledOn: undefined,
            unsettled: undefined,
        };

        expect(breakdownTotal(subject)).toEqual(0);
        expect(breakdownExplainsBalance(subject)).toBe(false);
        expect(totalOutstanding([subject])).toEqual(18);
    });

    it('should treat an unset balance as nothing rather than as NaN', () => {
        // `MemberStanding` leaves int-backed concepts unset for a brand-new member, and NaN in a
        // total would print as "NaN kr" beside a real one.
        const subject = {
            name: 'Oskar',
            owed: undefined as unknown as number,
            oldestUnsettledOn: undefined,
        };

        expect(totalOutstanding([subject])).toEqual(0);
    });
});
