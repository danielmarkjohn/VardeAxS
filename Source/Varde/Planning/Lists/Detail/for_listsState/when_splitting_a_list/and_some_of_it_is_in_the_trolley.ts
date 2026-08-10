import { describe, expect, it } from 'vitest';

import { itemIdOf, splitItems } from '../../listsState';
import { outstanding, ticked } from '../given/lists';

describe('when splitting a list and some of it is in the trolley', () => {
    const milk = outstanding('item-1', 'Melk');
    const bread = ticked('item-2', 'Brød');
    const coffee = outstanding('item-3', 'Kaffe');

    const lines = splitItems([milk, bread, coffee]);

    it('should keep the lines still to get in the order they were written', () => {
        expect(lines.outstanding.map(itemIdOf)).toEqual(['item-1', 'item-3']);
    });

    it('should sink the ticked line rather than dropping it', () => {
        expect(lines.ticked.map(itemIdOf)).toEqual(['item-2']);
    });

    it('should lose nothing between the two halves', () => {
        expect(lines.outstanding.length + lines.ticked.length).toBe(3);
    });

    it('should hand back the lines themselves rather than copies of them', () => {
        expect(lines.outstanding[0]).toBe(milk);
        expect(lines.ticked[0]).toBe(bread);
    });
});
