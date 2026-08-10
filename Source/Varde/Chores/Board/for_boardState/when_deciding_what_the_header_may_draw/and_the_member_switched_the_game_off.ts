import { describe, expect, it } from 'vitest';

import { boardChrome } from '../../boardState';

describe('when deciding what the header may draw and the member switched the game off', () => {
    const optedOut = boardChrome({ showsLevels: false, showsStreak: false });

    it('should draw no streak flame', () => {
        expect(optedOut.showsFlame).toBe(false);
    });

    it('should draw no level badge or experience bar', () => {
        expect(optedOut.showsLadder).toBe(false);
    });

    it('should decide from the preference and never from the number beside it', () => {
        // The regression this spec exists for. The server zeroes `streak` and floors `level` for a
        // member who opted out, so a header that reads those values instead of these flags draws a
        // cold flame and "Level 1" — the two mechanics she declined, above the fold, every morning.
        // A zero is not an absence, which is why the opted-in case below must go the other way.
        expect(boardChrome({ showsLevels: false, showsStreak: false })).toEqual({
            showsFlame: false,
            showsLadder: false,
        });
    });

    it('should still draw the flame for a member who opted in and is on nothing today', () => {
        // A cold flame she chose is a fact about her week. A cold flame she never chose is an
        // advertisement for a mechanic she turned off, and only one of those belongs on her board.
        expect(boardChrome({ showsLevels: true, showsStreak: true }).showsFlame).toBe(true);
    });

    it('should let the two switches move independently', () => {
        expect(boardChrome({ showsLevels: true, showsStreak: false })).toEqual({
            showsFlame: false,
            showsLadder: true,
        });
        expect(boardChrome({ showsLevels: false, showsStreak: true })).toEqual({
            showsFlame: true,
            showsLadder: false,
        });
    });
});
