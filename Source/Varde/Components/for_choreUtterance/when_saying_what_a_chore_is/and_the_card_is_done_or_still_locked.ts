import { describe, expect, it } from 'vitest';

import { choreUtteranceApplies } from '../../choreUtterance';

/*
 * The sentence says «Ikke gjort ennå». That is a claim about the card, not a label on it, so it
 * stops being true the moment the chore is done — and was never true of one that is still locked.
 * `ChoreCard` already knows this: it only carries the sentence on its interactive branch. Anything
 * offering to speak the sentence has to be bound by the same rule, or a struck-through card is read
 * aloud as work still waiting.
 */
describe('when saying what a chore is and the card is done or still locked', () => {
    it('should describe a chore still to do', () => {
        expect(choreUtteranceApplies('due')).toBe(true);
    });

    it('should describe a chore that has been waiting since an earlier day', () => {
        expect(choreUtteranceApplies('overdue')).toBe(true);
    });

    it('should not describe a chore already done today', () => {
        expect(choreUtteranceApplies('done')).toBe(false);
    });

    it('should not describe a chore that has not unlocked yet', () => {
        expect(choreUtteranceApplies('locked')).toBe(false);
    });
});
