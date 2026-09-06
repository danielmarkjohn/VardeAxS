import type { DateOnlyLike } from 'Locales/dates';

import { SettlementKind } from '../SettlementKind';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the payout queue.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Everything here is a function of its arguments, with no React and no Arc. The inputs are declared
 * STRUCTURALLY rather than as the generated `PayoutQueueEntry` / `UnsettledCompletion` classes: the
 * read models satisfy these shapes, so the page passes them straight through, while a spec can
 * build a plain object literal without instantiating a `Guid` or pulling the Arc runtime into a
 * test process.
 *
 * What is deliberately NOT here: the payout rules. `PayOutValidator` on the server rejects an amount
 * of zero and an amount larger than the balance, in the household's language. Re-implementing either
 * would produce two sources of truth for the same rule and an English message beside a Norwegian
 * one. The clamp below is an input affordance — what the stepper buttons may reach — not a
 * verdict on what was typed.
 *
 * The day helpers below started here and are now `Locales/dates.ts`, shared with the four other
 * modules that had each copied them. They are re-exported rather than moved out of sight, so
 * `PayoutQueueView` and this slice's specs keep reading the queue's own module for everything the
 * queue draws — the same shape `choresPageState` uses to re-export `unsetMemberId`.
 */

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { formatDay, intlLocale, toDateParts } from 'Locales/dates';

/** One chore credited but not yet paid for, as this screen reads it. */
export interface UnsettledLike {
    /** What the chore was called. */
    readonly title: string;
    /** The day it was done. */
    readonly completedOn: DateOnlyLike;
    /** What it earned, in whole kroner. */
    readonly reward: number;
}

/** What a parent owes one member, as this screen reads it. */
export interface QueueEntryLike {
    /** What the member is shown as. */
    readonly name: string;
    /** The outstanding balance, in whole kroner. */
    readonly owed: number;
    /** The day of the oldest chore still unpaid. */
    readonly oldestUnsettledOn: DateOnlyLike;
    /**
     * The completions making up the balance, oldest first.
     *
     * Optional here even though the read model declares it required: the balance and the completion
     * log are two separate read models — see `MemberCompletionLog` — and the log can lag or be
     * missing entirely for a member whose standing already shows a debt. The queue's whole job is to
     * chase the right amount; the itemisation only explains it.
     */
    readonly unsettled?: readonly UnsettledLike[];
}

/**
 * What a member is owed, as a number that is safe to print.
 *
 * `MemberStanding` leaves its int-backed concepts unset for a member who has only just joined, so a
 * balance can arrive as nothing at all. `NaN kr` beside a real amount in a payout queue is worse
 * than a zero — a parent cannot act on it and has no way to tell whether the app or the child is
 * wrong.
 *
 * @param entry The queue entry.
 * @returns The balance in whole kroner, never negative and never `NaN`.
 */
export const outstandingFor = (entry: QueueEntryLike): number =>
    Number.isFinite(entry.owed) ? Math.max(0, entry.owed) : 0;

/**
 * Everything the household owes, across every member.
 * @param entries The queue.
 * @returns The total in whole kroner.
 */
export const totalOutstanding = (entries: readonly QueueEntryLike[]): number =>
    entries.reduce((total, entry) => total + outstandingFor(entry), 0);

/**
 * What the itemisation adds up to.
 *
 * Compared against the balance to decide whether the breakdown can be trusted to explain it: the
 * balance and the completion log are two read models, and the log can lag. Printing line items that
 * do not add up to the number above them is how a child stops believing the number.
 *
 * @param entry The queue entry.
 * @returns The sum of the listed completions.
 */
export const breakdownTotal = (entry: QueueEntryLike): number =>
    (entry.unsettled ?? []).reduce(
        (total, completion) => total + (completion.reward ?? 0),
        0,
    );

/**
 * Whether the itemisation explains the balance.
 * @param entry The queue entry.
 * @returns True when there are line items and they add up to what is owed.
 */
export const breakdownExplainsBalance = (entry: QueueEntryLike): boolean =>
    (entry.unsettled ?? []).length > 0 && breakdownTotal(entry) === outstandingFor(entry);

/**
 * What the amount field starts at.
 *
 * The whole balance. A parent settling less than everything is a real case — small change, a
 * partial hand-over — but it is the rare one, and defaulting to it would make the common case a
 * typing exercise performed while holding a wallet.
 *
 * @param entry The queue entry.
 * @returns The amount to pre-fill.
 */
