import { ChoreKind } from '../ChoreKind';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the chore catalogue.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Structural inputs rather than the generated `ChoreDefinition` class, so a spec can build a plain
 * object without a `Guid` or the Arc runtime. The read model satisfies these shapes, so the page
 * hands its rows straight in.
 */

/*
 * The "open to anyone" sentinel is a member-id concern, so it lives with the household screen and is
 * re-exported here rather than written out twice. Two copies of a magic GUID is one copy too many.
 */
export { isUnassigned, unsetMemberId } from '../../Household/Members/householdPageState';

/** A chore, as the catalogue table reads one. */
export interface ChoreRowLike {
    /** What the chore is called on the board. */
    readonly title: string;
    /** Whether it is a duty or a paid job. */
    readonly kind: ChoreKind;
    /** The level a member must reach before it appears for them. */
    readonly unlocksAt: number;
    /** What it pays. Always nothing for a Plikt. */
    readonly reward: number;
    /** What it gives in experience. */
    readonly experience: number;
    /** The seven-bit day mask it is expected on. */
    readonly schedule: number;
    /** Whether it has been taken off the board. */
    readonly isRetired: boolean;
}

/**
 * Whether a chore kind may carry money.
 *
 * The plikt/oppdrag boundary, as the FORM needs to know it — this decides whether the reward field
 * is offered at all, which is an affordance rather than a rule. The rule itself lives in
 * `DefineValidator` and `UnlockLadder.RewardFor` on the server, is enforced at both definition and
 * payment, and is the thing that actually rejects a paying Plikt.
 *
 * @param kind The chore kind.
 * @returns True for an Oppdrag.
 */
export const canPay = (kind: ChoreKind): boolean => kind === ChoreKind.oppdrag;

/**
 * What a chore of a given kind will actually be worth once the server has had it.
 *
 * Shown in the form so a parent sees the consequence of choosing Plikt while they are choosing it,
 * rather than discovering it in a validation error after pressing Save.
 *
 * @param kind The chore kind.
 * @param reward What the parent typed.
 * @returns The reward that will be recorded.
 */
export const effectiveReward = (kind: ChoreKind, reward: number): number =>
    canPay(kind) ? Math.max(0, reward) : 0;

/**
 * The catalogue in the order it is drawn: what is on the board first, retired last.
 *
 * Within each group, by the level it unlocks at and then by title — the unlock ladder read top to
 * bottom, which is the order a parent scaling work to a growing child thinks in. This is a
 * catalogue of chores, so ordering it says nothing about anybody.
 *
 * Retired chores sink rather than disappear: they are on this screen precisely to explain why
 * something stopped appearing on the board.
 *
 * @param chores Every chore the household has ever defined.
 * @param includeRetired Whether to keep the retired ones.
 * @returns The rows to draw.
 */
export const orderedChores = <TChore extends ChoreRowLike>(
    chores: readonly TChore[],
    includeRetired: boolean
): TChore[] =>
    [...chores]
        .filter(chore => includeRetired || !chore.isRetired)
        .sort((left, right) => {
            if (left.isRetired !== right.isRetired) return left.isRetired ? 1 : -1;
            if (left.unlocksAt !== right.unlocksAt) return left.unlocksAt - right.unlocksAt;
            return left.title.localeCompare(right.title);
        });

/** How many chores are on the board, and how many have been retired. */
export interface ChoreCounts {
    /** Still expected. */
    readonly active: number;
    /** Taken off the board. */
    readonly retired: number;
}

/**
 * Counts the catalogue.
 * @param chores Every chore the household has ever defined.
 * @returns The active and retired counts.
 */
export const countChores = (chores: readonly ChoreRowLike[]): ChoreCounts => ({
    active: chores.filter(chore => !chore.isRetired).length,
    retired: chores.filter(chore => chore.isRetired).length,
});

/** What {@link choresCatalogGate} tells the screen to draw. */
export type ChoresCatalogGate = 'catalogue' | 'waiting' | 'noAnswer';

/** What {@link choresCatalogGate} needs to decide. */
export interface ChoresCatalogGateSignals {
    /** Whether the catalogue query has come back at least once. */
    hasAnswered: boolean;
    /** Whether any chore is in hand to draw. */
    hasChores: boolean;
    /** Whether the wait has gone on long enough to stop expecting an answer. */
    unreachable: boolean;
}

/**
 * Whether the catalogue may be drawn, and what stands in for it when it may not.
 *
 * ⚠ **This screen's failure is a spinner that never ends, not a wrong sentence** — which is the
 * gentler half of the family and still needs an exit. `ChoresPage` handed the view
 * `isLoading={choresResult.isPerforming}` and nothing else, and Arc's observable leaves a stream that
 * never delivers its first message reporting `isPerforming: true` for ever. Measured on
 * `/parent/chores` with the SSE hub blocked: **«Laster …» still on screen at 45 seconds**, with no
 * error, no notice and no control — the same permanent wait `RoutineTodayPage` was caught in.
 *
 * A spinner is honest about not knowing; it is not honest about still trying. The deadline is the
 * only instrument that can tell those apart, and a person needs something to tap once it passes.
 *
 * @param signals What the screen knows.
 * @returns Whether to draw the catalogue, a wait, or the house-is-not-answering screen.
 */
export const choresCatalogGate = (
    signals: ChoresCatalogGateSignals
): ChoresCatalogGate => {
    if (signals.hasAnswered || signals.hasChores) return 'catalogue';

    return signals.unreachable ? 'noAnswer' : 'waiting';
};
