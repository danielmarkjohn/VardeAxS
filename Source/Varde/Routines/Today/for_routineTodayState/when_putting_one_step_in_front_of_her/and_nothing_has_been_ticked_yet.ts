import { describe, expect, it } from 'vitest';

import { buildRoutine } from '../../routineTodayState';
import { aRoutine, aStep, stepId } from '../given/routines';

describe('when putting one step in front of her and nothing has been ticked yet', () => {
    const routine = aRoutine([aStep(1), aStep(2), aStep(3)]);

    const card = buildRoutine(routine);

    it('should put the first step in front of her', () => {
        expect(card.next?.id).toBe(stepId(1));
    });

    it('should mark exactly one step as next', () => {
        expect(card.steps.filter(step => step.isNext).map(step => step.id)).toEqual([stepId(1)]);
    });

    it('should count nothing as done', () => {
        expect(card.stepsDone).toBe(0);
    });

    it('should say all three are still ahead of her', () => {
        expect(card.stepsRemaining).toBe(3);
    });

    it('should not call a plan with nothing ticked finished', () => {
        expect(card.isFinished).toBe(false);
    });

    it('should hand the whole sentence over exactly as the server joined it', () => {
        expect(card.next?.plan).toBe(
            'Når jeg er ferdig med frokost, så setter jeg tallerkenen i oppvaskmaskinen.'
        );
    });
});
