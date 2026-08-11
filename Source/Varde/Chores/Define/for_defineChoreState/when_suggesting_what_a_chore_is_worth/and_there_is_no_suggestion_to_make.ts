import { describe, expect, it } from 'vitest';

import { ChoreKind } from '../../../ChoreKind';
import { suggestedReward } from '../../defineChoreState';

describe('when suggesting what a chore is worth and there is no suggestion to make', () => {
    /*
     * The rule the whole calculator has to be inert under. A Plikt can never carry money, so the
     * answer here is not a small number — it is that the question does not apply. Zero would be a
     * price, and a price on a Plikt is the one thing the money model refuses.
     */
    it('should refuse to price a plikt at any length', () => {
        expect(suggestedReward(ChoreKind.plikt, 5)).toBeUndefined();
        expect(suggestedReward(ChoreKind.plikt, 60)).toBeUndefined();
    });

    it('should refuse to price a chore whose kind nobody has chosen yet', () => {
        expect(suggestedReward(ChoreKind.none, 10)).toBeUndefined();
    });

    /*
     * An unanswered question, which is the state the field is in every time the form opens. It must
     * leave the reward alone rather than writing a zero into it — a parent who has not said how long
     * a chore takes has not said it is worth nothing.
     */
    it('should leave the price alone until somebody has said how long it takes', () => {
        expect(suggestedReward(ChoreKind.oppdrag, 0)).toBeUndefined();
        expect(suggestedReward(ChoreKind.oppdrag, Number.NaN)).toBeUndefined();
    });

    it('should refuse a length that is not a length', () => {
        expect(suggestedReward(ChoreKind.oppdrag, -10)).toBeUndefined();
        expect(suggestedReward(ChoreKind.oppdrag, Number.POSITIVE_INFINITY)).toBeUndefined();
    });
});
