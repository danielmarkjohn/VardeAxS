import { describe, expect, it } from 'vitest';

import { SettlementKind } from '../../../../Rewards/SettlementKind';
import { settlementWordingOf, totalWasSettled } from '../../inboxState';
import { aSettlement } from '../given/digest';

describe('when saying how a settlement was made and nobody recorded how', () => {
    const unrecorded = aSettlement(SettlementKind.none);

    it('should say only that a settlement was written down', () => {
        expect(settlementWordingOf(unrecorded)).toBe('unrecorded');
    });

    // The two failures worth naming separately. Guessing coins is the app inventing a fact about a
    // child's money; showing an error is the app calling a perfectly ordinary row broken.
    it('should not guess at coins', () => {
        expect(settlementWordingOf(unrecorded)).not.toBe('cash');
    });

    it('should not guess at money put away either', () => {
        expect(settlementWordingOf(unrecorded)).not.toBe('savings');
    });

    // Indistinguishable from a kind nobody filled in, and honestly described the same way.
    it('should say the same when the field never reached the browser', () => {
        expect(
            settlementWordingOf(
                aSettlement(SettlementKind.none, { settledAs: undefined }),
            ),
        ).toBe('unrecorded');
    });

    // A settlement all the same. The debt was discharged whether or not anybody said how.
    it('should still be money the household no longer owes', () => {
        expect(totalWasSettled(unrecorded)).toBe(true);
    });
});
