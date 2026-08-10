import { describe, expect, it } from 'vitest';

import { ListKind } from '../../../../ListKind';
import { listKindIcon, summarize, summarizeAll } from '../../listsState';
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
        expect(summarize(done).icon).toBe('hammer');
        expect(summarize(bare).icon).toBe('box');
    });

    it('should draw no two kinds with the same mark', () => {
        // The whole job of `listKindIcon` is that "Rema" and "Byggern" do not read as the same
        // errand at arm's length. Two kinds sharing a glyph is that failure, and it is exactly what
        // happens when a kind is added and the mark is borrowed from the one next to it — which is
        // how `hardware`, `packing` and `toFix` came to wear `house`, `inbox` and `settings`.
        const kinds = [
            ListKind.groceries,
            ListKind.shopping,
            ListKind.hardware,
            ListKind.packing,
            ListKind.toFix,
        ];
        const marks = kinds.map(kind => listKindIcon(kind));

        expect(new Set(marks).size).toBe(kinds.length);
    });

    it('should not borrow a mark another surface already owns', () => {
        // `inbox` is the notifications pill's glyph on the very same nav row, and `settings` is the
        // parent shell's. A list kind wearing either says something about where it goes.
        const marks = [
            ListKind.groceries,
            ListKind.shopping,
            ListKind.hardware,
            ListKind.packing,
            ListKind.toFix,
        ].map(kind => listKindIcon(kind));

        expect(marks).not.toContain('inbox');
        expect(marks).not.toContain('settings');
        expect(marks).not.toContain('house');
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
