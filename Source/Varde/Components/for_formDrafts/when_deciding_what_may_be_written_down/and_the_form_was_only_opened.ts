import { describe, expect, it } from 'vitest';

import { holdsSomethingTyped, storableValues } from '../../formDrafts';

/*
 * A form that was opened, looked at and left is not a draft.
 *
 * Writing one leaves a key for every screen the household ever glanced at, and each of those then
 * has to be restored, noticed and dismissed — which is the executive-function cost this feature
 * exists to remove, handed back with interest. The comparison is against the form's own starting
 * values rather than against emptiness, because "Oppdrag, opens at level 1, 10 experience" is what
 * the chore form shows before anybody touches it.
 */
describe('when deciding what may be written down and the form was only opened', () => {
    const opening = { title: '', kind: 1, unlocksAt: 1, reward: 0, experience: 10 };

    it('should not count a form sitting exactly as it opened', () => {
        expect(holdsSomethingTyped(opening, opening)).toBe(false);
    });

    it('should count a single field moved off its starting value', () => {
        expect(holdsSomethingTyped({ ...opening, reward: 25 }, opening)).toBe(true);
    });

    it('should count a title typed into an empty box', () => {
        expect(holdsSomethingTyped({ ...opening, title: 'Vaske bilen' }, opening)).toBe(true);
    });

    it('should not count whitespace as something typed', () => {
        // The server would refuse it and the board would show a line reading as blank, so a draft
        // holding only spaces is a key nobody can ever use.
        expect(holdsSomethingTyped({ ...opening, title: '   ' }, opening)).toBe(false);
    });

    it('should count a value the form has no starting value for', () => {
        expect(holdsSomethingTyped({ note: 'ring rørleggeren' }, opening)).toBe(true);
    });

    it('should count nothing at all when the form was given no starting values', () => {
        expect(holdsSomethingTyped({})).toBe(false);
    });

    it('should not count a field the draft was never allowed to hold', () => {
        // A parent who typed only a PIN has typed nothing this feature may remember, so there must
        // be no key rather than an empty one.
        expect(holdsSomethingTyped(storableValues({ name: '', pin: '1234' }), { name: '' })).toBe(
            false
        );
    });
});
