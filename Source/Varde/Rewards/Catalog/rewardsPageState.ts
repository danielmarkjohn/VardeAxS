import { RewardKind } from '../RewardKind';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the reward catalogue.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Structural inputs rather than the generated `RewardOffering` class, so a spec can build a plain
 * object without a `Guid` or the Arc runtime.
 */

/*
 * The "open to anyone" sentinel is a member-id concern and lives with the household screen. Two
 * copies of a magic GUID is one copy too many.
 */
export { isUnassigned, unsetMemberId } from '../../Household/Members/householdPageState';

/** A reward, as the catalogue table reads one. */
export interface RewardRowLike {
    /** What the reward is called on the catalogue. */
    readonly title: string;
    /** Whether it is Penger, an Opplevelse or a Sparemål. */
    readonly kind: RewardKind;
    /** What it costs to claim. Always nothing for a cash-out. */
    readonly price: number;
    /** The level a member must reach before it appears for them. */
    readonly unlocksAt: number;
    /** Whether it has been taken off the catalogue. */
    readonly isWithdrawn: boolean;
}

/**
 * Whether a reward kind carries a price at all.
 *
 * Penger is the one kind the catalogue does not price: claiming it asks for the balance rather than
 * spending a fixed amount of it, so a price would be either ignored or — worse — read as a second
 * balance sitting alongside the real one. `Offer.Handle` zeroes it and `OfferValidator` rejects it;
 * this is what stops the form offering the field in the first place.
 *
 * @param kind The reward kind.
 * @returns True for anything that is not a cash-out.
 */
export const isPriced = (kind: RewardKind): boolean => kind !== RewardKind.cash;

/**
 * What a reward of a given kind will actually cost once the server has had it.
 * @param kind The reward kind.
 * @param price What the parent typed.
 * @returns The price that will be recorded.
 */
export const effectivePrice = (kind: RewardKind, price: number): number =>
    isPriced(kind) ? Math.max(0, price) : 0;

/** Path into `strings.rewards.kind` for a reward kind. */
export type RewardKindKey = 'cash' | 'experience' | 'savingsGoal';

/**
 * The strings key for a reward kind.
 *
 * `none` maps to `cash` rather than throwing — an unpriced row is the least wrong thing to draw for
 * a value nobody planned for, and `OfferValidator` makes `none` unreachable through the form.
 *
 * @param kind The reward kind.
 * @returns The key to read out of `strings.rewards.kind`.
 */
export const rewardKindKey = (kind: RewardKind): RewardKindKey => {
    switch (kind) {
        case RewardKind.experience:
            return 'experience';
        case RewardKind.savingsGoal:
            return 'savingsGoal';
        default:
            return 'cash';
    }
};

/**
 * The catalogue in the order it is drawn: what is claimable first, withdrawn last.
 *
 * Within each group, by the level it unlocks at and then by title — the ladder read top to bottom,
 * matching how the chore catalogue reads, so a parent building both at once sees the same shape
 * twice. This orders a list of things, never a list of people.
 *
 * @param rewards Every reward the household has ever offered.
 * @param includeWithdrawn Whether to keep the withdrawn ones.
 * @returns The rows to draw.
 */
export const orderedRewards = <TReward extends RewardRowLike>(
    rewards: readonly TReward[],
    includeWithdrawn: boolean,
): TReward[] =>
    [...rewards]
        .filter((reward) => includeWithdrawn || !reward.isWithdrawn)
        .sort((left, right) => {
            if (left.isWithdrawn !== right.isWithdrawn) return left.isWithdrawn ? 1 : -1;
            if (left.unlocksAt !== right.unlocksAt)
                return left.unlocksAt - right.unlocksAt;
            return left.title.localeCompare(right.title);
        });

/** How many rewards are on the catalogue, and how many have been withdrawn. */
export interface RewardCounts {
    /** Still claimable. */
    readonly available: number;
    /** Taken off the catalogue. */
    readonly withdrawn: number;
}

/**
 * Counts the catalogue.
 * @param rewards Every reward the household has ever offered.
 * @returns The available and withdrawn counts.
 */
export const countRewards = (rewards: readonly RewardRowLike[]): RewardCounts => ({
    available: rewards.filter((reward) => !reward.isWithdrawn).length,
    withdrawn: rewards.filter((reward) => reward.isWithdrawn).length,
});

/** What {@link rewardsCatalogGate} tells the screen to draw. */
export type RewardsCatalogGate = 'catalogue' | 'waiting' | 'noAnswer';

/** What {@link rewardsCatalogGate} needs to decide. */
export interface RewardsCatalogGateSignals {
    /** Whether the catalogue query has come back at least once. */
    hasAnswered: boolean;
    /** Whether any reward is in hand to draw. */
    hasRewards: boolean;
    /** Whether the wait has gone on long enough to stop expecting an answer. */
    unreachable: boolean;
}

/**
 * Whether the catalogue may be drawn, and what stands in for it when it may not.
 *
 * ⚠ Measured on `/parent/rewards` with the SSE hub blocked: **«Laster …» still on screen at 45
 * seconds**, no error, no notice, no control. The same permanent wait as `/parent/chores` beside it,
 * for the same reason — `isPerforming` is the only thing the view was given, and an observable whose
 * stream never delivers leaves it true for ever.
 *
 * See `choresPageState.choresCatalogGate`, which this mirrors deliberately: the two catalogue screens
 * are the same shape and were caught by the same block, so they are worth reading together.
 *
 * @param signals What the screen knows.
 * @returns Whether to draw the catalogue, a wait, or the house-is-not-answering screen.
 */
export const rewardsCatalogGate = (
    signals: RewardsCatalogGateSignals,
): RewardsCatalogGate => {
    if (signals.hasAnswered || signals.hasRewards) return 'catalogue';

    return signals.unreachable ? 'noAnswer' : 'waiting';
};
