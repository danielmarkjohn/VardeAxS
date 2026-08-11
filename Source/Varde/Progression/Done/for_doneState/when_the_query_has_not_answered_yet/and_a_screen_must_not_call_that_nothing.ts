import { describe, expect, it } from 'vitest';

import { hasAnswered, rowsOf } from '../../doneState';
import { aDoneList, anEntry, theQueryDefault } from '../given/done';

/*
 * ⚠ The dangerous default is the one indistinguishable from a real, ordinary answer, and this screen
 * has exactly that shape: "no rows" is a genuine answer for a brand-new member. So a section drawing
 * its empty state off the rows alone tells a member with a full history that she has done nothing,
 * for as long as the query takes — on the screen she opened to look at what she has done.
 *
 * `memberId` is the probe because the server sets it on every answer including the empty one, and
 * nothing sets it on the default. It is on the read model for this reason as much as for any other.
 */
describe('when the query has not answered yet', () => {
    it('should say so rather than reporting an empty history', () => {
        expect(hasAnswered(theQueryDefault)).toBe(false);
    });

    it('should still hand the screen a list to render, rather than nothing at all', () => {
        expect(rowsOf(theQueryDefault)).toEqual([]);
    });

    it('should survive a data value that is not there at all', () => {
        expect(hasAnswered(undefined)).toBe(false);
        expect(rowsOf(undefined)).toEqual([]);
    });

    it('should call a genuinely empty answer an answer', () => {
        // The distinction the whole module exists for: this member really has done nothing, and the
        // screen may say so. She is told the truth; the one above is told to wait.
        expect(hasAnswered(aDoneList([]))).toBe(true);
    });

    it('should call an answer with something in it an answer', () => {
        expect(hasAnswered(aDoneList([anEntry()]))).toBe(true);
    });
});
