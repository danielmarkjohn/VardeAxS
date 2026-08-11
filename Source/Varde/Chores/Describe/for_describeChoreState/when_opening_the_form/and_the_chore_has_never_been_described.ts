import { describe, expect, it } from 'vitest';

import { emptyDraft, openingDraft, saysAnything, stepRows } from '../../describeChoreState';

describe('when opening the description form and the chore has never been described', () => {
    it('should open every field empty', () => {
        expect(openingDraft(undefined)).toEqual(emptyDraft);
    });

    it('should offer one empty row to type a step into', () => {
        // The whole "add a step" affordance. There is no button: a parent types into the blank line
        // and another appears, which is how a list on paper works and costs no explanation.
        expect(stepRows([])).toEqual(['']);
    });

    it('should say the chore has nothing to show yet', () => {
        expect(saysAnything(undefined)).toBe(false);
    });
});
