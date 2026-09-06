/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Pure state for the list of things a member has done.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ THIS LIST IS NOT A WEEK, AND MUST NOT BECOME ONE.
 *
 * It replaced a seven-day strip, and the reason is structural rather than a matter of tone. A grid is
 * a fixed frame with variable fill: seven cells exist whether or not anything happened in them, so a
 * quiet week is *drawn* as emptiness. A count-capped list is growing content in a fixed frame — it has
 * no empty slots at all, so a quiet week reaches a few days further back rather than getting shorter,
 * and that is invisible because no row carries a day.
 *
 * Nothing in this module may compute a length, a total, a rate, a run of days or a comparison with
 * anything. The cap lives on the server (`MemberDone.HowManyToShow`) so that even the number of rows
 * available is not a thing the browser decides — and `DoneEntry` carries no date at all, so a heat
 * map, a per-day count and a streak are unrepresentable here rather than merely forbidden. See
 * `Done.cs` for the full argument, and the spec `and_no_day_travels_with_them` for the guard.
 */

import type { DoneEntry, MemberDone } from './Done';

/** One row of the list: something that happened, and what it was worth. */
export interface DoneRow {
    /** Stable identity for the row, so React does not reorder anything by accident. */
    readonly key: string;
    /** What the chore was called on the day it was done. */
    readonly title: string;
    /** The experience it earned. */
    readonly experience: number;
    /**
     * What it paid, when it paid anything.
     *
     * `undefined` rather than zero for a Plikt, because the two are different statements and the row
     * has to be able to tell them apart: a Plikt shows no coin at all, and that absence *is* the
     * statement that belonging to a household is not paid work. A `0 kr` beside it would say
     * something else entirely.
     */
    readonly reward: number | undefined;
}

/**
 * Whether the query has actually answered.
 *
 * The generated query's `defaultValue` is `{}`, so the first render gets a `MemberDone` whose every
 * field is `undefined` — and for this screen the default is indistinguishable from a real answer,
 * because "no rows" is exactly what a brand-new member's genuine answer looks like. Drawing the empty
 * state off the rows alone therefore tells a member who has done plenty that she has done nothing,
 * for as long as the query takes.
 *
 * `memberId` is the honest probe: the server sets it on every answer it ever gives, including the
 * empty one, and nothing sets it on the default. It is on the read model for this reason as much as
 * for any other.
 *
 * @param done The query's data, which may be the generated default.
 * @returns Whether this is an answer rather than the shape of one.
 */
export const hasAnswered = (done: MemberDone | undefined): boolean =>
    Boolean(done?.memberId);

/**
 * Whether a cached answer belongs to the member currently holding the screen.
 *
 * `Mine` has no request argument, so Arc's application cache cannot separate household members by
 * query key. The payload's member id is the authority that prevents one person's recent work being
 * relabeled under the next person's profile.
 *
 * @param done The current or cached recent-work answer.
 * @param memberId The signed-in member's id.
 * @returns True only for a real answer naming this member.
 */
export const belongsToMember = (
    done: MemberDone | undefined,
    memberId: string,
): boolean => hasAnswered(done) && done!.memberId.toString() === memberId;

/**
 * The rows to draw, in the order the server gave them.
 *
 * Most recent first, decided on the server where the dates still exist and specified there. **Never
 * re-ordered here, and never sorted by anything** — an ordering derived in the browser from what is
 * on the rows could only be derived from experience or from money, and either one is a ranking of a
 * member's own work against itself.
 *
 * @param done The query's data, which may be the generated default.
 * @returns One row per completion, in the server's order.
 */
export const rowsOf = (done: MemberDone | undefined): DoneRow[] =>
    (done?.recent ?? []).map(rowFor);

/**
 * One entry as the list draws it.
 *
 * @param entry What she did.
 * @returns The row.
 */
const rowFor = (entry: DoneEntry): DoneRow => ({
    key: String(entry.completionId),
    title: entry.title,
    // A Plikt pays nothing and must draw nothing — see the note on `DoneRow.reward`. Guarding on
    // "greater than zero" rather than on the kind is deliberate: the kind does not travel on this
    // payload, and it does not need to, because what the row is about is what the work was worth.
    reward: entry.rewardAwarded > 0 ? entry.rewardAwarded : undefined,
    experience: entry.experienceAwarded,
});
