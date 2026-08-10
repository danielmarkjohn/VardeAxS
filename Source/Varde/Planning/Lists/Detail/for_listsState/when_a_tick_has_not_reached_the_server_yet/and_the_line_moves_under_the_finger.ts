import { describe, expect, it } from 'vitest';

import { applyTicks, itemIdOf, splitItems } from '../../listsState';
import { outstanding, ticked } from '../given/lists';

describe('when a tick has not reached the server yet and the line moves under the finger', () => {
    const milk = outstanding('item-1', 'Melk');
    const bread = ticked('item-2', 'Brød');
    const coffee = outstanding('item-3', 'Kaffe');
    const items = [milk, bread, coffee];

    const withMilkTicked = applyTicks(items, { 'item-1': true });

    it('should show the tapped line as ticked before the server agrees', () => {
        expect(withMilkTicked[0].isTicked).toBe(true);
    });

    it('should move it under the divider straight away', () => {
        expect(splitItems(withMilkTicked).ticked.map(itemIdOf)).toEqual(['item-1', 'item-2']);
    });

    it('should leave the line the server sent untouched', () => {
        expect(milk.isTicked).toBe(false);
    });

    it('should leave every other line exactly as it arrived', () => {
        expect(withMilkTicked[1]).toBe(bread);
        expect(withMilkTicked[2]).toBe(coffee);
    });

    it('should untick a line the same way it ticks one', () => {
        expect(applyTicks(items, { 'item-2': false })[1].isTicked).toBe(false);
    });

    it('should ignore what it knows about a line that is no longer on the list', () => {
        expect(applyTicks(items, { 'item-9': true }).map(itemIdOf)).toEqual([
            'item-1',
            'item-2',
            'item-3',
        ]);
    });

    it('should cost nothing once the server has caught up', () => {
        expect(applyTicks(items, { 'item-2': true })[1]).toBe(bread);
    });
});
