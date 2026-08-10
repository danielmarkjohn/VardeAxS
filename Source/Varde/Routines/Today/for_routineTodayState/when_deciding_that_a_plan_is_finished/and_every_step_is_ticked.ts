import { describe, expect, it } from 'vitest';

import { buildRoutine, isRoutineFinished } from '../../routineTodayState';
import { aRoutine, aTickedStep } from '../given/routines';

describe('when deciding that a plan is finished and every step is ticked', () => {
    const routine = aRoutine([aTickedStep(1), aTickedStep(2), aTickedStep(3)]);

    const card = buildRoutine(routine);

    it('should call the whole chain finished', () => {
        expect(card.isFinished).toBe(true);
    });

    it('should have no step left to put in front of her', () => {
        expect(card.next).toBeUndefined();
    });

    it('should mark no step as next', () => {
        expect(card.steps.some(step => step.isNext)).toBe(false);
    });

    it('should have nothing left ahead of her', () => {
        expect(card.stepsRemaining).toBe(0);
    });

    it('should agree with the rule on its own', () => {
        expect(isRoutineFinished(3, 3)).toBe(true);
    });
});
