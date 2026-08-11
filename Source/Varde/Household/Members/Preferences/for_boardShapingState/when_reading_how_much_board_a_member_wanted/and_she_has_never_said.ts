import { describe, expect, it } from 'vitest';

import { boardCapChoiceOf, capInForce, defaultBoardCap } from '../../boardShapingState';

/*
 * `BoardCap.Nothing` is zero and means "nobody has stated a cap", which the server's own resolver
 * turns into `BoardCap.Default`. Reading the zero literally would draw a board with nothing on it —
 * the one reading that is certainly wrong, because it is the value every member carries before they
 * have expressed any opinion at all.
 */
describe('when reading how much board a member wanted and she has never said', () => {
    it('should draw the six cards the household starts everybody on', () => {
        expect(capInForce(0)).toBe(defaultBoardCap);
        expect(defaultBoardCap).toBe(6);
    });

    it('should light the six on the control rather than leaving it blank', () => {
        expect(boardCapChoiceOf(0)).toBe('six');
    });

    it('should read a value it could never have written the same forgiving way', () => {
        // Negative and non-finite cannot be posted — `SetValidator` refuses a negative cap and the
        // control only ever writes one of four numbers — so this arm exists for a record written by
        // something else. A board showing nothing is never what anybody meant by any of them.
        expect(capInForce(-4)).toBe(defaultBoardCap);
        expect(capInForce(Number.NaN)).toBe(defaultBoardCap);
    });
});
