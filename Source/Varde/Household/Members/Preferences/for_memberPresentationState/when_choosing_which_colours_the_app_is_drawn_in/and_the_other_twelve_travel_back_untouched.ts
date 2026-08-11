import { describe, expect, it } from 'vitest';

import { presentationOf, withLook } from '../../memberPresentationState';
import { preferences } from '../given/preferences';

/*
 * `Set` replaces every dimension at once and is deliberately not a delta, so the only interesting
 * question about changing one is what happens to the other twelve. The builder holds every dimension
 * at a deliberately un-default value, which is what makes this assertion worth making: a payload
 * rebuilt from defaults would look identical to a preserved one if the builder held defaults.
 */
describe('when choosing which colours the app is drawn in and the other twelve travel back untouched', () => {
    const current = preferences();
    const wanted = withLook(current, 'rose');

    it('should carry the look she tapped', () => {
        expect(wanted.look).toBe(2);
    });

    it('should leave every other dimension exactly as it arrived', () => {
        expect({ ...wanted, look: current.look }).toEqual(current);
    });

    /*
     * ⚠ The assertion that keeps the two colour axes apart. `palette` is a chroma axis whose job is
     * to turn stimulus down; a look points the other way. If a later change folds them into one
     * setting, this is what goes red — and what that change would really be doing is telling a child
     * who needs low stimulus to choose between her sensory need and her taste.
     */
    it('should not disturb how quiet the colours are', () => {
        expect(wanted.palette).toBe(current.palette);
    });

    it('should let her have pink and quiet at the same time', () => {
        const presentation = presentationOf(wanted);
        expect(presentation?.look).toBe('rose');
        expect(presentation?.lowStimulus).toBe(true);
    });
});
