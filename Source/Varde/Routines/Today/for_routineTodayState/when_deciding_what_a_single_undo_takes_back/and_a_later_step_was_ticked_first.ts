import { describe, expect, it } from 'vitest';

import { buildRoutine, undoTargetOf } from '../../routineTodayState';
import { aRoutine, aStep, aTickedStep } from '../given/routines';

/*
 * A control that takes back something other than what it appears to be sitting under is worse than
 * no control. With the next step at one and step three ticked, "the last thing" is not the thing in
 * front of her, so the single-tap undo declines to guess — the whole plan is one tap away and every
 * ticked row in it can be put back on its own.
 */
describe('when deciding what a single undo takes back and a later step was ticked first', () => {
    const card = buildRoutine(aRoutine([aStep(1), aStep(2), aTickedStep(3)]));

    it('should offer no single-tap undo when the tick is not the step in front of her', () => {
        expect(undoTargetOf(card)).toBeUndefined();
    });

    it('should still leave the ticked step reachable in the whole plan', () => {
        expect(card.steps.filter(step => step.isDone)).toHaveLength(1);
    });
});
