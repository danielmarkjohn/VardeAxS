import { describe, expect, it } from 'vitest';

import { withGameSetting } from '../../memberPreferencesState';
import { preferences } from '../given/preferences';

/*
 * The newest of the four switches, and the one whose reach has to stay small. Turning it off is a
 * statement about her own screens: `Tally.AsSeenBy` stops sending the figure to the member reading
 * her own profile, and nothing else changes — not what she is owed, not what a parent's overview
 * shows, not the payout queue, which reads `MemberStanding` and never comes past this at all.
 *
 * The three switches beside it must survive the tap for the same reason every other round-trip spec
 * in this folder exists: `Set` replaces the whole record.
 */
describe('when moving one switch and she turns the waiting money off', () => {
    const current = preferences({ showLevels: true, showStreak: true, showMoneyWaiting: true });
    const wanted = withGameSetting(current, 'money', false);

    it('should stop showing her what is waiting', () => {
        expect(wanted.showMoneyWaiting).toBe(false);
    });

    it('should leave the other three switches where they were', () => {
        expect(wanted.showLevels).toBe(true);
        expect(wanted.showStreak).toBe(true);
        expect(wanted.showLockedWork).toBe(current.showLockedWork);
    });

    it('should carry back every dimension the screen does not offer', () => {
        expect(wanted.celebration).toBe(current.celebration);
        expect(wanted.motion).toBe(current.motion);
        expect(wanted.palette).toBe(current.palette);
        expect(wanted.timeDisplay).toBe(current.timeDisplay);
        expect(wanted.steps).toBe(current.steps);
        expect(wanted.boardCap).toBe(current.boardCap);
        expect(wanted.boardOrder).toBe(current.boardOrder);
        expect(wanted.tickSteps).toBe(current.tickSteps);
    });

    it('should leave the record it was given alone', () => {
        expect(current.showMoneyWaiting).toBe(true);
    });
});
