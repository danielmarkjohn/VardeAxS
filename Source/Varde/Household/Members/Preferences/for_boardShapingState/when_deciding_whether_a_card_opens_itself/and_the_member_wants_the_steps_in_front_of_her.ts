import { describe, expect, it } from 'vitest';

import { opensStepsByDefault, stepChoiceOf, stepVisibilityFor } from '../../boardShapingState';

/*
 * `StepVisibility` is three answers, not a switch. `Never` is already honoured on the server — the
 * steps do not leave it — so the only thing left for the browser to decide is whether a card starts
 * with its disclosure open, and exactly one of the three tiers says it should.
 */
describe('when deciding whether a card opens itself and the member wants the steps in front of her', () => {
    it('should open the card for the member who asked for them always', () => {
        expect(opensStepsByDefault(stepVisibilityFor.always)).toBe(true);
    });

    it('should leave the card shut for the two answers that are not always', () => {
        expect(opensStepsByDefault(stepVisibilityFor.onTap)).toBe(false);
        expect(opensStepsByDefault(stepVisibilityFor.never)).toBe(false);
    });

    it('should leave the card shut for a member who has never chosen', () => {
        // `StepVisibility.None` is zero and never a real answer. It arrives before the query has
        // returned, and a card that unfolded itself and folded up again a frame later is worse than
        // one that never moved.
        expect(opensStepsByDefault(0)).toBe(false);
    });

    it('should light the answer she chose on the control', () => {
        expect(stepChoiceOf(stepVisibilityFor.always)).toBe('always');
        expect(stepChoiceOf(stepVisibilityFor.onTap)).toBe('onTap');
        expect(stepChoiceOf(stepVisibilityFor.never)).toBe('never');
    });

    it('should never read an unrecognised answer as never', () => {
        // The fallback has to be `onTap`, and which fallback is not a matter of taste: `never` is
        // the tier whose effect is that the steps stop being sent at all, so guessing it would take
        // a household's written instructions off the board on the strength of a number nobody
        // recognised.
        expect(stepChoiceOf(0)).toBe('onTap');
        expect(stepChoiceOf(99)).toBe('onTap');
    });
});
