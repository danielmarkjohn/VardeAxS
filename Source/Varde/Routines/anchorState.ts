/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Reading an `Anchor` off the wire, and the weekday mask beside it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, and shared by both Routines screens: the runner needs an anchor's name above a card, and the
 * catalogue groups by anchor and has to say which days a plan runs on.
 *
 * ⚠ The `Anchor` members are Norwegian — `nårJegVåkner`, `etterFrokost`, `etterSkolen`, `førMiddag`,
 * `etterMiddag`, `førLeggetid` — because they are what the family says to each other, and the enum is
 * generated from C# that spells them that way. They are referenced here exactly as generated. The
 * locale tree keeps the same keys and the same Norwegian *names* in both languages, like `Plikt` and
 * `Oppdrag`; the gloss beside each is what crosses the language.
 */

import { Anchor } from './Anchor';

/** The key an anchor is looked up under in `strings.routines.anchor`. */
export type AnchorKey =
    | 'nårJegVåkner'
    | 'etterFrokost'
    | 'etterSkolen'
    | 'førMiddag'
    | 'etterMiddag'
    | 'førLeggetid';

/**
 * Every anchor a routine can hang off, in the order the day happens.
 *
 * The order is the enum's own numbering, written out rather than derived: `Object.values` on a
 * TypeScript numeric enum yields the reverse name mapping as well, so deriving it produces twelve
 * entries, half of them strings, and the bug only shows up as a duplicated group heading.
 */
export const anchorsInDayOrder: readonly Anchor[] = [
    Anchor.nårJegVåkner,
    Anchor.etterFrokost,
    Anchor.etterSkolen,
    Anchor.førMiddag,
    Anchor.etterMiddag,
    Anchor.førLeggetid,
];

const keysByAnchor: Readonly<Record<number, AnchorKey>> = {
    [Anchor.nårJegVåkner]: 'nårJegVåkner',
    [Anchor.etterFrokost]: 'etterFrokost',
    [Anchor.etterSkolen]: 'etterSkolen',
    [Anchor.førMiddag]: 'førMiddag',
    [Anchor.etterMiddag]: 'etterMiddag',
    [Anchor.førLeggetid]: 'førLeggetid',
};

/**
 * The locale key for an anchor, or `undefined` when there is nothing to name.
 *
 * `Anchor.none` is the unset sentinel, and `DefineValidator` refuses a routine without an anchor, so
 * it should never reach a screen. It is handled anyway, and by returning nothing rather than a label:
 * a routine that somehow arrives unanchored is drawn with no anchor line at all, which says less than
 * the truth but nothing untrue. Rendering the word "None" over a child's morning would be worse than
 * silence, and a thrown lookup would take the whole day's screen with it.
 *
 * @param anchor The anchor as it arrived, numbered by the generated `Anchor` enum.
 * @returns The key into `strings.routines.anchor`, or `undefined`.
 */
export const anchorKey = (anchor: number): AnchorKey | undefined => keysByAnchor[anchor];

/*
 * ── The weekday mask ─────────────────────────────────────────────────────────────────────────────
 *
 * `Routine.days` crosses the wire as a NUMBER, not as the `Weekdays` enum: `RoutineDays` is an `int`
 * concept for the same reason `ChoreSchedule` is, because a `[Flags]` enum cannot round-trip through
 * `Cratis.Json.EnumConverter` — it tests every value it reads with `Enum.IsDefined`, which is the
 * wrong question about a mask whose combinations are composed at runtime. Tuesday | Thursday is 10,
 * which nobody declared.
 *
 * So the bit test happens here, in the state module, and never in a view. It is the same bit test
 * `RoutineDays.Includes` does on the server: AND the mask with the bit for the day in question.
 */

/** The weekday bits, mirroring `Varde.Chores.Weekdays`. Kept in step by hand — this is wire format. */
const weekdayBits: readonly number[] = [
    1 << 6, // Sunday — `Date.getDay()` numbers Sunday zero; the mask numbers it last.
    1 << 0, // Monday
    1 << 1, // Tuesday
    1 << 2, // Wednesday
    1 << 3, // Thursday
    1 << 4, // Friday
    1 << 5, // Saturday
];

/**
 * Whether a routine's day mask includes a given weekday.
 *
 * @param days The mask as it arrived on `Routine.days`.
 * @param dayOfWeek The weekday, numbered as `Date.prototype.getDay()` numbers it — Sunday is zero.
 * @returns True when the routine is part of that day.
 */
export const runsOnWeekday = (days: number, dayOfWeek: number): boolean => {
    if (dayOfWeek < 0 || dayOfWeek >= weekdayBits.length) return false;
    return (days & weekdayBits[dayOfWeek]) !== 0;
};

/**
 * Whether a routine's day mask includes a given date.
 *
 * Takes the date rather than reading a clock, so this module stays pure and a spec can pin the day
 * instead of depending on when it runs.
 *
 * @param days The mask as it arrived on `Routine.days`.
 * @param date The date to test.
 * @returns True when the routine is part of that date's day.
 */
export const runsOnDate = (days: number, date: Date): boolean =>
    runsOnWeekday(days, date.getDay());
