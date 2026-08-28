import { describe, expect, it } from 'vitest';

import { surfaceModeFor } from '../../surfaceMode';

/*
 * The stored choice is the household telling the app what a device physically is, and no measurement
 * can overrule that. A wall tablet and a tablet held in a lap report the same viewport; only the
 * household knows which one is screwed to the kitchen wall.
 *
 * The kiosk case is the one that matters most. It is 1280 wide, so a width rule alone would call it
 * a desktop and take away both the 20 px root and the board that does not scroll — the two things
 * that make it readable from across the room.
 */
describe('when the household has chosen a surface and the window disagrees with it', () => {
    it('should keep the kiosk on a wall tablet that measures desktop-wide', () => {
        expect(surfaceModeFor('kiosk', 1280)).toBe('kiosk');
    });

    it('should keep the phone on a device someone deliberately set small', () => {
        expect(surfaceModeFor('phone', 1920)).toBe('phone');
    });

    it('should keep the desktop on a narrow window', () => {
        expect(surfaceModeFor('desktop', 420)).toBe('desktop');
    });
});
