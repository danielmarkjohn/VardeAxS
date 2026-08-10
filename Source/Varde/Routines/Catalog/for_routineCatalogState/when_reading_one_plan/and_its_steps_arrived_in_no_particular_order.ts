import { describe, expect, it } from 'vitest';

import { buildPlan, orderedSteps } from '../../routineCatalogState';
import { aRoutine, aStep, aTuesday, stepId } from '../given/catalog';

/*
 * `Routine.steps` is a projected children collection and carries no promise about order, which is
 * why `Routine.OrderedSteps()` exists on the server. A screen that drew them as they arrived would
 * show a plan whose sentences run in the wrong sequence — the one thing a plan cannot survive.
 */
describe('when reading one plan and its steps arrived in no particular order', () => {
    const shuffled = [aStep(3, 2), aStep(1, 0), aStep(2, 1)];

    const plan = buildPlan(aRoutine({ steps: shuffled }), aTuesday);

    it('should put the steps in the plan’s own order', () => {
        expect(plan.steps.map(step => step.id)).toEqual([stepId(1), stepId(2), stepId(3)]);
    });

    it('should carry each step’s position through untouched', () => {
        expect(plan.steps.map(step => step.position)).toEqual([0, 1, 2]);
    });

    it('should not reorder the array it was handed', () => {
        expect(shuffled.map(step => step.stepId)).toEqual([stepId(3), stepId(1), stepId(2)]);
    });

    it('should keep both halves of every sentence apart, as they are stored', () => {
        expect(plan.steps[0].when).toBe('når nummer 1');
        expect(plan.steps[0].then).toBe('så nummer 1');
    });

    it('should answer with nothing for a plan holding no steps', () => {
        expect(orderedSteps([])).toEqual([]);
    });
});
