import { describe, expect, it } from 'vitest';

import { buildRoutine } from '../../routineTodayState';
import { aRoutine, aStep, aTickedStep, stepId } from '../given/routines';

/*
 * The plan is a guide, not a gate. Ticking step three before step two is allowed, changes nothing,
 * and simply means the next step is two — an app that refused an out-of-order tap would be
 * correcting a child for doing the right things in the wrong order.
 */
describe('when putting one step in front of her and a later step was ticked before an earlier one', () => {
    const routine = aRoutine([aStep(1), aTickedStep(2), aStep(3)]);

    const card = buildRoutine(routine);

    it('should still put the first unticked step in front of her', () => {
        expect(card.next?.id).toBe(stepId(1));
    });

    it('should leave the later tick standing', () => {
        expect(card.steps.find(step => step.id === stepId(2))?.isDone).toBe(true);
    });

    it('should not gate the untouched later step behind the earlier one', () => {
        expect(card.steps.find(step => step.id === stepId(3))?.isDone).toBe(false);
    });

    it('should count the one tick wherever in the plan it landed', () => {
        expect(card.stepsDone).toBe(1);
    });

    it('should say what is left rather than what was skipped', () => {
        expect(card.stepsRemaining).toBe(2);
    });
});
