import { describe, expect, it } from 'vitest';

import { openingDraft, saysAnything, stepRows } from '../../describeChoreState';
import { aDescribedChore } from '../given/a_described_chore';

describe('when opening the description form and the chore already says something', () => {
    const description = aDescribedChore({
        firstMove: 'åpne luka',
        steps: ['ta ut det reine', 'sett inn det skitne'],
        doneLooksLike: 'ingen tallerkener på benken',
        whyItMatters: 'Så vi kan spise sammen ved bordet',
    });

    /*
     * ⚠ The spec this whole module exists for. `Describe` replaces all four fields at once, so a form
     * that opened empty would send four empty ones the moment a parent came back only to reword the
     * reason — deleting the steps and the first move, on a child's card, days before anybody noticed.
     */
    it('should open holding everything that is already stored', () => {
        expect(openingDraft(description)).toEqual({
            firstMove: 'åpne luka',
            doneLooksLike: 'ingen tallerkener på benken',
            whyItMatters: 'Så vi kan spise sammen ved bordet',
        });
    });

    it('should draw the stored steps with an empty row after them', () => {
        expect(stepRows(description.steps)).toEqual(['ta ut det reine', 'sett inn det skitne', '']);
    });

    it('should say the chore has something to show', () => {
        expect(saysAnything(description)).toBe(true);
    });

    it('should say a chore carrying nothing but a reason still has something to show', () => {
        expect(saysAnything(aDescribedChore({ whyItMatters: 'Så vi rekker bussen' }))).toBe(true);
    });

    it('should say a description whose every field was cleared has nothing to show', () => {
        // A real state, and a different one from having no description at all: a parent opened the
        // form and emptied it. The button has to go back to saying "Describe".
        expect(saysAnything(aDescribedChore())).toBe(false);
    });
});
