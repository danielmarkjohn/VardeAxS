import { describe, expect, it } from 'vitest';

import { buildHelpingBoard } from '../../helpingBoardState';
// One builder for one read model. `BoardEntry` is the same row on both boards, and a second copy of
// it here would be a second thing to keep in step with the server's shape.
import { aDueChore, aPlikt } from '../../for_boardState/given/entries';

/*
 * ── The mechanical test D18 sets, applied to the module that would fail it ───────────────────────
 *
 * *Count the numbers on the screen. The answer is zero, excluding what a card already shows a child.*
 *
 * This is where that is decidable. A view can be read for numbers by eye and the reading expires the
 * next time somebody edits it; the state module is the only place where "there is no total here" can
 * be asserted about the SHAPE rather than about one render.
 *
 * ⚠ The failure this guards is not somebody adding a leaderboard. It is somebody adding
 * `count: standing.length` in good faith, because a helper glancing at a phone would find it handy —
 * and a count of what is left on a child's day, computed on an adult's device, is the compliance
 * surface `MemberSetAside` was shaped to make unrepresentable, arriving through the one door that
 * shape did not cover.
 *
 * Proved failable: adding `count` to the returned object turns the first two red, and adding any
 * derived number to a card turns the third red.
 */
describe('when deciding what the helper is told and it is never a figure about her', () => {
    const board = buildHelpingBoard([aDueChore(1), aDueChore(2), aPlikt(3)]);

    it('should hand the screen the cards and nothing else', () => {
        expect(Object.keys(board)).toEqual(['standing']);
    });

    it('should put no number on the board at all', () => {
        const numbers = Object.entries(board).filter(([, value]) => typeof value === 'number');

        expect(numbers).toEqual([]);
    });

    it('should carry no number on a card except what the card already shows a child', () => {
        // `reward` is the one, and it is the figure `ChoreCard` prints on the face of every card on
        // her own board — so it is not something this screen worked out about her. Anything else
        // numeric here would be, whatever it was called.
        const derived = board.standing.flatMap(card =>
            Object.entries(card).filter(([key, value]) => typeof value === 'number' && key !== 'reward')
        );

        expect(derived).toEqual([]);
    });

    it('should pass the reward through rather than computing one', () => {
        expect(board.standing[0].reward).toEqual(aDueChore(1).reward);
    });

    it('should show no money at all on a duty', () => {
        // `undefined` and `0` are different statements: `0 kr` says "this one pays nothing", which
        // invites exactly the comparison the plikt/oppdrag split exists to avoid.
        expect(board.standing[2].reward).toBeUndefined();
    });

    it('should describe a card in the same five fields whatever is on it', () => {
        // A sixth field is where a summary would arrive. Naming them makes adding one a decision.
        expect(Object.keys(board.standing[0]).sort()).toEqual([
            'busy',
            'entry',
            'firstMove',
            'id',
            'reward',
        ]);
    });
});
