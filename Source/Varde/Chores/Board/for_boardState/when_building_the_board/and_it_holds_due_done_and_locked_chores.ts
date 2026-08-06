import { describe, expect, it } from 'vitest';

import { buildBoard, choreIdOf } from '../../boardState';
import { aDoneChore, aDueChore, aLockedChore } from '../given/entries';

describe('when building the board and it holds due, done and locked chores', () => {
    const due = aDueChore(1);
    const done = aDoneChore(2);
    const locked = aLockedChore(3, 3);

    const groups = buildBoard([due, done, locked]);

    it('should put the unfinished chore in the due band', () => {
        expect(groups.due.map(card => card.id)).toEqual([choreIdOf(due)]);
    });

    it('should sink the finished chore rather than dropping it', () => {
        expect(groups.done.map(card => card.id)).toEqual([choreIdOf(done)]);
    });

    it('should hold the out-of-reach chore back as a teaser', () => {
        expect(groups.locked.map(card => card.id)).toEqual([choreIdOf(locked)]);
    });

    it('should tell the teaser how far away it still is', () => {
        expect(groups.locked[0].levelsUntilUnlocked).toBe(3);
    });

    it('should mark each band with the status its card draws', () => {
        expect(groups.due[0].status).toBe('due');
        expect(groups.done[0].status).toBe('done');
        expect(groups.locked[0].status).toBe('locked');
    });
});