export const defaultSettlement = (entry: QueueEntryLike): number => outstandingFor(entry);

/**
 * Keeps a typed amount inside what the stepper may reach.
 *
 * An affordance, not a rule: the server decides whether an amount is acceptable and says so in the
 * household's language. This only stops the +/- buttons walking past the ends.
 *
 * @param amount The amount currently in the field.
 * @param owed What the member is owed.
 * @returns The amount, clamped to between nothing and the balance.
 */
export const clampSettlement = (
    amount: number | null | undefined,
    owed: number,
): number => {
    if (amount === null || amount === undefined || !Number.isFinite(amount)) return 0;
    return Math.min(Math.max(0, Math.round(amount)), Math.max(0, owed));
};

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Payday — settling the whole household in one act.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ THIS SCREEN SHOWS EVERY CHILD'S BALANCE AT ONCE. IT IS NOT A LEADERBOARD AND MUST NOT BECOME ONE.
 *
 * Everything below is a function of its arguments. Nothing here decides whether an amount is
 * acceptable — `PayOutValidator` on the server owns that and answers in the household's language.
 * What these functions own is the order the members appear in, which members are part of today's
 * payday, and what a parent is told afterwards when only some of it landed.
 */

/**
 * The queue in the order the server gave it: role, then name.
 *
 * A copy rather than the input array, so a caller cannot sort the query's data in place — but the
 * ORDER is never touched. There is no second argument, no comparator and no options object, and none
 * may be added. The same shape, and the same reasoning, as `householdOrder` on the family screen.
 *
 * ⚠ **Never sort this by what anybody is owed.** `PayoutQueueEntry.Outstanding` returns role-then-name
 * for a reason it states at length: with the whole household on one page under a single confirm, the
 * vertical order stops being a worklist priority and becomes a statement about the people in it. By
 * amount is the obvious "helpful" sort and it is a ranking of children by money. Longest-waiting —
 * which this list used to be — is a ranking too, and a crueller one, because it puts the child who has
 * been let down most at the top of a column the parent reads as a priority list.
 *
 * It exists as a named function rather than as no code at all so that the guarantee has a spec, and
 * so anyone reaching for `.sort()` has to delete a test that says why not.
 *
 * @param entries The queue, as `Outstanding` returned it.
 * @returns The same members, in the same order.
 */
export const paydayOrder = <TEntry>(entries: readonly TEntry[]): TEntry[] => [...entries];

/**
 * Anything that names a member.
 *
 * A `Guid` off the wire, a plain string in a spec. Declared by what this module actually does with it
 * — stringify it, and use that as the key the screen indexes amounts and outcomes by — rather than as
 * `Guid`, which would drag the Arc runtime into every spec process for a value used as a map key.
 */
export type MemberIdLike = { toString(): string };

/**
 * A queue entry the payday flow can act on.
 *
 * Separate from {@link QueueEntryLike} because reading a balance does not need to know whose it is,
 * and settling does. Keeping the id off the smaller shape is what lets the specs for the arithmetic
 * state only the numbers they are about.
 */
export interface PaydayEntryLike extends QueueEntryLike {
    /** Who is owed. */
    readonly memberId: MemberIdLike;
}

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * How a debt was settled.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ NOTHING HERE SELECTS A MECHANISM THE APP THEN PERFORMS. The app does not move money and never
 * will; the choice is a parent saying what they did in the kitchen, and the only thing that changes
 * is what gets written down. See the remarks on `SettlementKind` in the C#.
 *
 * The screen keys on a string rather than on the generated numeric enum, because that is what a
 * `SegmentedControl` speaks and because `'savings'` in a spec failure reads as itself while `2` does
 * not. The conversion happens once, in `paydayPlan`, on the way to the wire.
 */

/** How a parent says they settled, as this screen holds it. */
export type SettlementChoice = 'cash' | 'savings';

/**
 * What every row starts on.
 *
 * Coins, because that is the common case, and a row a parent has not touched must cost them no taps
 * at all. The whole point of the alternative is to unblock the Saturdays when there is no cash in
 * the house — not to make the ordinary Saturday into a form.
 */
export const defaultSettlementChoice: SettlementChoice = 'cash';

