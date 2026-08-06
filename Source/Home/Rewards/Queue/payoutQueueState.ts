import type { Locale } from 'Strings';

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
 */

/** A calendar day, as `DateOnly` from `@cratis/fundamentals` exposes one. */
export interface DateParts {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

/** Anything that might arrive in a `DateOnly`-typed field. */
export type DateOnlyLike = DateParts | string | null | undefined;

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

/** The date the backend uses for "nothing here", which must never be printed as a real day. */
const minimumYear = 2;

const isDateParts = (value: unknown): value is DateParts =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as DateParts).year === 'number' &&
    typeof (value as DateParts).month === 'number' &&
    typeof (value as DateParts).day === 'number';

/**
 * Normalizes whatever landed in a `DateOnly` field into plain parts.
 *
 * Tolerant of a raw `'YYYY-MM-DD'` string as well as a deserialized `DateOnly`, because the one
 * thing this must never do is throw on the screen a parent opens with a wallet in their hand. An
 * unreadable date costs the itemisation a line; an exception costs the whole queue.
 *
 * `DateOnly.MinValue` — what the server sends when a member's completion log has not caught up with
 * their balance — resolves to `undefined` rather than to the year 1, so it prints as nothing at all
 * instead of as a chore done two thousand years ago.
 *
 * @param value The field value.
 * @returns The day, or `undefined` when there is no real day in there.
 */
export const toDateParts = (value: DateOnlyLike): DateParts | undefined => {
    if (isDateParts(value)) {
        return value.year < minimumYear ? undefined : value;
    }

    if (typeof value === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
        if (!match) return undefined;
        const parts = {
            year: Number(match[1]),
            month: Number(match[2]),
            day: Number(match[3]),
        };
        return parts.year < minimumYear ? undefined : parts;
    }

    return undefined;
};

/** The BCP-47 tag `Intl` should format dates under, for one of the app's two languages. */
export const intlLocale = (locale: Locale): string => (locale === 'no' ? 'nb-NO' : 'en-GB');

/**
 * A day, written the way a parent scanning a list reads one: weekday and date, no year.
 *
 * The year is dropped because everything in this queue is recent by construction — an unpaid chore
 * from a previous year means something has gone wrong that a date format cannot fix — and because
 * the weekday is what a parent actually recognises ("that was the day she did the dishwasher").
 *
 * @param value The day to write.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDay = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const date = new Date(parts.year, parts.month - 1, parts.day);
    return new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(date);
};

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
