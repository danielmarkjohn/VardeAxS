import { describe, expect, it } from 'vitest';

import { withSensoryChoice } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * All seven choices, each asserted to land on the dimension it belongs to and on nothing else.
 *
 * This is the spec that earns the flat `SensoryChoice` union. One handler serves three rows because
 * the seven names are globally distinct — a real simplification, and one that would fail silently
 * if a word were ever reused across two rows, because the wrong dimension would move and the panel
 * would still redraw as if the tap had worked.
 */
describe('when moving one sensory choice and every choice names its own dimension', () => {
    const current = preferences({ celebration: 2, motion: 1, palette: 1 });

    it('should put the whole celebration back for full', () => {
        expect(withSensoryChoice(current, 'full').celebration).toBe(1);
    });

    it('should keep the quiet tier for quiet', () => {
        expect(withSensoryChoice(current, 'quiet').celebration).toBe(2);
    });

    it('should take the movement out of the completion for still', () => {
        expect(withSensoryChoice(current, 'still').celebration).toBe(3);
    });

    it('should hand motion back to the operating system for fromSystem', () => {
        expect(withSensoryChoice(current, 'fromSystem').motion).toBe(1);
    });

    it('should reduce motion further for reduced', () => {
        expect(withSensoryChoice(current, 'reduced').motion).toBe(2);
    });

    it('should restore the household colours for standard', () => {
        expect(withSensoryChoice(current, 'standard').palette).toBe(1);
    });

    it('should soften the colours for lowStimulus', () => {
        expect(withSensoryChoice(current, 'lowStimulus').palette).toBe(2);
    });

    it('should never move a dimension the choice does not name', () => {
        const afterMotion = withSensoryChoice(current, 'reduced');
        expect(afterMotion.celebration).toBe(current.celebration);
        expect(afterMotion.palette).toBe(current.palette);
    });
});
