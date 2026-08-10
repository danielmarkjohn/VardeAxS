import { describe, expect, it } from 'vitest';

import { tonightShortlistOf } from '../../tonightState';

/*
 * The generated query hands back `{}` as its default value, so before the server answers every count
 * on the read model reads as nought — which is indistinguishable from an empty kitchen book. The
 * server's own day is the arrival marker for that reason, the same way `hasWeek` reads the week's
 * Monday next door.
 *
 * Getting this wrong is not a cosmetic bug: it puts "no dinners in the kitchen book yet" on the wall
 * for a moment on every single load, in a house whose book is full.
 */
describe('when reading the shortlist and it has not arrived yet', () => {
    it('should say nothing about the kitchen book until the server has answered', () => {
        expect(tonightShortlistOf(undefined).state).toBe('loading');
        expect(tonightShortlistOf({}).state).toBe('loading');
    });

    it('should treat the unset-day sentinel as not having arrived', () => {
        expect(tonightShortlistOf({ on: { year: 1, month: 1, day: 1 } }).state).toBe('loading');
    });

    it('should offer nothing while it waits', () => {
        expect(tonightShortlistOf({ options: [] }).rows).toEqual([]);
    });
});
