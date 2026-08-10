import type { DateOnlyLike } from 'Locales/dates';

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
    (entry.unsettled ?? []).reduce((total, completion) => total + (completion.reward ?? 0), 0);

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
export const clampSettlement = (amount: number | null | undefined, owed: number): number => {
    if (amount === null || amount === undefined || !Number.isFinite(amount)) return 0;
    return Math.min(Math.max(0, Math.round(amount)), Math.max(0, owed));
};
