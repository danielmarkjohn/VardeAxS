import type { ChoreDescriptionLike } from '../../describeChoreState';

/**
 * A chore's description, with only the field a spec is about stated.
 *
 * A read model is data-only, so an object literal satisfies it structurally — there is no reason to
 * reach for the generated class and every reason not to: it would drag the Arc runtime into a spec
 * that has no server, no DOM and nothing to serialize.
 *
 * @param overrides Whatever this spec is about.
 * @returns A description.
 */
export const aDescribedChore = (
    overrides: Partial<ChoreDescriptionLike> = {}
): ChoreDescriptionLike => ({
    firstMove: '',
    steps: [],
    doneLooksLike: '',
    whyItMatters: '',
    ...overrides,
});
