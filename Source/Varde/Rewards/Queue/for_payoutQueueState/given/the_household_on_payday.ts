import type { PaydayEntryLike, PaydaySettlement, SettlementOutcome } from '../../payoutQueueState';

/**
 * A member the household owes money to.
 *
 * @param memberId Who they are, as the screen keys its state by.
 * @param name What they are shown as.
 * @param owed What they are owed, in whole kroner.
 * @returns One queue entry.
 */
export const owing = (memberId: string, name: string, owed: number): PaydayEntryLike => ({
    memberId,
    name,
    owed,
    oldestUnsettledOn: { year: 2026, month: 8, day: 3 },
    unsettled: [{ title: 'Vaske bilen', completedOn: { year: 2026, month: 8, day: 3 }, reward: owed }],
});

/**
 * The whole household, in the order `Outstanding` returns it: role, then name.
 *
 * The three balances are chosen so that **no** sort by money reproduces this order — ninety, ten and
 * fifty. Ascending gives Oskar, Mamma, Emily; descending gives Emily, Mamma, Oskar; neither is what
 * the server sends. That is what makes the ordering specs able to fail.
 */
export const aSaturdayMorning: readonly PaydayEntryLike[] = [
    owing('emily', 'Emily', 90),
    owing('oskar', 'Oskar', 10),
    owing('mamma', 'Mamma', 50),
];

/**
 * One member's attempt, after the fact.
 *
 * @param name What they are shown as, doubling as their id.
 * @param amount What the parent said changed hands.
 * @param outcome What became of it.
 * @param problems What the server said, if anything.
 * @returns One attempted settlement.
 */
export const attempted = (
    name: string,
    amount: number,
    outcome: SettlementOutcome,
    problems: readonly string[] = []
): PaydaySettlement => ({ memberId: name.toLowerCase(), name, amount, outcome, problems });
