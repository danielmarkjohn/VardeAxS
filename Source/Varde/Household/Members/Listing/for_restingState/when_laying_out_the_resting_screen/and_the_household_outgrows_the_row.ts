import { describe, expect, it } from 'vitest';

import { restingLayoutFor } from '../../restingState';

describe('when laying out the resting screen and the household outgrows the row', () => {
    const faceOf = (count: number) => restingLayoutFor('kiosk', count).face;

    it('should step the faces down one size at each count the row runs out at', () => {
        expect([4, 5, 6, 7, 8].map(faceOf)).toEqual(['picker', 'xl', 'lg', 'lg', 'md']);
    });

    it('should spend the date before it spends a millimetre of anybody', () => {
        expect(restingLayoutFor('kiosk', 7).showsDate).toBe(true);
        expect(restingLayoutFor('kiosk', 8).showsDate).toBe(false);
    });

    it('should step the clock down only once the date has already gone', () => {
        expect(restingLayoutFor('kiosk', 7).clock).toBe('hero');
        expect(restingLayoutFor('kiosk', 8).clock).toBe('display-l');
    });

    it('should never turn the clock off to make room', () => {
        // Second in the order, and above the date: drop it and the screen stops being furniture
        // and goes back to being a sign-in page with a lot of white space.
        expect([8, 12, 20, 40].every(count => restingLayoutFor('kiosk', count).showsClock)).toBe(
            true
        );
    });

    it('should hold the smallest step rather than inventing a smaller one', () => {
        expect([8, 20, 40].map(faceOf)).toEqual(['md', 'md', 'md']);
    });

    it('should never grow a face beyond the step the row was measured at', () => {
        // The other direction of the same rule. `picker` is the largest step there is, and the
        // arithmetic behind "four across" assumes nothing bigger can appear.
        expect([0, 1, 2, 3, 4].every(count => faceOf(count) === 'picker')).toBe(true);
    });

    it('should offer no way at all to say "these faces and not that one"', () => {
        // The guard on the one change that would ruin the screen. The layout answers with a size
        // and three flags; there is no count, no cap and no list, so "show five of the six" is not
        // a thing this contract can express. A key appearing here is the review signal.
        expect(Object.keys(restingLayoutFor('kiosk', 20)).sort()).toEqual([
            'clock',
            'face',
            'showsClock',
            'showsDate',
            'showsHint',
        ]);
    });
});
