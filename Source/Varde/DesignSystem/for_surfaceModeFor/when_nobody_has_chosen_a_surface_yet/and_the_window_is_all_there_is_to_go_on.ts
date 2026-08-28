import { describe, expect, it } from 'vitest';

import { surfaceModeFor } from '../../surfaceMode';

/*
 * A device nobody has configured. This used to answer 'phone' whatever the window was, so a laptop
 * drew the 38 rem phone column with the rest of the screen empty beside it.
 *
 * The boundary is deliberately above any tablet: below it the phone layout is merely roomy, above it
 * the desktop layout is the only one that uses the window. Being wrong below the line costs a wide
 * margin; being wrong above it costs an unusable screen, so the guess errs small.
 */
describe('when nobody has chosen a surface yet and the window is all there is to go on', () => {
    it('should draw a laptop as a desktop rather than as a phone', () => {
        expect(surfaceModeFor(undefined, 1440)).toBe('desktop');
    });

    it('should draw a handset as a phone', () => {
        expect(surfaceModeFor(undefined, 390)).toBe('phone');
    });

    it('should draw a tablet as a phone, because that layout only looks roomy there', () => {
        expect(surfaceModeFor(undefined, 1024)).toBe('phone');
    });

    it('should take the width itself as the boundary', () => {
        expect(surfaceModeFor(undefined, 1100)).toBe('desktop');
        expect(surfaceModeFor(undefined, 1099)).toBe('phone');
    });

    it('should never guess the kiosk, which is a claim only the household can make', () => {
        const widths = [320, 700, 1024, 1280, 1920, 2560];

        expect(widths.map(width => surfaceModeFor(undefined, width))).not.toContain('kiosk');
    });

    it('should treat a value it does not recognise as nothing at all', () => {
        expect(surfaceModeFor('tablet', 1440)).toBe('desktop');
        expect(surfaceModeFor('', 390)).toBe('phone');
    });
});
