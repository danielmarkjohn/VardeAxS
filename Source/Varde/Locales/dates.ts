import type { Locale } from 'Strings';

/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Reading and writing a day, once, for the whole frontend.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Five modules arrived at the same forty lines independently — Rewards, Planning, Notifications,
 * Calendar and Kitchen each carried a private `minimumYear = 2`, a private `toDateParts` and a
 * private `intlLocale`. Each copy was correct. That is what made it dangerous: five correct copies
 * are five places a sixth module can fail to copy, and the failure prints `0001-01-01` on a wall
 * tablet rather than throwing anywhere a build can see it.
 *
 * ── Why it lives under `Locales/` ────────────────────────────────────────────────────────────────
 *
 * Because {@link intlLocale} is a function of the app's `Locale` union and nothing else, and every
 * formatter here is a function of that tag. The module that owns the language owns how a day is
 * written in it. `Components/` was the alternative and is the wrong one: a state module may not
 * take a *value* import from the `Components` barrel — it pulls `@cratis/components` and
 * `primereact/dropdown` in behind it, and under Vitest that makes the importing spec file fail to
 * LOAD rather than fail an assertion, so the specs silently stop running. See `react.md`.
 *
 * ⚠ **This module must never acquire a runtime import.** It has exactly one import and it is
 * `import type`, so it erases to nothing. That is what makes it safe for a pure `<Name>State.ts` to
 * re-export, which is how five modules reach it. Anything needing `DateOnly` from
 * `@cratis/fundamentals` — building a value to put back on the wire — belongs in the slice that
 * sends it, not here; `Kitchen/kitchenDates.ts` keeps `toDateOnly` for exactly that reason.
 *
 * Pure, and deliberately **clockless**. Nothing here asks the browser what day it is. Today arrives
 * as an argument wherever it is needed, the same discipline `IHouseholdClock` imposes on the server.
 */

/** A calendar day, as `DateOnly` from `@cratis/fundamentals` exposes one. */
export interface DateParts {
    /** The year. */
    readonly year: number;
    /** The month, 1-based, as `DateOnly` numbers it. */
    readonly month: number;
    /** The day of the month. */
    readonly day: number;
}

/**
 * Anything that might arrive in a `DateOnly`-typed field.
 *
 * `null` is in the union even though the backend never sends it, and `undefined` is in it even
 * though a required field always arrives. Both are here because the cost of being wrong is
 * asymmetric: a tolerated `null` costs a heading its words, and an untolerated one throws on the
 * screen a child is looking at.
 */
export type DateOnlyLike = DateParts | string | null | undefined;

/**
 * The year at which a value stops being a date and starts being the backend's "nothing here".
 *
 * `DateOnly.MinValue` is year 1, and it is what lands in every unset `DateOnly` on the wire — a
 * completion log that has not caught up with a balance, a task nobody dated, a dish never made.
 * Two rather than one so a value that arrived a shade mangled still fails the test rather than
 * rendering as an appointment in antiquity.
 */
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
 * Tolerant of a raw `'YYYY-MM-DD'` string as well as a deserialized `DateOnly`, because which of
 * the two arrives depends on how the value reached the browser, and the one thing this must never
 * do is throw on a screen somebody is standing in front of.
 *
 * **The sentinel guard is the whole reason this function is shared.** `DateOnly.MinValue` resolves
 * to `undefined` rather than to the year 1, so an unset day prints as nothing at all instead of as
 * a chore done, a dinner eaten or an appointment kept two thousand years ago. Every formatter below
 * goes through here, so a screen cannot opt out of it by accident.
 *
 * @param value The field value.
 * @returns The day, or `undefined` when there is no real day in there.
 */
export const toDateParts = (value: DateOnlyLike): DateParts | undefined => {
    if (isDateParts(value)) {
        return value.year < minimumYear
            ? undefined
            : { year: value.year, month: value.month, day: value.day };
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

/**
 * The BCP-47 tag `Intl` should format dates under, for one of the app's two languages.
 *
 * @param locale The language being rendered.
 * @returns The tag to hand `Intl.DateTimeFormat`.
 */
export const intlLocale = (locale: Locale): string => (locale === 'no' ? 'nb-NO' : 'en-GB');

/** Builds the local `Date` a formatter needs, with no offset able to enter it. */
const asDate = (parts: DateParts): Date => new Date(parts.year, parts.month - 1, parts.day);

/**
 * A day, written the way somebody scanning a list reads one: weekday, date, no year.
 *
 * The weekday is what a person actually recognises — *"that was the day she did the dishwasher"* —
 * and the year is dropped because everything on a board, in a queue or in an inbox is near by
 * construction. A notice from a previous year means something has gone wrong that a date format
 * cannot fix.
 *
 * @param value The day to write.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDay = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    return new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(asDate(parts));
};

/**
 * A day without its weekday: date and month only.
 *
 * The form a grid wants, where the weekday is already the column heading and repeating it inside
 * every cell is noise. Named for what it produces rather than called `formatDay` with an option,
 * because the two used to be one name meaning two things in two modules and a line copied between
 * them silently changed what it drew.
 *
 * @param value The day to write.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDayAndMonth = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    return new Intl.DateTimeFormat(intlLocale(locale), {
        day: 'numeric',
        month: 'short',
    }).format(asDate(parts));
};

/**
 * A weekday name on its own, for the heading over a column of the week.
 *
 * @param value The day.
 * @param locale The language being rendered.
 * @returns The weekday, or an empty string when there is no day.
 */
export const formatWeekday = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    return new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short' }).format(asDate(parts));
};
