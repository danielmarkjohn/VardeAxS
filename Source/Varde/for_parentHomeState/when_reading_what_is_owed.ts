import { describe, expect, it } from 'vitest';

import { owedLines, owedTotal } from '../parentHomeState';
import { owedEntry } from './given/a_household_with_open_loops';

describe('when reading what is owed', () => {
    const emily = owedEntry({ memberId: 'emily', name: 'Emily', owed: 18 });
    const oskar = owedEntry({ memberId: 'oskar', name: 'Oskar', owed: 42 });
    const mamma = owedEntry({ memberId: 'mamma', name: 'Mamma', owed: 4 });

    it('should keep the order the server answered in', () => {
        // ⚠ `Outstanding` answers in role-then-name order. Sorting by amount here would be a ranking
        // of children by money, on the one screen in the app a parent opens every day.
        //
        // ⚠ THE AMOUNTS BELOW ARE CHOSEN SO THIS CAN ACTUALLY FAIL, AND THAT IS NOT INCIDENTAL.
        // 18, 42, 4 is neither ascending nor descending, so a `.sort()` in either direction changes
        // the answer. The first version of this spec listed them 42, 18, 4 — already descending —
        // and a by-amount sort planted in `owedLines` passed it. A spec that cannot go red for the
        // one defect it names converts an unchecked guarantee into a checked-looking one.
        expect(owedLines([emily, oskar, mamma]).map(line => line.name)).toEqual([
            'Emily',
            'Oskar',
            'Mamma',
        ]);
    });

    it('should add up to what the household has not handed over', () => {
        expect(owedTotal(owedLines([emily, oskar, mamma]))).toEqual(64);
    });

    it('should leave out a member whose balance is nothing', () => {
        // A zero is not a thing anybody has failed to do, and a row saying "0 kr" beside a real
        // amount reads as an accusation with no content.
        expect(owedLines([emily, owedEntry({ memberId: 'settled', owed: 0 })])).toHaveLength(1);
    });

    it('should treat a balance that never arrived as nothing rather than as NaN', () => {
        // `MemberStanding` leaves its int-backed totals unset for a member who has only just joined,
        // so a balance can arrive as nothing at all. `NaN kr` on a payout line is worse than a zero.
        expect(
            owedLines([owedEntry({ owed: undefined as unknown as number })])
        ).toEqual([]);
    });

    it('should carry the day of the oldest unpaid chore and nothing else about the wait', () => {
        // A date, never an age. NEURODIVERGENCE.md §4.7: never a badge that escalates, never red,
        // never a count of days.
        const [line] = owedLines([emily]);

        expect(line.oldest).toEqual({ year: 2026, month: 7, day: 12 });
        expect(Object.keys(line).sort()).toEqual(['amount', 'avatar', 'id', 'name', 'oldest']);
    });

    it('should answer with nothing when the query has not come back', () => {
        expect(owedLines()).toEqual([]);
        expect(owedTotal([])).toEqual(0);
    });
});