/**
 * Whether a stale settlement plan may be submitted.
 *
 * A successful or unknown settlement remains unresolved until a fresh successful queue answer
 * replaces the plan it was made from. Re-enabling against retained rows can record one physical
 * partial payout twice because each command receives a fresh server-side settlement id.
 *
 * @param queryUnavailable Whether the refresh failed or timed out.
 * @param queryPerforming Whether a refresh is still in flight.
 * @param awaitingReconciliation Whether an accepted or unknown command still awaits a fresh answer.
 * @returns True only when the plan is based on a settled successful queue answer.
 */
export const settlementPlanIsActionable = (
    queryUnavailable: boolean,
    queryPerforming: boolean,
    awaitingReconciliation: boolean,
): boolean => !queryUnavailable && !queryPerforming && !awaitingReconciliation;

/**
 * The value the command carries for a choice.
 *
 * @param choice What the parent picked.
 * @returns The settlement kind to send.
 */
export const settlementKindOf = (choice: SettlementChoice): SettlementKind =>
    choice === 'savings' ? SettlementKind.savings : SettlementKind.cash;

/** One member's place in today's payday: who, how much, and how a parent says they settled it. */
export interface PaydayLine {
    /** Who is being settled. */
    readonly memberId: string;
    /** What they are shown as, so an outcome can be reported by name. */
    readonly name: string;
    /** What the parent says was settled, in whole kroner. */
    readonly amount: number;
    /** How the parent says they settled it. */
    readonly kind: SettlementKind;
}

/**
 * Who today's payday covers, and for how much.
 *
 * One line per member with something to record, in the order the rows are drawn. **That the plan and
 * the rows share an order is the point, not a coincidence:** the report afterwards names members, and
 * a parent reads it against the list in front of them. A plan built in a different order than the
 * screen turns "the third one did not go through" into a puzzle.
 *
 * **A member whose amount is zero is left out of the payday rather than sent and refused.** That is
 * the whole of the "settle only one person today" affordance — clear the other fields — and it costs
 * no extra control on a row that already has an amount on it. Sending a zero would earn a refusal
 * from `PayOutValidator` saying an amount must be entered, which is a true sentence about a request
 * nobody meant to make.
 *
 * @param entries The queue, in the order it was received.
 * @param amounts What the parent has typed, keyed by member id. A member with no entry here is taken
 * to be settling their whole balance, which is what the field is pre-filled with.
 * @param choices How the parent says they settled, keyed by member id. A member with no entry here
 * is taken to have been handed coins — the row's own default, and the case that must stay free.
 * @returns One line per member to settle, in row order, each clamped to whole kroner within the
 * balance.
 */
export const paydayPlan = (
    entries: readonly PaydayEntryLike[],
    amounts: Readonly<Record<string, number>>,
    choices: Readonly<Record<string, SettlementChoice>> = {},
): PaydayLine[] =>
    paydayOrder(entries)
        .map((entry) => {
            const memberId = String(entry.memberId);
            return {
                memberId,
                name: entry.name,
                amount: clampSettlement(
                    amounts[memberId] ?? defaultSettlement(entry),
                    outstandingFor(entry),
                ),
                // Never `SettlementKind.none`. The server refuses that, correctly — a settlement
                // nobody said anything about would otherwise be filed under a guess — so an absent
                // choice resolves to the default here rather than travelling as an unset.
                kind: settlementKindOf(choices[memberId] ?? defaultSettlementChoice),
            };
        })
        .filter((line) => line.amount > 0);

/**
 * What became of one member's settlement.
 *
 * Three states rather than two, and the third is the one that matters. `recorded` and `refused` are
 * both answers; `unrecorded` is the absence of one, and conflating it with `refused` is how a parent
 * hands over the same coins twice.
 */
export type SettlementOutcome = 'recorded' | 'refused' | 'unrecorded';

/** A command result, as only this module needs to read one. */
export interface CommandOutcomeLike {
    /** The server accepted it. */
    readonly isSuccess: boolean;
    /** The caller was allowed to ask. */
    readonly isAuthorized: boolean;
    /** The command passed validation. */
    readonly isValid: boolean;
    /** Why validation refused it, if it did. */
    readonly validationResults: readonly unknown[];
}

