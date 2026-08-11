import { describe, expect, it } from 'vitest';

import { reachOf, unreachableAfterMs } from '../../queryReachState';

describe('when a query has not come back and the screen is waiting on it', () => {
    it('should say nothing at all while the answer is still plausibly on its way', () => {
        expect(reachOf(true, 0)).toBe('waiting');
        expect(reachOf(true, unreachableAfterMs - 1)).toBe('waiting');
    });

    it('should say the house is not answering once the wait is up', () => {
        expect(reachOf(true, unreachableAfterMs)).toBe('unreachable');
        expect(reachOf(true, unreachableAfterMs * 10)).toBe('unreachable');
    });

    it('should take a shorter deadline from a screen that wants one', () => {
        expect(reachOf(true, 3_000, 2_000)).toBe('unreachable');
        expect(reachOf(true, 3_000, 30_000)).toBe('waiting');
    });

    it('should never trip on a wait that has not started', () => {
        // A clock that goes backwards — a device waking, a timer firing early — must not be read as
        // a wait that is over. The screen has no answer either way, and the honest reading of a
        // negative elapsed is "no time has passed", not "the house is gone".
        expect(reachOf(true, -5_000)).toBe('waiting');
    });
});

describe('when a query has come back', () => {
    it('should say so whatever it said', () => {
        // The server's verdict is the server's to give. Refused, unauthorized, empty or full, an
        // answer is an answer — this module only ever separates an answer from no answer.
        expect(reachOf(false, 0)).toBe('answered');
    });

    it('should say so even when it took longer than the deadline', () => {
        // The deadline is not a timeout: nothing is cancelled, so a late answer still lands. A
        // screen that has its data must never go on claiming the house is unreachable.
        expect(reachOf(false, unreachableAfterMs * 100)).toBe('answered');
    });
});
