import { describe, expect, it } from 'vitest';

import { groupUpkeep, hasNothingWrittenDown } from '../../upkeepState';
import { aHouseholdInAugust, looksAfter } from '../given/what_the_house_looks_after';

describe('when asking whether anything is written down and the register is empty', () => {
    it('should say so', () => {
        expect(hasNothingWrittenDown([])).toBe(true);
    });

    it('should not confuse an empty register with a household that is up to date', () => {
        // Two different sentences on the screen. An empty register invites a first entry; a register
        // where everything is resting is the good state and says so quietly.
        const upToDate = [looksAfter({ hasComeRound: false })];

        expect(hasNothingWrittenDown(upToDate)).toBe(false);
        expect(groupUpkeep(upToDate).wantsDoing).toEqual([]);
    });

    it('should report a populated register as populated', () => {
        expect(hasNothingWrittenDown(aHouseholdInAugust)).toBe(false);
    });
});
