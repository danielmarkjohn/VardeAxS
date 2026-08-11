import { describe, expect, it } from 'vitest';

import { restingLayoutFor } from '../../restingState';

describe('when laying out the resting screen and the household fits the wall', () => {
    const four = restingLayoutFor('kiosk', 4);

    it('should draw the clock, because that is what the screen is for the rest of the day', () => {
        expect(four.showsClock).toBe(true);
        expect(four.clock).toBe('hero');
    });

    it('should draw the date under it', () => {
        expect(four.showsDate).toBe(true);
    });

    it('should keep the faces at the full picker size', () => {
        expect(four.face).toBe('picker');
    });

    it('should not draw the hint, which nobody in the room can read', () => {
        expect(four.showsHint).toBe(false);
    });

    it('should look identical for every household small enough to need no compromise', () => {
        expect([1, 2, 3, 4].map(count => restingLayoutFor('kiosk', count))).toEqual([
            four,
            four,
            four,
            four,
        ]);
    });

    it('should still draw a clock over an empty house rather than a bare loading state', () => {
        // The faces arrive over a websocket, so the first paint has none. A wall tablet showing a
        // clock while it waits is furniture; one showing only "Finner alle …" is a spinner.
        expect(restingLayoutFor('kiosk', 0).showsClock).toBe(true);
    });
});
