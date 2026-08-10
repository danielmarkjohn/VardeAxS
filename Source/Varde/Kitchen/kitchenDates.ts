/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Days, as the Kitchen screens have to survive them.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no server, and deliberately **no clock**. Today arrives as an argument on every
 * function that needs it, so a spec can pin the date rather than depend on when it runs — the same
 * discipline `IHouseholdClock` imposes on the backend.
 *
 * The shape is copied from `Rewards/Queue/payoutQueueState.ts`, which already learned the two things
 * that matter here:
 *
 *   • **The backend never sends `null`.** An unset `DateOnly` is C# `DateOnly.MinValue`, i.e. year 1,
 *     and printing it gives a household a dinner in the year 1. `RememberedDish.lastMadeOn` is
 *     exactly that when `timesMade` is zero.
 *   • **Be tolerant about what actually lands in the field.** A deserialized `DateOnly` and a raw
 *     `'YYYY-MM-DD'` string both turn up depending on how a value reached the browser, and the one
 *     thing a meal calendar must not do is throw on the tablet in the kitchen.
 *
 * It is duplicated rather than imported because `payoutQueueState` is the Rewards queue's own module
 * and this is the Kitchen's; lifting the pair into a shared `Common/` module is the right fix and is
 * outside this module's files.
 */

import { DateOnly } from '@cratis/fundamentals';

import type { Locale } from 'Strings';

/** A calendar day, as `DateOnly` from `@cratis/fundamentals` exposes one. */
export interface DateParts {
    /** The year. */
    readonly year: number;
    /** The month, 1-based. */
    readonly month: number;
    /** The day of the month. */
    readonly day: number;
}

/** Anything that might arrive in a `DateOnly`-typed field. */
export type DateOnlyLike = DateParts | string | null | undefined;

/** The year the backend's "nothing here" sentinel sits in, which must never be printed as a day. */
const minimumYear = 2;

/** Days in a week. Named because it appears in three calculations below. */
export const daysInWeek = 7;

const isDateParts = (value: unknown): value is DateParts =>
    typeof value === 'object' &&
    value !== null &&
    typeof (value as DateParts).year === 'number' &&
    typeof (value as DateParts).month === 'number' &&
    typeof (value as DateParts).day === 'number';

/**
 * Normalizes whatever landed in a `DateOnly` field into plain parts.
 *
 * `DateOnly.MinValue` resolves to `undefined` rather than to the year 1, so it prints as nothing at
 * all instead of as a dinner two thousand years ago.
 *
 * @param value The field value.
 * @returns The day, or `undefined` when there is no real day in there.
 */
export const toDateParts = (value: DateOnlyLike): DateParts | undefined => {
    if (isDateParts(value)) {
        return value.year < minimumYear ? undefined : { year: value.year, month: value.month, day: value.day };
    }

    if (typeof value === 'string') {
        const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
        if (!match) return undefined;
        const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
        return parts.year < minimumYear ? undefined : parts;
    }

    return undefined;
};

/**
 * The day as a `DateOnly` a command or a query parameter can carry.
 * @param parts The day.
 * @returns The `DateOnly` to put on the wire.
 */
export const toDateOnly = (parts: DateParts): DateOnly => DateOnly.from(parts.year, parts.month, parts.day);

/** A day as one comparable number, so two days can be ordered without constructing a `Date`. */
const asOrdinal = (parts: DateParts): number => parts.year * 10000 + parts.month * 100 + parts.day;

/**
 * Compares two days.
 * @param left The first day.
 * @param right The second day.
 * @returns Negative when `left` is earlier, zero when they are the same day, positive when later.
 */
export const compareDays = (left: DateParts, right: DateParts): number =>
    asOrdinal(left) - asOrdinal(right);

/**
 * Whether two days are the same day.
 * @param left The first day.
 * @param right The second day.
 * @returns True when they name the same date.
 */
export const isSameDay = (left: DateParts, right: DateParts): boolean => compareDays(left, right) === 0;

/**
 * Moves a day by whole days, forwards or backwards.
 *
 * Goes through the browser's `Date` for the arithmetic only — month lengths and leap years are not
 * worth reimplementing — and comes straight back out as parts, so nothing downstream ever holds a
 * `Date` with a timezone attached to it.
 *
 * @param parts The day to move.
 * @param days How many days to add. Negative moves backwards.
 * @returns The resulting day.
 */
export const addDays = (parts: DateParts, days: number): DateParts => {
    const moved = new Date(parts.year, parts.month - 1, parts.day + days);
    return { year: moved.getFullYear(), month: moved.getMonth() + 1, day: moved.getDate() };
};

/**
 * The Monday of the week a day falls in.
 *
 * Monday-anchored to match `Balance.StartOfWeek` on the server. A week that started on Sunday in the
 * browser and on Monday in the read model would draw the calendar one column out of step with the
 * observations underneath it.
 *
 * @param parts Any day of the week wanted.
 * @returns That week's Monday.
 */
export const startOfWeek = (parts: DateParts): DateParts => {
    // `getDay()` is 0 for Sunday, so Sunday is six days after its Monday rather than one day before.
    const weekday = new Date(parts.year, parts.month - 1, parts.day).getDay();
    const sinceMonday = weekday === 0 ? daysInWeek - 1 : weekday - 1;
    return addDays(parts, -sinceMonday);
};

/** The BCP-47 tag `Intl` should format dates under, for one of the app's two languages. */
export const intlLocale = (locale: Locale): string => (locale === 'no' ? 'nb-NO' : 'en-GB');

/**
 * A weekday name, for the heading over a column of the week.
 * @param value The day.
 * @param locale The language being rendered.
 * @returns The weekday, or an empty string when there is no day.
 */
export const formatWeekday = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const date = new Date(parts.year, parts.month - 1, parts.day);
    return new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short' }).format(date);
};

/**
 * A day, written the way somebody scanning a week reads one: day and month, no year.
 *
 * The year is dropped because a meal calendar is always looking at a week somebody navigated to, and
 * the heading above the grid already says which one.
 *
 * @param value The day.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDay = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const date = new Date(parts.year, parts.month - 1, parts.day);
    return new Intl.DateTimeFormat(intlLocale(locale), { day: 'numeric', month: 'short' }).format(date);
};
