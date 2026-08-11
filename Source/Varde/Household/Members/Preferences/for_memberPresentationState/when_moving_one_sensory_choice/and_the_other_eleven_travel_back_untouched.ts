import { describe, expect, it } from 'vitest';

import { withSensoryChoice } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * `Set` replaces the whole record rather than applying a delta, so turning the colour down still
 * posts all twelve dimensions and the eleven this is not about have to arrive back exactly as they
 * left. The failure is silent and total: a member who softened the palette would find her board cap,
 * her board order and her streak choice quietly reset, on a screen that shows none of the three.
 *
 * The sibling spec under `for_memberPreferencesState` pins the same property for the game switches.
 * Both exist because the two functions are edited independently and either one alone would keep
 * passing while the other lost the record.
 */
describe('when moving one sensory choice and the other eleven travel back untouched', () => {
    const current = preferences({ celebration: 1, motion: 1, palette: 1 });
    const wanted = withSensoryChoice(current, 'lowStimulus');

    it('should move the choice that was tapped', () => {
        expect(wanted.palette).toBe(2);
    });

    it('should leave the other two sensory dimensions where they were', () => {
        expect(wanted.celebration).toBe(current.celebration);
        expect(wanted.motion).toBe(current.motion);
    });

    it('should carry back every dimension this half of the panel does not offer', () => {
        expect(wanted.timeDisplay).toBe(current.timeDisplay);
        expect(wanted.steps).toBe(current.steps);
        expect(wanted.boardCap).toBe(current.boardCap);
        expect(wanted.boardOrder).toBe(current.boardOrder);
        expect(wanted.showLevels).toBe(current.showLevels);
        expect(wanted.showStreak).toBe(current.showStreak);
        expect(wanted.showLockedWork).toBe(current.showLockedWork);
        expect(wanted.showMoneyWaiting).toBe(current.showMoneyWaiting);
        expect(wanted.tickSteps).toBe(current.tickSteps);
    });

    it('should leave the record it was given alone', () => {
        expect(current.palette).toBe(1);
    });
});
