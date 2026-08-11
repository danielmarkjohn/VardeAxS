import { describe, expect, it } from 'vitest';

import { upcomingGate } from '../../upcomingState';

describe('when deciding whether the fortnight is clear and the query has not come back', () => {
    /*
     * ⚠ The measured defect: «Ingenting på vei.» on /house/upcoming with the upcoming routes
     * blocked, over a household holding five entries. This screen is on HouseShell, so the reader
     * who cannot know to doubt it is a child.
     */
    it('should wait rather than call the fortnight clear', () => {
        expect(upcomingGate({ hasAnswered: false, hasRows: false, unreachable: false })).toBe(
            'waiting'
        );
    });

    it('should say the house is not answering once the wait has run out', () => {
        expect(upcomingGate({ hasAnswered: false, hasRows: false, unreachable: true })).toBe(
            'noAnswer'
        );
    });

    /*
     * The quiet fortnight is real news and is kept. Unlike the catalogue screens, this panel's empty
     * state is something a household is glad to read — the guard exists to stop an outage borrowing
     * it, never to suppress it.
     */
    it('should still say the fortnight is clear when that is the answer', () => {
        expect(upcomingGate({ hasAnswered: true, hasRows: false, unreachable: false })).toBe(
            'empty'
        );
    });

    it('should draw the entries once any are in hand', () => {
        expect(upcomingGate({ hasAnswered: true, hasRows: true, unreachable: false })).toBe('rows');
    });

    it('should keep entries it already holds rather than replacing them with a notice', () => {
        expect(upcomingGate({ hasAnswered: false, hasRows: true, unreachable: true })).toBe('rows');
    });
});
