import { describe, expect, it } from 'vitest';

import { buildHelpingBoard, mayClaimNothingStanding } from '../../helpingBoardState';
import { aDueChore } from '../../for_boardState/given/entries';

/*
 * ⚠ **An unanswered query and a cleared board are the same array.** `BoardEntry.ForMember`'s
 * generated default is `[]`, so a query that has not come back — or that failed at the transport and
 * therefore never will — hands this screen exactly what a day with nothing left on it hands it.
 *
 * On the child's board the same defect told a seven-year-old she had no chores today. Here it is
 * sharper: the person reading came to act, and the sentence tells her there is nothing to do about
 * somebody else's hard day. A spinner is honest; a confident wrong answer is not.
 */
describe('when saying there is nothing to help with and the board has not answered yet', () => {
    const empty = buildHelpingBoard([]);
    const full = buildHelpingBoard([aDueChore(1)]);

    it('should say so once the board has answered with nothing', () => {
        expect(mayClaimNothingStanding(empty, { boardHasAnswered: true, unreachable: false })).toBe(
            true
        );
    });

    it('should stay quiet while the board has never answered', () => {
        expect(mayClaimNothingStanding(empty, { boardHasAnswered: false, unreachable: false })).toBe(
            false
        );
    });

    it('should stay quiet when the house has stopped answering', () => {
        // The notice about the house is the whole message; a second sentence claiming her board is
        // clear would be the app stating a fact it has no way of knowing.
        expect(mayClaimNothingStanding(empty, { boardHasAnswered: true, unreachable: true })).toBe(
            false
        );
    });

    it('should never say it while a card is still standing', () => {
        expect(mayClaimNothingStanding(full, { boardHasAnswered: true, unreachable: false })).toBe(
            false
        );
    });
});
