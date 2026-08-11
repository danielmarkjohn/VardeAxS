import { describe, expect, it } from 'vitest';

import { rowsOf } from '../../doneState';
import { aDoneList, anEntry } from '../given/done';

/*
 * Only an Oppdrag carries money. A Plikt is part of belonging to the household, and the row shows no
 * coin at all rather than a zero — the absence IS the statement, and `0 kr` beside a chore she did
 * says something quite different about it.
 *
 * The row decides that from what the work was worth rather than from the kind, because the kind does
 * not travel on this payload and does not need to.
 */
describe('when turning completions into rows and one of them was a plikt', () => {
    const rows = rowsOf(
        aDoneList([
            anEntry({ title: 'Re senga', experienceAwarded: 18, rewardAwarded: 0 }),
            anEntry({ title: 'Vaske bilen', experienceAwarded: 35, rewardAwarded: 15 }),
        ])
    );

    it('should give the plikt no coin to draw', () => {
        expect(rows[0].reward).toBeUndefined();
    });

    it('should still say what the plikt was worth in experience', () => {
        expect(rows[0].experience).toBe(18);
    });

    it('should give the oppdrag its money', () => {
        expect(rows[1].reward).toBe(15);
    });
});
