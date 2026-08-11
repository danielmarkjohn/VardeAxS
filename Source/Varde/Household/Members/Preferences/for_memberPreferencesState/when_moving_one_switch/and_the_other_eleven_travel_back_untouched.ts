import { describe, expect, it } from 'vitest';

import { withGameSetting } from '../../memberPreferencesState';
import { preferences } from '../given/preferences';

/*
 * `Set` replaces the whole record rather than applying a delta, so a screen offering four switches
 * still posts all twelve dimensions. The eight it does not show have to arrive back exactly as they
 * left, or a member's celebration tier, board cap and board order are silently reset the first time
 * she touches the streak — and nothing would tell her, because most of them are drawn nowhere near
 * this panel.
 */
describe('when moving one switch and the other eleven travel back untouched', () => {
    const current = preferences({ showLevels: true, showStreak: false, showLockedWork: true });
    const wanted = withGameSetting(current, 'streak', true);

    it('should move the switch that was asked for', () => {
        expect(wanted.showStreak).toBe(true);
    });

    it('should leave the other two switches where they were', () => {
        expect(wanted.showLevels).toBe(true);
        expect(wanted.showLockedWork).toBe(true);
    });

    it('should carry back every dimension the screen does not offer', () => {
        expect(wanted.celebration).toBe(current.celebration);
        expect(wanted.motion).toBe(current.motion);
        expect(wanted.palette).toBe(current.palette);
        expect(wanted.timeDisplay).toBe(current.timeDisplay);
        expect(wanted.steps).toBe(current.steps);
        expect(wanted.boardCap).toBe(current.boardCap);
        expect(wanted.boardOrder).toBe(current.boardOrder);
        expect(wanted.showMoneyWaiting).toBe(current.showMoneyWaiting);
        expect(wanted.tickSteps).toBe(current.tickSteps);
    });

    it('should leave the record it was given alone', () => {
        expect(current.showStreak).toBe(false);
    });
});
