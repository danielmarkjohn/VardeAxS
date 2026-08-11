import { describe, expect, it } from 'vitest';

import { boardDensityFor, boardFullDensityFloor } from '../../boardState';

describe('when deciding how large the reward half may draw and the frame is measured', () => {
    it('should draw full on a frame that can seat the furniture and a whole chore', () => {
        expect(boardDensityFor(boardFullDensityFloor)).toBe('full');
        expect(boardDensityFor(boardFullDensityFloor + 1)).toBe('full');
    });

    it('should draw compact one pixel below the floor', () => {
        // The boundary is asserted from both sides deliberately. A rule that only ever sees frames
        // far from its threshold passes whether the comparison is `>`, `>=` or the wrong way round.
        expect(boardDensityFor(boardFullDensityFloor - 1)).toBe('compact');
    });

    it('should draw compact on both wall tablets this app has been measured on', () => {
        // The frames, measured in a browser on 2026-08-11: the shell is the viewport less the
        // household door, and the column is the shell less its own padding. Neither can seat the
        // full-size furniture and a whole 220 px card, which is why both drew zero whole chores.
        expect(boardDensityFor(670)).toBe('compact'); // 1280x800
        expect(boardDensityFor(470)).toBe('compact'); // 1024x600
    });

    it('should draw compact when nothing has been measured yet', () => {
        // ⚠ The direction of this default is the decision, not an afterthought. Compact furniture is
        // usable at every size this app runs at and full furniture is not — at 1024x600 it puts the
        // way out below the fold. So a measurement that never arrives must fail towards the smaller
        // header, or "unmeasured" becomes indistinguishable from the defect this rule ends.
        expect(boardDensityFor(undefined)).toBe('compact');
    });

    it('should draw compact for a frame of no height at all', () => {
        // A frame measured at 0 is a frame that has not been laid out, not a very short one. It has
        // to land on the safe side for the same reason `undefined` does.
        expect(boardDensityFor(0)).toBe('compact');
    });

    it('should draw full on a frame with room to spare', () => {
        // The positive control for the rule itself: without this, every assertion above is satisfied
        // by a function that returns 'compact' unconditionally, which would pass the whole file and
        // silently shrink the reward half on a screen that had room for it.
        expect(boardDensityFor(1270)).toBe('full'); // 1024x1400, the tall control
    });
});
