import { describe, expect, it } from 'vitest';

import { boardCapChoiceOf, boardCapValues, capInForce, everyCard } from '../../boardShapingState';

describe('when reading how much board a member wanted and she asked for one card at a time', () => {
    it('should draw exactly the one she asked for', () => {
        expect(capInForce(boardCapValues.one)).toBe(1);
    });

    it('should light every listed answer on the control it stands for', () => {
        expect(boardCapChoiceOf(1)).toBe('one');
        expect(boardCapChoiceOf(3)).toBe('three');
        expect(boardCapChoiceOf(6)).toBe('six');
        expect(boardCapChoiceOf(everyCard)).toBe('all');
    });

    it('should settle a value between two answers towards the smaller one', () => {
        // Two is one away from both. A member who asked for less of the board asked for less, and
        // rounding her up would be the app putting work back that she had taken away.
        expect(boardCapChoiceOf(2)).toBe('one');
    });

    it('should keep every card when she asked for all of them', () => {
        // `BoardCap.All` is int.MaxValue, so no household will ever have enough chores to reach it.
        expect(capInForce(everyCard)).toBe(everyCard);
        expect(everyCard).toBe(2_147_483_647);
    });
});
