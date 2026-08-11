import { describe, expect, it } from 'vitest';

import { buildBoard, capBoard, choreIdOf } from '../../boardState';
import { aDoneChore, aDueChore, aLockedChore } from '../given/entries';

/*
 * The setting this specifies is `BoardCap`, and the thing it must never become is a filter that
 * empties the day. Everything due is still on the board; the cap decides how much of it is drawn at
 * once, and the rest is one tap away for the rest of the visit.
 */
describe('when drawing only as much as she asked for and six cards is four too many', () => {
    const due = [aDueChore(1), aDueChore(2), aDueChore(3), aDueChore(4), aDueChore(5), aDueChore(6)];
    const groups = buildBoard([...due, aDoneChore(7), aLockedChore(8, 2)]);

    const capped = capBoard(groups, 2);

    it('should draw exactly as many cards as she asked for', () => {
        expect(capped.groups.due.map(card => card.id)).toEqual([
            choreIdOf(due[0]),
            choreIdOf(due[1]),
        ]);
    });

    it('should keep the ones it is not drawing in the order the server sent them', () => {
        // Not a re-shuffle and not a selection. The cap takes the first n of the board the household
        // already ordered, so the same chore is the top card every morning until she does it.
        expect(capBoard(groups, 4).groups.due.map(card => card.id)).toEqual(
            due.slice(0, 4).map(choreIdOf)
        );
    });

    it('should say that there is more without saying how much more', () => {
        // `hasMore` is a boolean on purpose. A number here is «du har 4 igjen», which is a backlog,
        // and this board has none — tomorrow's is computed fresh from a weekday mask.
        expect(capped.hasMore).toBe(true);
        expect(Object.keys(capped)).toEqual(['groups', 'hasMore']);
    });

    it('should leave what she has already done whole', () => {
        // The done band is the part of the board that is purely reward. Capping it would take away
        // the record of the work she got through, which is the one thing a cap must not touch.
        expect(capped.groups.done).toHaveLength(1);
    });

    it('should leave the teasers to their own switch', () => {
        // Whether locked work is drawn at all is `ShowLockedWork`, answered in `Board.cs`. Two
        // settings deciding one band is how the two of them come to disagree.
        expect(capped.groups.locked).toHaveLength(1);
    });

    it('should show the whole board once she asks for the rest of it', () => {
        const revealed = capBoard(groups, 2, true);

        expect(revealed.groups.due).toHaveLength(6);
        expect(revealed.hasMore).toBe(false);
    });

    it('should offer nothing to reveal when the cap is bigger than the day', () => {
        const roomy = capBoard(groups, 10);

        expect(roomy.groups.due).toHaveLength(6);
        expect(roomy.hasMore).toBe(false);
    });

    it('should draw the whole board rather than none of it when the cap is unusable', () => {
        // Fails towards too much. A cap of zero reaches here only from a record this app cannot
        // write, and a blank board is never what anybody meant by any value.
        expect(capBoard(groups, 0).groups.due).toHaveLength(6);
        expect(capBoard(groups, Number.NaN).groups.due).toHaveLength(6);
    });

    it('should leave the board it was handed alone', () => {
        expect(groups.due).toHaveLength(6);
    });
});
