import { describe, expect, it } from 'vitest';

import { restingLayoutFor } from '../../restingState';

describe('when laying out the resting screen and the screen is held in a hand', () => {
    const phone = restingLayoutFor('phone', 4);

    it('should draw no clock, because the device already has one two centimetres away', () => {
        expect(phone.showsClock).toBe(false);
        expect(phone.showsDate).toBe(false);
    });

    it('should keep the hint, which is legible at forty centimetres', () => {
        expect(phone.showsHint).toBe(true);
    });

    it('should keep the faces at the size they have always been on a phone', () => {
        expect(phone.face).toBe('picker');
    });

    it('should treat the desktop the same way', () => {
        expect(restingLayoutFor('desktop', 4)).toEqual(phone);
    });

    it('should not shrink a face on a surface that can simply scroll', () => {
        // The whole degradation table exists because `PageShell variant="kiosk"` clips in silence.
        // Every other variant scrolls, so a big household there costs a thumb movement, not a
        // person going missing.
        expect([1, 5, 8, 20].every(count => restingLayoutFor('phone', count).face === 'picker')).toBe(
            true
        );
    });
});