/**
 * Whether a settlement was recorded, refused, or neither.
 *
 * ⚠ **The distinction is about what reached the event store, not about what the parent should read.**
 *
 * - `isSuccess` — the append happened. Nothing to do.
 * - Refused by authorization or by validation — **nothing was appended.** Both run ahead of the
 *   handler in Arc's pipeline, so a command that fails either has not reached `PayOut.Handle` and no
 *   `RewardSettled` exists. Re-sending it is safe.
 * - Anything else — the request failed with an exception and no verdict. Arc's `Command.execute`
 *   catches a transport failure and hands it back as an ordinary failed result, so a home LAN that
 *   dropped the connection and a server that threw *after* appending are the same object here. The
 *   settlement may or may not exist.
 *
 * That last case is why {@link retryable} exists and why it deliberately excludes these. A retry that
 * re-sends an `unrecorded` settlement is the one bug on this screen that costs real money out of a
 * real wallet.
 *
 * @param result What the command came back with.
 * @returns Which of the three happened.
 */
export const classifySettlement = (result: CommandOutcomeLike): SettlementOutcome => {
    if (result.isSuccess) return 'recorded';
    if (!result.isAuthorized) return 'refused';
    if (!result.isValid || result.validationResults.length > 0) return 'refused';
    return 'unrecorded';
};

/** One member's line after the attempt, with whatever the server said about it. */
export interface PaydaySettlement extends PaydayLine {
    /** What became of it. */
    readonly outcome: SettlementOutcome;
    /** What the server said, already localized. Empty when it was recorded. */
    readonly problems: readonly string[];
}

/** A settlement that must be observed in a fresh queue before its old plan is discarded. */
export interface PendingSettlementReconciliation {
    /** The member whose retained row must change. */
    readonly memberId: string;
    /** The greatest balance a successful settlement may leave. */
    readonly maximumOwedAfter: number;
}

/**
 * Builds durable reconciliation markers for outcomes that may have appended.
 *
 * @param settlements The completed command batch.
 * @param entries The queue the batch was planned against.
 * @returns One marker per recorded or ambiguous settlement.
 */
export const pendingSettlementReconciliations = (
    settlements: readonly PaydaySettlement[],
    entries: readonly PaydayEntryLike[],
): PendingSettlementReconciliation[] =>
    settlements
        .filter(
            (settlement) =>
                settlement.outcome === 'recorded' || settlement.outcome === 'unrecorded',
        )
        .map((settlement) => {
            const before = entries.find(
                (entry) => entry.memberId.toString() === settlement.memberId,
            );
            return {
                memberId: settlement.memberId,
                maximumOwedAfter: Math.max(
                    0,
                    outstandingFor(
                        before ?? {
                            name: settlement.name,
                            owed: 0,
                            oldestUnsettledOn: '',
                        },
                    ) - settlement.amount,
                ),
            };
        });

/**
 * Keeps markers whose expected balance change is not visible yet.
 *
 * An absent row means nothing is owed and therefore reconciles every settlement for that member.
 * A successful but stale cached answer leaves the old, larger balance and cannot clear the marker.
 *
 * @param pending Reconciliation markers retained across component mounts.
 * @param entries A successful queue answer.
 * @returns Markers still waiting for their balance movement.
 */
export const unreconciledSettlements = (
    pending: readonly PendingSettlementReconciliation[],
    entries: readonly PaydayEntryLike[],
): PendingSettlementReconciliation[] =>
    pending.filter((marker) => {
        const current = entries.find(
            (entry) => entry.memberId.toString() === marker.memberId,
        );
        return current !== undefined && outstandingFor(current) > marker.maximumOwedAfter;
    });

/** What a payday came to, split by how the household says it settled. */
export interface KindTotals {
    /** Recorded as coins in a hand, in whole kroner. */
    readonly cash: number;
    /** Recorded as money put away where it stays theirs, in whole kroner. */
    readonly savings: number;
}

/**
 * What was recorded, split by kind.
 *
 * ⚠ **A summary of one batch, and it must never become a running total.** A standing "in the
 * sparegris" figure would be a second balance the app keeps about money it cannot see: it never
 * learns when the child takes some out, so it would drift, and the drift surfaces as the app telling
 * her she has money she has already spent. One pot, and the pot is `MemberStanding.Owed()`. This
 * exists so the sentence a parent reads after tapping confirm describes what they actually did —
 * "40 kr handed over, 50 kr put away" — and it is discarded with the rest of the batch.
 *
 * @param settlements The settlements to add up.
 * @returns The two totals.
 */
