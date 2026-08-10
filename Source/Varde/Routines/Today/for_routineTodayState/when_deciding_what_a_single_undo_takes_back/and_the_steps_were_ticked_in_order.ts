import { describe, expect, it } from 'vitest';

import { buildRoutine, undoTargetOf } from '../../routineTodayState';
import { aRoutine, aStep, aTickedStep, stepId } from '../given/routines';

describe('when deciding what a single undo takes back and the steps were ticked in order', () => {
    it('should take back the step directly in front of the next one', () => {
        const card = buildRoutine(aRoutine([aTickedStep(1), aTickedStep(2), aStep(3)]));
        expect(undoTargetOf(card)?.id).toBe(stepId(2));
    });

    it('should offer nothing while nothing has been ticked', () => {
        const card = buildRoutine(aRoutine([aStep(1), aStep(2)]));
        expect(undoTargetOf(card)).toBeUndefined();
    });

    it('should take back the last step once the whole plan is finished', () => {
        const card = buildRoutine(aRoutine([aTickedStep(1), aTickedStep(2)]));
        expect(undoTargetOf(card)?.id).toBe(stepId(2));
    });

    it('should offer nothing on a plan nobody has written a step into', () => {
        expect(undoTargetOf(buildRoutine(aRoutine([])))).toBeUndefined();
    });
});
