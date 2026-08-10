import { describe, expect, it } from 'vitest';

import { draftLaidOver } from '../../formDrafts';

/*
 * What a form opens on: its own starting values, with whatever survived laid over the top.
 *
 * The rule is narrow on purpose. A draft is JSON written by a build that may no longer exist, so it
 * may name a field the form has dropped, or hold a string where the form now expects a number. Both
 * type-check — everything out of JSON does — and both then render wrong, in a form a parent is
 * about to press Save on. Only a key the form still has, holding the same kind of thing it expects,
 * is taken.
 */
describe('when opening a form on a kept draft and the form has changed shape since', () => {
    const opening = { title: '', reward: 0, isSharedWork: false };

    it('should open on the starting values when there is no draft', () => {
        expect(draftLaidOver(opening, undefined)).toBe(opening);
    });

    it('should lay what was typed over the starting values', () => {
        expect(draftLaidOver(opening, { title: 'Vaske bilen', reward: 25 })).toEqual({
            title: 'Vaske bilen',
            reward: 25,
            isSharedWork: false,
        });
    });

    it('should ignore a field the form no longer has', () => {
        expect(draftLaidOver(opening, { title: 'x', retiredField: 'y' })).toEqual({
            title: 'x',
            reward: 0,
            isSharedWork: false,
        });
    });

    it('should ignore a value of the wrong kind rather than putting it in the field', () => {
        // A number field holding "25" renders, submits, and is wrong in a way nobody can see.
        expect(draftLaidOver(opening, { reward: '25' })).toEqual(opening);
        expect(draftLaidOver(opening, { title: 25 })).toEqual(opening);
        expect(draftLaidOver(opening, { isSharedWork: 1 })).toEqual(opening);
    });

    it('should never hand back the same object it was given when it changed something', () => {
        const laid = draftLaidOver(opening, { title: 'x' });
        expect(laid).not.toBe(opening);
        expect(opening.title).toBe('');
    });
});
