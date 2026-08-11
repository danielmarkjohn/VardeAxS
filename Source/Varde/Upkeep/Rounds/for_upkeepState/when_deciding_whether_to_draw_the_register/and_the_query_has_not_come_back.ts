import { describe, expect, it } from 'vitest';

import { upkeepGate } from '../../upkeepState';

describe('when deciding whether to draw the register and the query has not come back', () => {
    it('should wait rather than say the household looks after nothing', () => {
        expect(upkeepGate({ hasAnswered: false, hasRounds: false, unreachable: false })).toBe(
            'waiting'
        );
    });

    it('should say the house is not answering once the wait has run out', () => {
        expect(upkeepGate({ hasAnswered: false, hasRounds: false, unreachable: true })).toBe(
            'noAnswer'
        );
    });

    /*
     * A household that answered and really has written nothing down is the case the empty state was
     * written for. The guard exists to keep an unanswered query out of that sentence, never to
     * suppress it when it is true.
     */
    it('should still invite a first entry when the answer really is an empty register', () => {
        expect(upkeepGate({ hasAnswered: true, hasRounds: false, unreachable: false })).toBe(
            'register'
        );
    });

    it('should draw the register once it holds something', () => {
        expect(upkeepGate({ hasAnswered: true, hasRounds: true, unreachable: false })).toBe(
            'register'
        );
    });

    /*
     * ⚠ Rows in hand outrank the deadline. A refresh that fails after a tick leaves the previous
     * register on screen with the clock running, and blanking it would throw away the best guide the
     * house has over a query that already answered once.
     */
    it('should keep what it already holds rather than replacing it with a notice', () => {
        expect(upkeepGate({ hasAnswered: false, hasRounds: true, unreachable: true })).toBe(
            'register'
        );
    });
});
