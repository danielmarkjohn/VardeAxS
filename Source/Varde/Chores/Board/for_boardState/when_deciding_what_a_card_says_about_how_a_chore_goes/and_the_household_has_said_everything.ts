import { describe, expect, it } from 'vitest';

import { buildBoard } from '../../boardState';
import { aDescribedChore } from '../given/entries';

/*
 * The split that makes the feature work: one field goes on the face of the card and the other three
 * go behind a tap.
 *
 * The first move is on the card because a person stuck at the start of a job is not going to open a
 * disclosure to find out where to start — that is the entire barrier the field exists to answer, and
 * putting it one tap away answers it for everybody except the people it was written for.
 *
 * The reason is first inside the panel. It answers the question that arrives BEFORE the work —
 * «hvorfor må jeg det?» — so somebody who opened this because she is stuck on *why* should not have
 * to read a procedure to reach it. It is behind the tap rather than printed on the card because a
 * reason nobody asked for is a reason being pressed.
 */
describe('when deciding what a card says about how a chore goes and the household has said everything', () => {
    const card = buildBoard([aDescribedChore(1)]).due[0];

    it('should put the first move on the face of the card', () => {
        expect(card.firstMove).toBe('åpne skuffen');
    });

    /*
     * Two things at once: the first move is not repeated inside the panel, and the reason comes
     * before the procedure. The order is the decision — see `ChoreGuidance` — and it is pinned here
     * rather than left to the markup, because "which of these does she read first" is exactly the
     * sort of thing a later tidy-up reorders without noticing it changed anything.
     */
    it('should open with the reason and not repeat the first move', () => {
        expect(Object.keys(card.guidance ?? {})).toEqual([
            'whyItMatters',
            'steps',
            'doneLooksLike',
        ]);
    });

    it('should carry the reason the chore exists', () => {
        expect(card.guidance?.whyItMatters).toBe('Så vi kan spise sammen ved bordet');
    });

    it('should carry the steps in the order they were written', () => {
        expect(card.guidance?.steps).toEqual(['tallerkener', 'glass', 'bestikk']);
    });

    it('should carry what finished looks like', () => {
        expect(card.guidance?.doneLooksLike).toBe('ingen tomme plasser ved bordet');
    });

    /*
     * ⚠ The card is one tap from done with every step untouched, and nothing here may ever grow a
     * field that says otherwise. There is no tick, no count of what is left and no progress — and
     * the model could not record a half-done chore if a screen asked it to, because there is no tick
     * command and no tick event. A `BoardCard` property counting steps is the first thing a "3 of 5
     * left" reading would be built out of.
     */
    it('should say nothing anywhere about how much of the chore is left', () => {
        expect(Object.keys(card)).toEqual([
            'id',
            'entry',
            'status',
            'reward',
            'levelsUntilUnlocked',
            'celebrating',
            'busy',
            'failed',
            'canDecline',
            'firstMove',
            'guidance',
        ]);
    });

    it('should still offer the chore as one tap from done', () => {
        expect(card.status).toBe('due');
    });
});
