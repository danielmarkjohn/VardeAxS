import { describe, expect, it } from 'vitest';

import { paydayOrder, paydayPlan } from '../../payoutQueueState';
import { aSaturdayMorning, owing } from '../given/the_household_on_payday';

/*
 * The D3 specs. Payday is the one screen in the app that shows every child's balance at once, so it
 * is the closest thing to a leaderboard the codebase can contain, and the order of the rows is the
 * whole of what stops it being one.
 *
 * The fixture's balances — 90, 10, 50 — are picked so that every sort by money disagrees with the
 * expected order in both directions. Mutating `paydayOrder` to sort by `owed`, ascending or
 * descending, turns these red.
 */

describe('when settling everyone and the whole household is on one page', () => {
    it('should leave the order exactly as the server sent it', () => {
        expect(paydayOrder(aSaturdayMorning).map(entry => entry.name)).toEqual([
            'Emily',
            'Oskar',
            'Mamma',
        ]);
    });

    it('should not float the biggest balance to the top', () => {
        // The obvious "helpful" sort, and a ranking of children by money.
        expect(paydayOrder(aSaturdayMorning).map(entry => entry.owed)).toEqual([90, 10, 50]);
    });

    it('should not reorder a queue that arrives smallest first either', () => {
        // Ascending is the other half of the same mutation, and a spec that only pins one direction
        // stays green for half of it.
        const smallestFirst = [owing('oskar', 'Oskar', 10), owing('emily', 'Emily', 90)];
        expect(paydayOrder(smallestFirst).map(entry => entry.name)).toEqual(['Oskar', 'Emily']);
    });

    it('should hand back a copy, so a caller cannot sort the query data underneath other screens', () => {
        const ordered = paydayOrder(aSaturdayMorning);
        expect(ordered).not.toBe(aSaturdayMorning);
        expect(ordered).toEqual(aSaturdayMorning);
    });

    it('should dispatch in the same order the rows are drawn in', () => {
        // Not a coincidence worth losing: the outcome report names members, and a parent reads it
        // against the list in front of them.
        expect(paydayPlan(aSaturdayMorning, {}).map(line => line.name)).toEqual([
            'Emily',
            'Oskar',
            'Mamma',
        ]);
    });
});
