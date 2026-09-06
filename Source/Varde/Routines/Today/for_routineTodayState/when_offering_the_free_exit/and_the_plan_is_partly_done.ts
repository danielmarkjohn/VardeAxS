import { describe, expect, it } from 'vitest';

import { mayFinishForNow } from '../../routineTodayState';

describe('when offering the free exit and the plan is partly done', () => {
    it('offers it after a routine has started', () => {
        expect(mayFinishForNow({ stepsDone: 2, isFinished: false })).toBe(true);
    });

    it('does not suggest stopping before anything has happened', () => {
        expect(mayFinishForNow({ stepsDone: 0, isFinished: false })).toBe(false);
    });

    it('does not repeat the acknowledgement after the routine is finished', () => {
        expect(mayFinishForNow({ stepsDone: 3, isFinished: true })).toBe(false);
    });
});
