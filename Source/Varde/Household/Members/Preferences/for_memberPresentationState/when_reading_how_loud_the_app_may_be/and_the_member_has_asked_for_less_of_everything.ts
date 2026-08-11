import { describe, expect, it } from 'vitest';

import { presentationOf } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * The bad-day setting, end to end through the pure half: three integers off the wire become the
 * three answers `<html>` is painted with. The numbers are the generated enum's own — `CelebrationLevel
 * .still` is 3, `MotionPreference.reduced` is 2, `Palette.lowStimulus` is 2 — and they are written as
 * literals here on purpose, because a spec that imports the same enum the code imports cannot catch
 * the two drifting apart from the C# that generates both.
 */
describe('when reading how loud the app may be and the member has asked for less of everything', () => {
    const presentation = presentationOf(preferences({ celebration: 3, motion: 2, palette: 2 }));

    it('should reduce motion beyond what the operating system asks for', () => {
        expect(presentation?.reduceMotion).toBe(true);
    });

    it('should hold the completion still', () => {
        expect(presentation?.celebration).toBe('still');
    });

    it('should pull the chroma out of the palette', () => {
        expect(presentation?.lowStimulus).toBe(true);
    });
});
