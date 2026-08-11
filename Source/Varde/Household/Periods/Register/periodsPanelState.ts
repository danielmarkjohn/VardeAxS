import { toDateParts, type DateOnlyLike, type DateParts } from 'Locales/dates';

import { PeriodKind } from '../PeriodKind';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Which declared periods the household screen draws, and in what order.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure and clockless: today arrives as an argument, the same discipline `IHouseholdClock` imposes on
 * the server. A module that asked the browser what day it was could not be specified, and this is
 * the file where "has it started" and "is it over" are decided.
 *
 * ⚠ **Nothing here resolves an overlap, and nothing here may.** Which period the household is
 * actually living in on a given day is `Periods.InForceOn`'s, on the server, and the banner reads it
 * through `PeriodToday`. This list is an administration table: it shows every period standing, and
 * two overlapping ones are two rows because a parent declared two things and both are true.
 */

/** One declared period, as loosely as it can actually arrive off the query. */
export interface DeclaredPeriodLike {
    /** The period, so it can be withdrawn again. */
    readonly id?: unknown;
    /** The household's own word for it. */
    readonly name?: string;
    /** What it does to the board and the routines. */
    readonly kind?: PeriodKind;
    /** The first day it covers. */
    readonly from?: DateOnlyLike;
    /** The last day it covers. */
    readonly until?: DateOnlyLike;
}

/** Whether a row is running now or still ahead. */
export type PeriodStanding = 'now' | 'upcoming';

/** One row of the periods table. */
export interface PeriodRow<TPeriod extends DeclaredPeriodLike> {
    /** The period itself, for the withdraw button to name. */
    readonly period: TPeriod;
    /** The id as a string, for a React key and for the command. */
    readonly id: string;
    /** The household's own word for it. */
    readonly name: string;
    /** Whether today falls inside it. */
    readonly standing: PeriodStanding;
    /** The first day, normalized. */
    readonly from: DateParts;
    /** The last day, normalized. */
    readonly until: DateParts;
}

/** Path into `strings.household.periods.kinds` for a kind. */
export type PeriodKindKey = 'ferie' | 'away' | 'none';

/**
 * The strings key for a kind.
 *
 * An unrecognised value maps to `none` rather than throwing: a kind added on the server before the
 * frontend learns about it should print "Not set", not blank out the row.
 *
 * ⚠ `away` rather than `borte`. The enum member is Norwegian because it is a value in the model, but
 * the *label* is a translated one — unlike `Plikt` and `Oppdrag`, a period's kind has an ordinary
 * English word, so it gets one. Only the household's own `name` crosses the languages untouched.
 *
 * @param kind The period's kind.
 * @returns The key to read out of `strings.household.periods.kinds`.
 */
export const periodKindKey = (kind: PeriodKind | undefined): PeriodKindKey => {
    switch (kind) {
        case PeriodKind.ferie:
            return 'ferie';
        case PeriodKind.borte:
            return 'away';
        default:
            return 'none';
    }
};

/** A day as one comparable number, so two of them sort without a `Date` and without a timezone. */
const ordinalOf = (parts: DateParts): number => parts.year * 10000 + parts.month * 100 + parts.day;

/**
 * The periods worth showing a parent, in the order the year happens.
 *
 * **Periods that are over are dropped, and they are dropped here rather than on the server.** The
 * register keeps them, because the fold that builds it is replayed from the start of the log and
 * cannot reach for a clock without making the same history reduce to a different answer on a
 * different day. So the filtering is the reader's job — and a screen listing every hyttetur since
 * the household started using the app would bury the two rows that are about this month.
 *
 * ⚠ **Dropping them is a display choice and must never become a count.** Nothing anywhere totals how
 * many periods a household declared, how many days it was away, or how many it took back. Those are
 * numbers about a family's choices, which is the shape `domain.md` keeps out.
 *
 * A period with unreadable dates is dropped too. It cannot be placed on the year, so a row for it
 * would be a name with two blanks beside it and a button that withdraws something the parent cannot
 * identify.
 *
 * @param periods Every period standing, as the register holds them.
 * @param today Today, in the household's day.
 * @returns The rows to draw: running first, then upcoming, each in date order.
 */
export const periodRows = <TPeriod extends DeclaredPeriodLike>(
    periods: readonly TPeriod[] | undefined,
    today: DateParts
): PeriodRow<TPeriod>[] => {
    const now = ordinalOf(today);

    return (periods ?? [])
        .map(period => {
            const from = toDateParts(period.from);
            const until = toDateParts(period.until);
            if (!from || !until) return undefined;

            // Inclusive at both ends, the same reading Periods.Covers takes. An exclusive end here
            // would quietly move a row out of "on now" on its own last day.
            const standing: PeriodStanding = ordinalOf(from) <= now ? 'now' : 'upcoming';

            return {
                period,
                id: String(period.id ?? ''),
                name: period.name?.trim() ?? '',
                standing,
                from,
                until,
            };
        })
        .filter((row): row is PeriodRow<TPeriod> => row !== undefined)
        .filter(row => ordinalOf(row.until) >= now)
        .sort((left, right) => ordinalOf(left.from) - ordinalOf(right.from));
};
