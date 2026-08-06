import { describe, expect, it } from 'vitest';

import { buildBoard, isBoardBare, isDayComplete, totalsFor } from '../../boardState';
import { aDoneChore, aDueChore, aLockedChore, anEntry, aPlikt } from '../given/entries';
import { ChoreKind } from '../../../ChoreKind';

describe('when summing up the day and both plikter and oppdrag were done', () => {
    const paid = anEntry({ ...aDoneChore(1), kind: ChoreKind.oppdrag, reward: 12, experience: 30 });
    const duty = anEntry({ ...aPlikt(2), isDone: true, experience: 18 });

    const groups = buildBoard([paid, duty]);
    const totals = totalsFor(groups.done);

    it('should count every chore that was done', () => {
        expect(totals.count).toBe(2);
    });

    it('should add up all the experience', () => {
        expect(totals.experience).toBe(48);
    });

    it('should count only the money an oppdrag actually earned', () => {
        expect(totals.reward).toBe(12);
    });

    it('should read the day as finished when nothing is left', () => {
        expect(isDayComplete(groups)).toBe(true);
        expect(isBoardBare(groups)).toBe(false);
    });

    it('should not call the day finished while something is still due', () => {
        expect(isDayComplete(buildBoard([paid, aDueChore(3)]))).toBe(false);
    });

    it('should read a board of nothing but teasers as bare rather than as finished', () => {
        // Nothing was done, so there is nothing to celebrate — the locked band is not achievement.
        const teasersOnly = buildBoard([aLockedChore(4, 2)]);

        expect(isBoardBare(teasersOnly)).toBe(true);
        expect(isDayComplete(teasersOnly)).toBe(false);
    });
});
