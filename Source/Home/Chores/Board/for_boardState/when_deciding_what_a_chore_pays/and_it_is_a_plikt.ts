import { describe, expect, it } from 'vitest';

import { buildBoard, rewardOf } from '../../boardState';
import { aDueChore, anEntry, aPlikt } from '../given/entries';
import { ChoreKind } from '../../../ChoreKind';

/*
 * `undefined` and `0` are different claims, and the card renders them differently. A plikt shows no
 * money AT ALL; `0 kr` would say "this one pays nothing", which invites precisely the comparison
 * with the oppdrag beside it that the plikt/oppdrag split exists to prevent.
 */
describe('when deciding what a chore pays and it is a plikt', () => {
    it('should have nothing to say about money', () => {
        expect(rewardOf(aPlikt(1))).toBeUndefined();
    });

    it('should still say what an oppdrag pays', () => {
        expect(rewardOf(aDueChore(2))).toBe(6);
    });

    it('should carry the absence all the way onto the card', () => {
        const groups = buildBoard([aPlikt(1)]);

        expect(groups.due[0].reward).toBeUndefined();
    });

    it('should read the kind rather than the amount, so a worthless oppdrag stays an oppdrag', () => {
        // A definition mistake a parent can see and fix, rather than one silently reclassified.
        expect(rewardOf(anEntry({ kind: ChoreKind.oppdrag, reward: 0 }))).toBe(0);
    });
});
