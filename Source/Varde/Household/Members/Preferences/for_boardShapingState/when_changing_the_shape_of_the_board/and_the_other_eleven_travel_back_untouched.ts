import { describe, expect, it } from 'vitest';

import {
    boardCapValues,
    stepVisibilityFor,
    withBoardCapChoice,
    withStepChoice,
} from '../../boardShapingState';
import { preferences } from '../given/preferences';

/*
 * `Set` replaces the whole record rather than applying a delta, so a control that owns one dimension
 * still posts all twelve. This is the spec `memberPreferencesState` already carries for the three
 * switches, kept beside the two controls this module adds — the failure it guards against is silent
 * in exactly the same way, and would now reset a member's celebration tier the first time she turned
 * her board down.
 */
describe('when changing the shape of the board and the other eleven travel back untouched', () => {
    const current = preferences();

    it('should store the steps answer she chose', () => {
        expect(withStepChoice(current, 'always').steps).toBe(stepVisibilityFor.always);
    });

    it('should store the cap she chose', () => {
        expect(withBoardCapChoice(current, 'three').boardCap).toBe(boardCapValues.three);
    });

    it('should carry every other dimension back exactly as it arrived when the steps move', () => {
        const wanted = withStepChoice(current, 'never');

        expect(wanted.celebration).toBe(current.celebration);
        expect(wanted.motion).toBe(current.motion);
        expect(wanted.palette).toBe(current.palette);
        expect(wanted.timeDisplay).toBe(current.timeDisplay);
        expect(wanted.boardCap).toBe(current.boardCap);
        expect(wanted.boardOrder).toBe(current.boardOrder);
        expect(wanted.showLevels).toBe(current.showLevels);
        expect(wanted.showStreak).toBe(current.showStreak);
        expect(wanted.showLockedWork).toBe(current.showLockedWork);
        expect(wanted.showMoneyWaiting).toBe(current.showMoneyWaiting);
        expect(wanted.tickSteps).toBe(current.tickSteps);
    });

    it('should carry every other dimension back exactly as it arrived when the cap moves', () => {
        const wanted = withBoardCapChoice(current, 'all');

        expect(wanted.celebration).toBe(current.celebration);
        expect(wanted.motion).toBe(current.motion);
        expect(wanted.palette).toBe(current.palette);
        expect(wanted.timeDisplay).toBe(current.timeDisplay);
        expect(wanted.steps).toBe(current.steps);
        expect(wanted.boardOrder).toBe(current.boardOrder);
        expect(wanted.showLevels).toBe(current.showLevels);
        expect(wanted.showStreak).toBe(current.showStreak);
        expect(wanted.showLockedWork).toBe(current.showLockedWork);
        expect(wanted.showMoneyWaiting).toBe(current.showMoneyWaiting);
        expect(wanted.tickSteps).toBe(current.tickSteps);
    });

    it('should never write a board order, because nothing could honour one', () => {
        // `BoardOrder.Mine` is «an order the member arranged for themselves» and there is no event,
        // no read model and no command that could hold one. Neither control offers it, and both
        // hand the stored value straight back — so the member cannot choose an ordering the board
        // would then ignore.
        expect(withStepChoice(current, 'always').boardOrder).toBe(current.boardOrder);
        expect(withBoardCapChoice(current, 'one').boardOrder).toBe(current.boardOrder);
    });

    it('should leave the record it was given alone', () => {
        expect(current.steps).toBe(3);
        expect(current.boardCap).toBe(1);
    });
});
