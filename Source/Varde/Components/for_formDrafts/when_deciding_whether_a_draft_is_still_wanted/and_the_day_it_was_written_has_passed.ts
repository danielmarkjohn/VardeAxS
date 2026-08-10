import { describe, expect, it } from 'vitest';

import { draftFromStore, draftLifetimeMs, draftToStore, isDraftStillWanted } from '../../formDrafts';

/*
 * A draft that outlives its usefulness is its own bug.
 *
 * The argument for restoring it at all — §1.3, re-entry costs as much as entry — runs in reverse
 * once the context is gone. Past the day, what is restored is not a head start: the parent has to
 * read something they do not remember writing, decide whether they still mean it, and clear it.
 * That is a demand, which is the cost the whole feature exists to remove. The parent who abandoned
 * a chore in March must not meet it in June.
 */
describe('when deciding whether a draft is still wanted and the day it was written has passed', () => {
    const written = Date.parse('2026-08-10T18:00:00Z');

    it('should want one written a moment ago', () => {
        expect(isDraftStillWanted(written, written + 1_000)).toBe(true);
    });

    it('should want one written before dinner when the parent comes back the next morning', () => {
        expect(isDraftStillWanted(written, written + 13 * 60 * 60 * 1000)).toBe(true);
    });

    it('should refuse one a day old', () => {
        expect(isDraftStillWanted(written, written + draftLifetimeMs)).toBe(false);
    });

    it('should refuse the one abandoned in March and met in June', () => {
        expect(isDraftStillWanted(written, written + 90 * 24 * 60 * 60 * 1000)).toBe(false);
    });

    it('should refuse one stamped in the future', () => {
        // Not paranoia: a tablet whose clock was wrong when the draft was written and right
        // afterwards leaves a draft that, without this, never expires at all.
        expect(isDraftStillWanted(written + 1, written)).toBe(false);
    });

    it('should refuse a timestamp that is not a number at all', () => {
        expect(isDraftStillWanted(Number.NaN, written)).toBe(false);
        expect(isDraftStillWanted(written, Number.NaN)).toBe(false);
    });

    it('should refuse to hand back an expired draft even under the right key', () => {
        const member = 'a1f0c2e4-0000-4000-8000-000000000001';
        const stale = JSON.stringify(
            draftToStore('chores.define', member, { title: 'Vaske bilen' }, written)
        );

        expect(
            draftFromStore(stale, {
                form: 'chores.define',
                memberId: member,
                nowMs: written + draftLifetimeMs + 1,
            })
        ).toBeUndefined();
    });
});
