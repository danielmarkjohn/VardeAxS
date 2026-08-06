import { describe, expect, it } from 'vitest';

import { clampSettlement, defaultSettlement, type QueueEntryLike } from '../payoutQueueState';

const owing = (owed: number): QueueEntryLike => ({
    name: 'Emily',
    owed,
    oldestUnsettledOn: { year: 2026, month: 8, day: 3 },
    unsettled: [],
});

describe('when opening the amount field', () => {
    it('should start at the whole balance', () => {
        // The common case is handing over everything. Making a parent type it while holding a
        // wallet turns a fifteen-second flow into a data-entry exercise.
        expect(defaultSettlement(owing(18))).toEqual(18);
    });

    it('should never start below nothing', () => {
        expect(defaultSettlement(owing(-5))).toEqual(0);
    });
});

describe('when the amount field is nudged', () => {
    it('should leave an amount inside the balance alone', () => {
        expect(clampSettlement(12, 18)).toEqual(12);
    });

    it('should not let the stepper walk past the balance', () => {
        expect(clampSettlement(25, 18)).toEqual(18);
    });

    it('should not let the stepper walk below nothing', () => {
        expect(clampSettlement(-3, 18)).toEqual(0);
    });

    it('should treat a cleared field as nothing', () => {
        expect(clampSettlement(null, 18)).toEqual(0);
        expect(clampSettlement(undefined, 18)).toEqual(0);
        expect(clampSettlement(Number.NaN, 18)).toEqual(0);
    });

    it('should round to whole kroner', () => {
        // There is no coin that pays 3.75 kr, and RewardAmount is an int on the server.
        expect(clampSettlement(3.75, 18)).toEqual(4);
    });
});
