import { describe, expect, it } from 'vitest';

import { hasAnyProtein, mainIngredientsIn, occasionsIn } from '../../kitchenTags';

/*
 * The registry is filled in as the household learns — a dish is typically made five times before
 * anyone gets round to tagging it — so "nothing has been said" is the ordinary state and not a
 * failure. A projection that never wrote the field at all hands the frontend `undefined` rather than
 * zero, which is a second way of saying the same thing and must read the same.
 */
describe('when reading the occasions a dish suits and nobody has said when it suits', () => {
    it('should name nothing for an explicit zero', () => {
        expect(occasionsIn(0)).toEqual([]);
    });

    it('should name nothing for a field that never projected', () => {
        expect(occasionsIn(undefined)).toEqual([]);
    });

    it('should name no protein either', () => {
        expect(mainIngredientsIn(undefined)).toEqual([]);
    });

    it('should not read an unwritten field as a protein having been recorded', () => {
        expect(hasAnyProtein(undefined)).toBe(false);
        expect(hasAnyProtein(0)).toBe(false);
    });
});
