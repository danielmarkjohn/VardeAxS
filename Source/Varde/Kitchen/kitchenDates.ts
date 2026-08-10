/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Days, as the Kitchen screens have to survive them.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no server, and deliberately **no clock**. Today arrives as an argument on every
 * function that needs it, so a spec can pin the date rather than depend on when it runs — the same
 * discipline `IHouseholdClock` imposes on the backend.
 *
 * Reading a day off the wire — the `DateOnly.MinValue` sentinel guard and the two locale-driven
 * formatters — is `Locales/dates.ts`, shared with the four other modules that had each copied it.
 * It is re-exported below so every Kitchen screen still reads a day through this module.
 *
 * What is genuinely the Kitchen's, and stays: the week arithmetic (a Monday-anchored week, moving by
 * whole days, ordering two days) and {@link toDateOnly}. The last one is the reason this file exists
 * at all rather than every screen importing the shared module directly — it needs a real
 * `DateOnly` value from `@cratis/fundamentals`, and the shared module deliberately carries no
 * runtime import so that a pure state module can re-export it without breaking spec loading.
 */

import { DateOnly } from '@cratis/fundamentals';

import type { DateParts } from 'Locales/dates';

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { formatDayAndMonth, formatWeekday, intlLocale, toDateParts } from 'Locales/dates';

/** Days in a week. Named because it appears in three calculations below. */
export const daysInWeek = 7;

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