export const totalsByKind = (settlements: readonly PaydaySettlement[]): KindTotals => ({
    cash: settlements
        .filter((settlement) => settlement.kind !== SettlementKind.savings)
        .reduce((total, settlement) => total + settlement.amount, 0),
    savings: settlements
        .filter((settlement) => settlement.kind === SettlementKind.savings)
        .reduce((total, settlement) => total + settlement.amount, 0),
});

/** An honest account of a payday, once every member has been attempted. */
export interface PaydayAccount {
    /** Members whose settlement the server accepted. */
    readonly recorded: readonly PaydaySettlement[];
    /** Members the server declined before appending anything. Safe to send again. */
    readonly refused: readonly PaydaySettlement[];
    /** Members whose settlement got no verdict. May or may not exist. Never re-sent automatically. */
    readonly unrecorded: readonly PaydaySettlement[];
    /** What was recorded as settled, in whole kroner, whatever the kind. */
    readonly recordedTotal: number;
    /** The same total, split by how the parent says they settled. */
    readonly recordedByKind: KindTotals;
    /** Both kinds were used today, so the split is worth printing rather than repeating the total. */
    readonly recordedInMoreThanOneWay: boolean;
    /** Nothing was attempted. */
    readonly isEmpty: boolean;
    /** Everything attempted was recorded. */
    readonly everythingWasRecorded: boolean;
    /** Something needs a person to look at it. */
    readonly needsAttention: boolean;
}

/**
 * What to tell a parent when the batch is over.
 *
 * Written as an account rather than as a success flag because a payday is **not** all-or-nothing and
 * must not be reported as one. The commands go out one member at a time and each is a separate fact
 * on a separate stream; three landing and one not is an ordinary Saturday, not an error state. A
 * screen that showed "payday failed" would be telling a parent that Emily, Oskar and Mamma are
 * unsettled when they are not, and the next thing that happens is somebody pays them again.
 *
 * The batch never stops early for the same reason. A refusal for one member says nothing about the
 * next, and by the time the confirm was tapped the coins were already out of the wallet — declining
 * to record Oskar's handover because Emily's was refused makes the ledger less true, not safer.
 *
 * @param settlements Every member attempted, in the order they were attempted.
 * @returns The three groups, the total recorded, and whether anybody still needs looking at.
 */
export const accountFor = (settlements: readonly PaydaySettlement[]): PaydayAccount => {
    const recorded = settlements.filter(
        (settlement) => settlement.outcome === 'recorded',
    );
    const refused = settlements.filter((settlement) => settlement.outcome === 'refused');
    const unrecorded = settlements.filter(
        (settlement) => settlement.outcome === 'unrecorded',
    );
    const byKind = totalsByKind(recorded);

    return {
        recorded,
        refused,
        unrecorded,
        recordedTotal: recorded.reduce(
            (total, settlement) => total + settlement.amount,
            0,
        ),
        recordedByKind: byKind,
        recordedInMoreThanOneWay: byKind.cash > 0 && byKind.savings > 0,
        isEmpty: settlements.length === 0,
        everythingWasRecorded:
            settlements.length > 0 && recorded.length === settlements.length,
        needsAttention: refused.length > 0 || unrecorded.length > 0,
    };
};

/**
 * The members a retry may safely cover.
 *
 * ⚠ **Only the refused ones, and the exclusions are the entire value of this function.**
 *
 * - A `recorded` member is excluded because their `RewardSettled` exists. Sending it again appends a
 *   second one and the app then believes a parent handed over twice what they did.
 * - An `unrecorded` member is excluded because **nobody knows** whether theirs exists — see
 *   {@link classifySettlement}. A one-tap retry over an unknown is a coin flip with somebody's pocket
 *   money, so the screen names them and stops, and a person decides with the refreshed balance in
 *   front of them.
 * - A `refused` member is safe: Arc ran authorization and validation before the handler, so nothing
 *   was appended and the same amount may be sent again.
 *
 * The other half of the guarantee is not here: the queue is re-read from the server after every batch,
 * so a retry is planned against balances that already reflect whatever landed. Between the two, a
 * retry cannot double-record. Neither is a substitute for the other, and `PayOut` carries no
 * idempotency key, so removing either one reintroduces the double payment.
 *
 * @param settlements Every member attempted.
 * @returns The ones that can be sent again unchanged.
 */
export const retryable = (settlements: readonly PaydaySettlement[]): PaydaySettlement[] =>
    settlements.filter((settlement) => settlement.outcome === 'refused');
