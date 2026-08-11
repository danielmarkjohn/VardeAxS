import { describe, expect, it } from 'vitest';

import { buildBoard, choreIdOf } from '../../boardState';
import { aDescribedChore, anEntry, choreId } from '../given/entries';

/*
 * Which cards offer the disclosure at all.
 *
 * Two conditions, and they fail for different reasons:
 *
 *   • **Nothing to open.** A chore carrying only a first move has nothing left once the card has
 *     drawn it, and a control that opens an empty panel is worse than no control — it is a promise
 *     of help that turns out to be nothing, made to somebody who tapped it because she was stuck.
 *   • **No work left.** An order to work through, sitting under a chore that is finished or is not
 *     available yet, describes a job nobody is doing. `ChoreCard` hides the first move on those two
 *     states for the same reason, and on a done card the panel would be the one part of the card
 *     that had not been struck through.
 */
describe('when deciding which cards open up and the board holds work at every stage', () => {
    const described = aDescribedChore(1);

    it('should open up on a chore that is still to do', () => {
        expect(buildBoard([described]).due[0].guidance).toBeDefined();
    });

    it('should not open up on a chore that is already done', () => {
        const done = { ...described, choreId: choreId(2), isDone: true };

        expect(buildBoard([done]).done[0].guidance).toBeUndefined();
    });

    it('should not open up on a chore that is still out of reach', () => {
        const locked = { ...described, choreId: choreId(3), unlocksAt: 4, levelsUntilUnlocked: 3 };

        expect(buildBoard([locked]).locked[0].guidance).toBeUndefined();
    });

    it('should stop opening up the moment a completion starts celebrating', () => {
        const celebrating = buildBoard([described], { celebrating: [choreIdOf(described)] });

        expect(celebrating.due[0].guidance).toBeUndefined();
    });

    it('should not open up on a chore nobody has said anything about', () => {
        expect(buildBoard([anEntry()]).due[0].guidance).toBeUndefined();
    });

    /*
     * The whole of what somebody wrote is one first move. It goes on the card, and there is nothing
     * behind the tap — so there is no tap.
     */
    it('should not open up when the only thing said is where to start', () => {
        const card = buildBoard([anEntry({ firstMove: 'åpne skuffen' })]).due[0];

        expect(card.guidance).toBeUndefined();
    });

    it('should still put that first move on the card', () => {
        const card = buildBoard([anEntry({ firstMove: 'åpne skuffen' })]).due[0];

        expect(card.firstMove).toBe('åpne skuffen');
    });

    /*
     * Each of the three on its own is enough. None of them is the "real" one: a household that
     * wrote down only why it bothers has said the thing that matters most to a child who is
     * refusing, and a household that wrote down only the finished state has answered the second of
     * the two barriers a chore card had nothing for.
     */
    it('should open up for a reason alone', () => {
        const card = buildBoard([anEntry({ whyItMatters: 'Så vi kan spise sammen' })]).due[0];

        expect(card.guidance?.whyItMatters).toBe('Så vi kan spise sammen');
    });

    it('should open up for a finished state alone', () => {
        const card = buildBoard([anEntry({ doneLooksLike: 'ingen tallerkener på benken' })]).due[0];

        expect(card.guidance?.doneLooksLike).toBe('ingen tallerkener på benken');
    });

    it('should open up for steps alone', () => {
        const card = buildBoard([anEntry({ steps: ['tallerkener'] })]).due[0];

        expect(card.guidance?.steps).toEqual(['tallerkener']);
    });

    /*
     * None of these fields carries a NotEmpty rule — deliberately, since an empty value is how a
     * parent clears one — so a field somebody typed a space into does reach the browser, and the
     * empty string is what the server sends for a chore nobody has described. Both are the same
     * absence, and neither may draw a heading with a blank line under it.
     */
    it('should treat a field somebody typed only spaces into as nothing said', () => {
        const card = buildBoard([anEntry({ whyItMatters: '   ', firstMove: '  ' })]).due[0];

        expect(card.guidance).toBeUndefined();
    });

    it('should treat a first move of only spaces as no first move', () => {
        const card = buildBoard([anEntry({ firstMove: '  ' })]).due[0];

        expect(card.firstMove).toBeUndefined();
    });
});
