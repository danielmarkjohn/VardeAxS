import { describe, expect, it } from 'vitest';

import { buildBoard, choreIdOf, isBoardBare, totalsFor } from '../../boardState';
import { aDoneChore, aDueChore, choreId } from '../given/entries';

/*
 * What a decline does to the board, and — just as load-bearing — what it leaves behind.
 *
 * D10: the chore LEAVES today's board. It does not grey, it does not move under the done divider,
 * and there is no "skipped" band, because a visible pile of refusals is a scoreboard for refusals.
 * The last spec here is the guard on that: three bands, and never a fourth holding what was set
 * aside, which would be one `.length` away from "3 set aside today".
 */
describe('when setting a chore aside and it leaves today’s board', () => {
    const setAside = aDueChore(1);
    const other = aDueChore(2);

    const groups = buildBoard([setAside, other], { setAside: [choreIdOf(setAside)] });

    it('should take it off the board rather than moving it', () => {
        expect(groups.due.map(card => card.id)).toEqual([choreIdOf(other)]);
        expect(groups.done).toHaveLength(0);
        expect(groups.locked).toHaveLength(0);
    });

    it('should leave the rest of the day exactly as it was', () => {
        expect(groups.due[0].canDecline).toBe(true);
        expect(groups.due[0].status).toBe('due');
    });

    it('should show it anyway when it was done after all', () => {
        const doneAnyway = aDoneChore(1);
        const changedHerMind = buildBoard([doneAnyway], { setAside: [choreIdOf(doneAnyway)] });

        expect(changedHerMind.done.map(card => card.id)).toEqual([choreIdOf(doneAnyway)]);
    });

    it('should count nothing it was told about a decline', () => {
        expect(totalsFor(groups.done)).toEqual({ count: 0, experience: 0, reward: 0 });
    });

    it('should read a wholly set-aside day as a board with nothing on it', () => {
        const everything = buildBoard([setAside, other], {
            setAside: [choreIdOf(setAside), choreIdOf(other)],
        });

        expect(isBoardBare(everything)).toBe(true);
    });

    it('should hand the screen no fourth band that could be counted', () => {
        expect(Object.keys(groups).sort()).toEqual(['done', 'due', 'locked']);
    });

    it('should ignore a set-aside chore that is not on the board at all', () => {
        const unrelated = buildBoard([other], { setAside: [choreId(99).toString()] });

        expect(unrelated.due.map(card => card.id)).toEqual([choreIdOf(other)]);
    });
});
