import { describe, expect, it } from 'vitest';

import { buildDay, buildRoutine, isRoutineFinished } from '../../routineTodayState';
import { aRoutine, aTickedStep } from '../given/routines';

/*
 * Telling a child she completed a plan with nothing in it is the app lying to her, and zero-of-zero
 * is exactly where a naive `done === count` would.
 */
describe('when deciding that a plan is finished and nobody has written a step into it', () => {
    const card = buildRoutine(aRoutine([]));

    it('should not call an empty plan finished', () => {
        expect(card.isFinished).toBe(false);
    });

    it('should say plainly that the plan is empty', () => {
        expect(card.isEmpty).toBe(true);
    });

    it('should have nothing to put in front of her', () => {
        expect(card.next).toBeUndefined();
    });

    it('should refuse zero of zero on the rule itself', () => {
        expect(isRoutineFinished(0, 0)).toBe(false);
    });

    it('should keep the whole day unfinished while an empty plan sits on it', () => {
        const day = buildDay([aRoutine([aTickedStep(1)]), aRoutine([])]);
        expect(day.isDayFinished).toBe(false);
    });
});
