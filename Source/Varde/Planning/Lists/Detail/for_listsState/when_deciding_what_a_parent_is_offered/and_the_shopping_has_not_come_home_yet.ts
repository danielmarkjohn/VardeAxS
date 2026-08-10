import { describe, expect, it } from 'vitest';

import { canSweepTicked, countOutstanding, countTicked, hasLoaded, itemsOf } from '../../listsState';
import { aList, outstanding, ticked } from '../given/lists';

describe('when deciding what a parent is offered and the shopping has not come home yet', () => {
    const nothingTicked = [outstanding('item-1', 'Melk'), outstanding('item-2', 'Brød')];
    const somethingTicked = [outstanding('item-1', 'Melk'), ticked('item-2', 'Brød')];

    it('should not offer the sweep while there is nothing for it to take off', () => {
        expect(canSweepTicked(nothingTicked)).toBe(false);
    });

    it('should offer the sweep as soon as one line is ticked', () => {
        expect(canSweepTicked(somethingTicked)).toBe(true);
    });

    it('should not offer the sweep on a list nobody has written on', () => {
        expect(canSweepTicked([])).toBe(false);
    });

    it('should count the two halves apart', () => {
        expect(countOutstanding(somethingTicked)).toBe(1);
        expect(countTicked(somethingTicked)).toBe(1);
    });

    it('should read no lines off a list the query has not answered with yet', () => {
        expect(itemsOf(undefined)).toEqual([]);
        expect(itemsOf(aList({ items: undefined }))).toEqual([]);
    });

    it('should refuse to call the empty shape a list', () => {
        expect(hasLoaded(undefined)).toBe(false);
        expect(hasLoaded(aList({ id: undefined }))).toBe(false);
    });

    it('should recognise a list the server really sent', () => {
        expect(hasLoaded(aList())).toBe(true);
    });
});
