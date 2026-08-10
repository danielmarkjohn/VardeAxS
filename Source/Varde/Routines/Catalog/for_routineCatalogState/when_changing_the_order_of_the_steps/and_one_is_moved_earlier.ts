import { describe, expect, it } from 'vitest';

import { orderedSteps, reordered } from '../../routineCatalogState';
import { aStep, stepId } from '../given/catalog';

/*
 * `ReorderSteps` is refused unless the new order lists every step exactly once, so what goes over
 * the wire is always the whole permutation and never a single-move delta.
 */
describe('when changing the order of the steps and one is moved earlier', () => {
    const steps = orderedSteps([aStep(1, 0), aStep(2, 1), aStep(3, 2)]);

    it('should hand back the whole plan in its new sequence', () => {
        expect(reordered(steps, stepId(3), -1)).toEqual([stepId(1), stepId(3), stepId(2)]);
    });

    it('should list every step exactly once', () => {
        const order = reordered(steps, stepId(2), 1);
        expect(new Set(order).size).toBe(steps.length);
    });

    it('should move a step later just as readily', () => {
        expect(reordered(steps, stepId(1), 1)).toEqual([stepId(2), stepId(1), stepId(3)]);
    });

    it('should do nothing rather than refuse when the first step is moved earlier', () => {
        expect(reordered(steps, stepId(1), -1)).toEqual([stepId(1), stepId(2), stepId(3)]);
    });

    it('should do nothing rather than refuse when the last step is moved later', () => {
        expect(reordered(steps, stepId(3), 1)).toEqual([stepId(1), stepId(2), stepId(3)]);
    });

    it('should leave the order alone when the step is not part of the plan', () => {
        expect(reordered(steps, stepId(9), -1)).toEqual([stepId(1), stepId(2), stepId(3)]);
    });
});
