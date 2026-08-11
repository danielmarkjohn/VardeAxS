import { describe, expect, it } from 'vitest';

import { catalogGate } from '../../routineCatalogState';

describe('when deciding whether to draw the catalogue and nothing has answered yet', () => {
    it('should wait rather than call the household routine-less', () => {
        expect(
            catalogGate({ hasAnswered: false, hasGroups: false, unreachable: false })
        ).toBe('waiting');
    });

    it('should say the house is not answering once the wait has run out', () => {
        expect(
            catalogGate({ hasAnswered: false, hasGroups: false, unreachable: true })
        ).toBe('noAnswer');
    });

    it('should draw the catalogue as soon as a query has come back, even holding nothing', () => {
        expect(
            catalogGate({ hasAnswered: true, hasGroups: false, unreachable: false })
        ).toBe('catalogue');
    });

    /*
     * A household that answered with members but no routines is the case the screen's empty state
     * was written for, and it must survive the guard — the guard exists to keep an *unanswered*
     * query out of that sentence, not to suppress it when it is true.
     */
    it('should still draw the catalogue when the answer really is a household with no routines', () => {
        expect(
            catalogGate({ hasAnswered: true, hasGroups: true, unreachable: false })
        ).toBe('catalogue');
    });

    /*
     * ⚠ Groups without an answer means the stream delivered something and the flag has not caught
     * up. Drawing what the household has beats blanking it — a stale catalogue is still the best
     * guide the house has.
     */
    it('should prefer what it already holds over a notice when the deadline has passed', () => {
        expect(
            catalogGate({ hasAnswered: false, hasGroups: true, unreachable: true })
        ).toBe('catalogue');
    });
});
