import { describe, expect, it } from 'vitest';

import { buildBoard, choreIdOf } from '../../boardState';
import { aDoneChore, aDueChore, aLockedChore } from '../given/entries';

/*
 * Which cards offer «Ikke i dag», which is the rule the whole affordance rests on.
 *
 * The one that matters most is the second: a decline offered on finished work would let a child
 * "set aside" a chore she has already done and been paid for. The server would take it — nothing
 * in `DeclineValidator` refuses anything, deliberately — and `Board.SetAsideToday` would keep
 * drawing the card because completing wins, so the control would sit there doing nothing on the
 * one card where she had already succeeded. Nobody would report that.
 */
describe('when deciding which cards offer a decline and the board holds work at every stage', () => {
    const due = aDueChore(1);
    const done = aDoneChore(2);
    const locked = aLockedChore(3, 3);

    const groups = buildBoard([due, done, locked]);

    it('should offer it on a chore that is still to do', () => {
        expect(groups.due[0].canDecline).toBe(true);
    });

    it('should not offer it on a chore that is already done', () => {
        expect(groups.done[0].canDecline).toBe(false);
    });

    it('should not offer it on a chore that is still out of reach', () => {
        expect(groups.locked[0].canDecline).toBe(false);
    });

    it('should stop offering it the moment a completion starts celebrating', () => {
        const celebrating = buildBoard([due], { celebrating: [choreIdOf(due)] });

        expect(celebrating.due[0].canDecline).toBe(false);
    });

    it('should offer it again on a chore whose completion came back refused', () => {
        const refused = buildBoard([due], { failed: [choreIdOf(due)] });

        expect(refused.due[0].canDecline).toBe(true);
    });
});
