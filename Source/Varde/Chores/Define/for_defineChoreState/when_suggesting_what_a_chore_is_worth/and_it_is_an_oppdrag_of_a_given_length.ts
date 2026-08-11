import { describe, expect, it } from 'vitest';

import { ChoreKind } from '../../../ChoreKind';
import {
    kronerPerMinute,
    longestChoreInMinutes,
    maximumSuggestedReward,
    suggestedReward,
} from '../../defineChoreState';

describe('when suggesting what a chore is worth and it is an oppdrag of a given length', () => {
    /*
     * The household's own published ladder, pinned as a table rather than spot-checked.
     *
     * These four rungs are named in `UnlockLadder`'s remarks as guidance for whoever writes the
     * chores, and `Development/SeedContent.cs` prices all four at exactly these numbers. The rate is
     * calibrated against them, so this is the spec that goes red if somebody changes the rate without
     * noticing it has stopped agreeing with the ladder it was derived from.
     */
    const ladder: readonly (readonly [string, number, number])[] = [
        ['sortere sokker', 5, 5],
        ['støvsuge stua', 10, 10],
        ['vaske bilen', 15, 15],
        ['helgevask av badet', 25, 25],
    ];

    it.each(ladder)('should price %s at what the household pays for it', (_name, minutes, kroner) => {
        expect(suggestedReward(ChoreKind.oppdrag, minutes)).toBe(kroner);
    });

    it('should suggest whole kroner rather than a fraction of one', () => {
        // Half a minute either side of a krone. RewardAmount is an int, so a suggestion carrying a
        // decimal is not a value the command can hold at all.
        expect(suggestedReward(ChoreKind.oppdrag, 7.4)).toBe(7);
        expect(suggestedReward(ChoreKind.oppdrag, 7.6)).toBe(8);
        expect(Number.isInteger(suggestedReward(ChoreKind.oppdrag, 0.6))).toBe(true);
    });

    it('should round up rather than down, so a suggestion is never quietly mean', () => {
        expect(suggestedReward(ChoreKind.oppdrag, 0.5)).toBe(1);
    });

    it('should stay inside what the server will accept, however long the chore is said to take', () => {
        expect(suggestedReward(ChoreKind.oppdrag, 100000)).toBeLessThanOrEqual(
            maximumSuggestedReward
        );
        expect(suggestedReward(ChoreKind.oppdrag, 100000)).toBe(
            longestChoreInMinutes * kronerPerMinute
        );
    });
});
