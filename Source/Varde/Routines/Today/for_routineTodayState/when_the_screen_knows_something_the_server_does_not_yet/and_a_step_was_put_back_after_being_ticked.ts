import { describe, expect, it } from 'vitest';

import { buildRoutine, isStepDone } from '../../routineTodayState';
import { aRoutine, aStep, aTickedStep, stepId } from '../given/routines';

/*
 * Undo has to be the last word. A tap followed immediately by an undo must land on "not done"
 * whichever order the two signals happen to be consulted in — a child who cannot reliably take a tap
 * back learns that taps are dangerous, and then stops using the plan.
 */
describe('when the screen knows something the server does not yet and a step was put back after being ticked', () => {
    const routine = aRoutine([aTickedStep(1), aStep(2)]);

    const card = buildRoutine(routine, { unticked: [stepId(1)] });

    it('should draw the step as not done again', () => {
        expect(card.steps.find(step => step.id === stepId(1))?.isDone).toBe(false);
    });

    it('should put that step back in front of her', () => {
        expect(card.next?.id).toBe(stepId(1));
    });

    it('should take the tick back out of the count', () => {
        expect(card.stepsDone).toBe(0);
    });

    it('should let an undo win over a tick recorded in the same breath', () => {
        const step = aStep(1);
        expect(isStepDone(step, { ticked: [stepId(1)], unticked: [stepId(1)] })).toBe(false);
    });

    it('should leave no trace that anything was undone', () => {
        expect(Object.keys(card.steps[0])).not.toContain('wasUndone');
    });
});
