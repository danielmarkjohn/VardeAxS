import { describe, expect, it } from 'vitest';

import { canAddStep, maximumSteps, orderedSteps, suggestedWhen } from '../../routineCatalogState';
import { aStep } from '../given/catalog';

describe('when writing the next step and the plan already holds some', () => {
    const steps = orderedSteps([aStep(1, 0), aStep(2, 1)]);

    it('should offer the previous step’s så as the next step’s når', () => {
        expect(suggestedWhen(steps)).toBe('så nummer 2');
    });

    it('should offer nothing for the first step of an empty plan', () => {
        expect(suggestedWhen([])).toBeUndefined();
    });

    it('should offer nothing when the previous step’s så is blank', () => {
        const blank = orderedSteps([{ ...aStep(1, 0), then: '   ' }]);
        expect(suggestedWhen(blank)).toBeUndefined();
    });

    it('should let another step be written while the plan is short of seven', () => {
        expect(canAddStep(steps)).toBe(true);
    });

    it('should stop offering another step once the plan holds seven', () => {
        const full = orderedSteps(
            Array.from({ length: maximumSteps }, (_, index) => aStep(index + 1, index))
        );
        expect(canAddStep(full)).toBe(false);
    });

    it('should hold the cap at the number the server holds it at', () => {
        expect(maximumSteps).toBe(7);
    });
});
