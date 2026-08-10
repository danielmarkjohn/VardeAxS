import { describe, expect, it } from 'vitest';

import { buildRoutine } from '../../routineTodayState';
import { aRoutine, aStep, stepId } from '../given/routines';

/*
 * `ForMember` is a snapshot query, so between the tap and the refetch the server still says the step
 * is open. Leaving it sitting in front of her invites a second tap on something already done.
 */
describe('when the screen knows something the server does not yet and a tick is still in flight', () => {
    const routine = aRoutine([aStep(1), aStep(2)]);

    const card = buildRoutine(routine, { ticked: [stepId(1)], busy: stepId(1) });

    it('should draw the tapped step as ticked', () => {
        expect(card.steps.find(step => step.id === stepId(1))?.isDone).toBe(true);
    });

    it('should move on to the step after it', () => {
        expect(card.next?.id).toBe(stepId(2));
    });

    it('should count the optimistic tick', () => {
        expect(card.stepsDone).toBe(1);
    });

    it('should say the command is in flight on that step and no other', () => {
        expect(card.steps.filter(step => step.busy).map(step => step.id)).toEqual([stepId(1)]);
    });
});
