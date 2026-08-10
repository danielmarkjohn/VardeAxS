import { describe, expect, it } from 'vitest';

import { storableValues } from '../../formDrafts';

/*
 * Primitives only, and the dropping is deliberate rather than a limitation of JSON.
 *
 * A form hands over its whole state object, which on these screens routinely contains a `Guid`, a
 * tag selection, a callback or a query result. Writing one down produces a draft that restores as
 * `{}` or as `"[object Object]"` — silently, one build after the shape changed. Dropping it here is
 * the loud version of the same outcome, and it is what lets a call site pass its state without
 * having to be careful, which is the thing that stops happening.
 */
describe('when deciding what may be written down and a value is not a plain one', () => {
    it('should keep strings, numbers and booleans', () => {
        expect(storableValues({ title: 'Vaske bilen', reward: 25, isSharedWork: true })).toEqual({
            title: 'Vaske bilen',
            reward: 25,
            isSharedWork: true,
        });
    });

    it('should keep a zero and an empty string, which are answers rather than absences', () => {
        expect(storableValues({ reward: 0, note: '' })).toEqual({ reward: 0, note: '' });
    });

    it('should drop an object, which is what a Guid and a tag selection both are', () => {
        expect(storableValues({ title: 'x', assignedTo: { toString: () => 'abc' } })).toEqual({
            title: 'x',
        });
    });

    it('should drop an array', () => {
        expect(storableValues({ title: 'x', occasions: ['weekday'] })).toEqual({ title: 'x' });
    });

    it('should drop a function', () => {
        expect(storableValues({ title: 'x', onChange: () => undefined })).toEqual({ title: 'x' });
    });

    it('should drop an unset optional rather than storing it as nothing', () => {
        expect(storableValues({ title: 'x', kind: undefined })).toEqual({ title: 'x' });
    });

    it('should drop a number JSON cannot carry', () => {
        // Both survive `typeof value === 'number'` and both come back out of JSON as null, which
        // would decode to a dropped field one session later rather than now.
        expect(storableValues({ a: Number.NaN, b: Number.POSITIVE_INFINITY, c: 1 })).toEqual({
            c: 1,
        });
    });
});
