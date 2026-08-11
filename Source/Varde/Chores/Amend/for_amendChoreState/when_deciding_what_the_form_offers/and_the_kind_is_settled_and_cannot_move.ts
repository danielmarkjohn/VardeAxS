import { describe, expect, it } from 'vitest';

import { ChoreKind } from '../../../ChoreKind';
import { canBeAmended, offersAPrice } from '../../amendChoreState';
import { aChoreOnTheBoard } from '../given/a_chore_on_the_board';

describe('when deciding what the form offers and the kind is settled and cannot move', () => {
    /*
     * The definition form can flip between Plikt and Oppdrag while it is open, so its reward field
     * has to appear and disappear underneath the parent. This one cannot: the kind is settled at
     * definition and is not on the amendment command at all, so a Plikt's amendment form has no
     * price field, once, for as long as it is open.
     */
    it('should offer a price on an oppdrag', () => {
        expect(offersAPrice(ChoreKind.oppdrag)).toBe(true);
    });

    it('should never offer a price on a plikt', () => {
        expect(offersAPrice(ChoreKind.plikt)).toBe(false);
    });

    /*
     * The control is not offered on a retired row. `AmendValidator` refuses one with a reason, so
     * this is an affordance rather than the rule — it stops a parent pressing something that can
     * only come back refused. A retired chore needs a different conversation than a price change.
     */
    it('should offer the control on a chore that is still on the board', () => {
        expect(canBeAmended(aChoreOnTheBoard())).toBe(true);
    });

    it('should not offer the control on a chore that has been retired', () => {
        expect(canBeAmended(aChoreOnTheBoard({ isRetired: true }))).toBe(false);
    });
});
