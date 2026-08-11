import { describe, expect, it } from 'vitest';

import { buildHelpingBoard, isStanding } from '../../helpingBoardState';
import { aDoneChore, aDueChore, aLockedChore, choreId } from '../../for_boardState/given/entries';

/*
 * What a helper is offered, and — the load-bearing half — what she is not.
 *
 * ⚠ **Both exclusions are the difference between a helping screen and a monitoring one.** A done
 * card and a locked card can only be read; neither of the two controls means anything on them. Draw
 * them and the screen acquires a part whose only purpose is to be looked at, which is the
 * parent-facing view of how a child is doing that `NEXT-WAVE.md` refuses by name — and a band of
 * ticked cards is one CSS change from being read as a score.
 */
describe('when deciding which cards a helper may act on and only work still standing is offered', () => {
    const due = aDueChore(1);
    const done = aDoneChore(2);
    const locked = aLockedChore(3, 2);

    const board = buildHelpingBoard([due, done, locked]);

    it('should offer the work that is still standing', () => {
        expect(board.standing.map(card => card.id)).toEqual([due.choreId.toString()]);
    });

    it('should not draw what she has already finished', () => {
        expect(isStanding(done)).toBe(false);
    });

    it('should not draw what she has not levelled up to', () => {
        expect(isStanding(locked)).toBe(false);
    });

    it('should keep the server’s order rather than sorting a day for an adult to read', () => {
        const ordered = buildHelpingBoard([aDueChore(3), aDueChore(1), aDueChore(2)]);

        expect(ordered.standing.map(card => card.id)).toEqual([
            choreId(3).toString(),
            choreId(1).toString(),
            choreId(2).toString(),
        ]);
    });

    it('should take a card off the moment the helper answers for it', () => {
        // Optimistic, exactly as the child's own decline is: the projection behind `MemberSetAside`
        // is eventually consistent, so waiting for it leaves a chore sitting there after somebody
        // has already taken it off — and a helper who cannot tell whether it worked taps again.
        const answered = buildHelpingBoard([due, aDueChore(4)], {
            answered: [due.choreId.toString()],
        });

        expect(answered.standing.map(card => card.id)).toEqual([choreId(4).toString()]);
    });

    it('should leave a board where every card has been answered for with nothing on it', () => {
        const cleared = buildHelpingBoard([due], { answered: [due.choreId.toString()] });

        expect(cleared.standing).toEqual([]);
    });

    it('should mark only the card whose command is in flight', () => {
        const inFlight = buildHelpingBoard([due, aDueChore(5)], { busy: due.choreId.toString() });

        expect(inFlight.standing.map(card => card.busy)).toEqual([true, false]);
    });

    it('should ignore an answer about a chore that is not on the board', () => {
        const unrelated = buildHelpingBoard([due], { answered: [choreId(99).toString()] });

        expect(unrelated.standing.map(card => card.id)).toEqual([due.choreId.toString()]);
    });
});
