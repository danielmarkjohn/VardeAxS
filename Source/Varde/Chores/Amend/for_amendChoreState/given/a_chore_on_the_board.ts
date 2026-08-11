import { ChoreKind } from '../../../ChoreKind';
import type { AmendableChoreLike } from '../../amendChoreState';

/**
 * A chore as the catalogue holds it, with whatever a spec is about overridden.
 *
 * A read model is data-only, so an object literal satisfies the shape structurally — there is no
 * need to construct one through the generated class, which would drag a `Guid` and the Arc runtime
 * into a spec that needs neither.
 *
 * @param overrides The fields this spec is about.
 * @returns A chore.
 */
export const aChoreOnTheBoard = (
    overrides: Partial<AmendableChoreLike> = {}
): AmendableChoreLike => ({
    title: 'Vaske bilen',
    kind: ChoreKind.oppdrag,
    unlocksAt: 10,
    reward: 15,
    experience: 35,
    schedule: 65,
    isSharedWork: true,
    isRetired: false,
    ...overrides,
});
