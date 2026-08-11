import { describe, expect, it } from 'vitest';

import { boardGate } from '../../boardState';

describe('when deciding whether to draw the board and everything has arrived', () => {
    it('should draw the board', () => {
        expect(
            boardGate({ profileHasLoaded: true, shapeSettled: true, reach: 'answered' })
        ).toBe('board');
    });
});

describe('when deciding whether to draw the board and the answers are still on their way', () => {
    it('should wait while the wait is still young', () => {
        expect(
            boardGate({ profileHasLoaded: false, shapeSettled: false, reach: 'waiting' })
        ).toBe('waiting');
    });

    it('should wait for her own settings even when the rest has landed', () => {
        // Deliberate, and it is the older half of this rule: a member who asked for one card must
        // not see six of them flash past first, and she is the member for whom that is expensive.
        expect(
            boardGate({ profileHasLoaded: true, shapeSettled: false, reach: 'waiting' })
        ).toBe('waiting');
    });
});

describe('when deciding whether to draw the board and the house stopped answering', () => {
    it('should let the board through on the household defaults when only her settings are missing', () => {
        // The ruling on `BoardPage`: a board that is briefly wrong is recoverable; a board that
        // never arrives is not. Every preference has a household default, so drawing one is a real
        // answer rather than an invented one.
        expect(
            boardGate({ profileHasLoaded: true, shapeSettled: false, reach: 'unreachable' })
        ).toBe('board');
    });

    it('should say so rather than invent a header when her standing never arrived', () => {
        // `MemberProfile`'s default value is `{}` — no level, no experience, no balance. Falling
        // through here would draw a header made of `undefined` rather than a board that is merely
        // out of date.
        expect(
            boardGate({ profileHasLoaded: false, shapeSettled: true, reach: 'unreachable' })
        ).toBe('noAnswer');
    });

    it('should say so when nothing arrived at all', () => {
        expect(
            boardGate({ profileHasLoaded: false, shapeSettled: false, reach: 'unreachable' })
        ).toBe('noAnswer');
    });

    it('should never hold the board on a loading screen once the answers are in', () => {
        // The defect this whole gate closes: Arc leaves a failed query reporting `isPerforming`
        // for ever, so an unreachable house must never resolve to `waiting` — that is the state
        // with no way out of it.
        const everyCombination = [true, false].flatMap(profileHasLoaded =>
            [true, false].map(shapeSettled =>
                boardGate({ profileHasLoaded, shapeSettled, reach: 'unreachable' })
            )
        );

        expect(everyCombination).not.toContain('waiting');
    });
});
