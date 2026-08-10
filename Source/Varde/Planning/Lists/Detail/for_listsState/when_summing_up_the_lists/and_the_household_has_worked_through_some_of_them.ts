import { describe, expect, it } from 'vitest';

import { ListKind } from '../../../../ListKind';
import { summarize, summarizeAll } from '../../listsState';
import { aList, outstanding, ticked } from '../given/lists';

describe('when summing up the lists and the household has worked through some of them', () => {
    const groceries = aList({
        id: 'list-1',
        title: 'Dagligvarer',
        items: [outstanding('item-1', 'Melk'), ticked('item-2', 'Brød')],
    });

    const done = aList({
        id: 'list-2',
        title: 'Byggern',
        kind: ListKind.hardware,
        items: [ticked('item-3', 'Skruer')],
    });

    const bare = aList({ id: 'list-3', title: 'Pakking', kind: ListKind.packing, items: [] });

    it('should count what is still to get and what is already in', () => {
        const summary = summarize(groceries);
        expect(summary.outstanding).toBe(1);
        expect(summary.ticked).toBe(1);
        expect(summary.total).toBe(2);
    });

    it('should say a list is all ticked only once something is on it', () => {
        expect(summarize(done).isAllTicked).toBe(true);
        expect(summarize(bare).isAllTicked).toBe(false);
    });

    it('should tell a list that has never been written on apart from a finished one', () => {
        expect(summarize(bare).isBare).toBe(true);
        expect(summarize(done).isBare).toBe(false);
    });

    it('should give each kind its own mark so two errands do not read alike', () => {
        expect(summarize(groceries).icon).toBe('basket');
        expect(summarize(done).icon).toBe('house');
        expect(summarize(bare).icon).toBe('inbox');
    });

    it('should keep the order the server put the lists in', () => {
        expect(summarizeAll([done, groceries, bare]).map(summary => summary.id)).toEqual([
            'list-2',
            'list-1',
            'list-3',
        ]);
    });

    it('should cope with a query that has not answered yet', () => {
        expect(summarizeAll()).toEqual([]);
    });
});
