import { describe, expect, it } from 'vitest';

import { buildBoard, choreIdOf } from '../../boardState';
import { aDueChore } from '../given/entries';

/*
 * The rule this covers is the one the whole celebration hangs on, and it is invisible in the
 * markup: between the tap and 480 ms later, the card is DONE to look at and STILL IN PLACE to aim
 * at. Re-ordering on tap would move a target out from under a finger already travelling towards the
 * next chore — see UX.md → Motion, anti-patterns.
 */
describe('when building the board and a completion is still being celebrated', () => {
    const tapped = aDueChore(1);
    const next = aDueChore(2);

    const groups = buildBoard([tapped, next], {
        celebrating: [choreIdOf(tapped)],
        busy: choreIdOf(tapped),
    });

    it('should draw the tapped chore as done', () => {
        expect(groups.due[0].status).toBe('done');
    });

    it('should leave it exactly where it was', () => {
        expect(groups.due.map(card => card.id)).toEqual([choreIdOf(tapped), choreIdOf(next)]);
        expect(groups.done).toHaveLength(0);
    });

    it('should tell the card to run the celebration', () => {
        expect(groups.due[0].celebrating).toBe(true);
    });

    it('should mark only the chore whose command is in flight as busy', () => {
        expect(groups.due[0].busy).toBe(true);
        expect(groups.due[1].busy).toBe(false);
    });

    it('should move it under done once it settles', () => {
        const settled = buildBoard([tapped, next], { settled: [choreIdOf(tapped)] });

        expect(settled.due.map(card => card.id)).toEqual([choreIdOf(next)]);
        expect(settled.done.map(card => card.id)).toEqual([choreIdOf(tapped)]);
    });
});
