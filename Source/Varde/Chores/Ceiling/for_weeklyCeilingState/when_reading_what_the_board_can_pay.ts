import { describe, expect, it } from 'vitest';

import { readCeiling, type WeeklyCeilingLike } from '../weeklyCeilingState';

const answered = (ceiling: Partial<WeeklyCeilingLike>) =>
    readCeiling({
        ceiling: { now: 0, whenFullyUnlocked: 0, payingChores: 0, lockedChores: 0, ...ceiling },
        isPerforming: false,
        isSuccess: true,
    });

describe('when reading what the board can pay and the query has not answered yet', () => {
    // The generated query hands out `{} as any` until the first answer lands, so this is the first
    // frame of every render of this note rather than an edge case.
    const note = readCeiling({ ceiling: undefined, isPerforming: true, isSuccess: false });

    it('should count an absent figure as nothing rather than NaN', () => {
        expect(note.now).toBe(0);
        expect(note.whenFullyUnlocked).toBe(0);
    });

    it('should keep the note off the screen instead of showing a zero that corrects itself', () => {
        // A ceiling flicking from 0 to 240 puts the reassuring number on screen exactly long enough
        // to be read.
        expect(note.isWaiting).toBe(true);
    });
});

describe('when reading what the board can pay and the query came back refused', () => {
    // ⚠ The case that made `isSuccess` necessary. A refusal carries the same empty payload as a
    // board with no paid work on it, so without it the note answers a failed request with "Nothing
    // on this board pays anything yet" — a confident false statement rather than a silent failure,
    // and the parent has no way to tell the two apart.
    const note = readCeiling({ ceiling: {}, isPerforming: false, isSuccess: false });

    it('should say nothing rather than report a figure it does not have', () => {
        expect(note.isWaiting).toBe(true);
    });
});

describe('when reading what the board can pay and a figure already on screen is refetched', () => {
    const note = readCeiling({
        ceiling: { now: 90, whenFullyUnlocked: 90 },
        isPerforming: true,
        isSuccess: true,
    });

    it('should hold the figure rather than blink it out and back', () => {
        expect(note.isWaiting).toBe(false);
        expect(note.now).toBe(90);
    });
});

describe('when reading what the board can pay and every field is missing from the answer', () => {
    const note = readCeiling({ ceiling: {}, isPerforming: false, isSuccess: true });

    it('should read a board that has said nothing as paying nothing', () => {
        expect(note.paysAnything).toBe(false);
    });

    it('should draw the note anyway once the answer is in', () => {
        expect(note.isWaiting).toBe(false);
    });
});

describe('when reading what the board can pay and nothing on it carries money', () => {
    const note = answered({});

    it('should say the board pays nothing', () => {
        expect(note.paysAnything).toBe(false);
    });

    it('should have no second figure to offer', () => {
        expect(note.growsFurther).toBe(false);
    });
});

describe('when reading what the board can pay and the ladder is holding work back', () => {
    const note = answered({ now: 90, whenFullyUnlocked: 240, payingChores: 2, lockedChores: 3 });

    it('should keep both figures', () => {
        expect(note.now).toBe(90);
        expect(note.whenFullyUnlocked).toBe(240);
    });

    it('should offer the second figure beside the first', () => {
        expect(note.growsFurther).toBe(true);
    });

    it('should carry what is waiting further up the ladder', () => {
        expect(note.lockedChores).toBe(3);
    });
});

describe('when reading what the board can pay and everything on it is already unlocked', () => {
    const note = answered({ now: 90, whenFullyUnlocked: 90, payingChores: 2 });

    it('should not offer a second figure that says the same thing', () => {
        // Two figures that agree are one figure printed twice, and the second reads as a distinction
        // the parent has to work out.
        expect(note.growsFurther).toBe(false);
    });

    it('should still say the board pays something', () => {
        expect(note.paysAnything).toBe(true);
    });
});

describe('when reading what the board can pay and the wire sends something impossible', () => {
    it('should never show a negative ceiling', () => {
        expect(answered({ now: -10, whenFullyUnlocked: -10 }).now).toBe(0);
    });

    it('should never let the second figure fall below the first', () => {
        // Only reachable through a stale proxy or a half-applied answer, and the honest reading is
        // that the board grows to at least what it already pays — never that it shrinks.
        const note = answered({ now: 120, whenFullyUnlocked: 40 });
        expect(note.whenFullyUnlocked).toBe(120);
        expect(note.growsFurther).toBe(false);
    });
});
