/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * What a calendar entry means, before anything draws it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The decisions every Calendar screen shares: how to read a day, how to read a clock time, whose an
 * entry is, and what sort of thing it is. Pure — no React, no Arc, no DOM and, most importantly, no
 * clock. `CALENDAR.md` §1 is unusually blunt about the last one: *"'Today', 'this week', 'upcoming',
 * 'overdue' and 'is it on right now' are computed at query time from `IHouseholdClock.Today()`, every
 * time, everywhere."* Nothing in this file may ask the browser what day it is, and nothing does.
 *
 * ── Two conventions that run through the whole module ────────────────────────────────────────────
 *
 * **Inputs are declared structurally.** `OccurrenceLike` and friends are interfaces the generated
 * read models satisfy, exactly as `payoutQueueState.ts` does it — so a page hands a
 * `CalendarOccurrence` straight through, while a spec builds a plain object without instantiating a
 * `Guid` or booting Arc.
 *
 * **Output is locale KEYS, never sentences.** A weekday, a month and an event kind come back as the
 * key their word is filed under, and the view resolves it through `strings`. Same reasoning as
 * `houseShellState`'s `labelKey`: it keeps this file free of the string tree, so a spec asserts
 * `'tuesday'` rather than whichever of two languages happened to be loaded.
 *
 * The date and time readers are deliberately tolerant of a raw `'YYYY-MM-DD'` / `'HH:mm:ss'` string
 * as well as a deserialized `DateOnly` / `TimeOnly`, and they resolve the backend's unset sentinels
 * to `undefined` rather than to a real value. The DATE half of that is now `Locales/dates.ts`,
 * shared with the four other modules that had each copied it, and re-exported below so every
 * Calendar screen still reads a day through its own module. The TIME half stays here, because
 * `toTimeParts` deliberately does NOT treat midnight as unset and no other module wants that.
 */

import { toDateParts, type DateOnlyLike, type DateParts } from 'Locales/dates';

import type { IconName } from 'Components';

import { guidKey, isUnsetGuid, type GuidLike } from '../guids';

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { toDateParts } from 'Locales/dates';

/** A wall-clock time, as `TimeOnly` from `@cratis/fundamentals` exposes one. */
export interface TimeParts {
    /** The hour, 0–23. */
    readonly hour: number;
    /** The minute, 0–59. */
    readonly minute: number;
}

/** Anything that might arrive in a `TimeOnly`-typed field. */
export type TimeOnlyLike = TimeParts | string | undefined;

export type { GuidLike } from '../guids';
export { guidKey, isUnsetGuid } from '../guids';

/**
 * The year at which a date stops meaning a date and starts meaning "no end".
 *
 * `DateOnly.MaxValue` is 9999-12-31, which is what an open-ended recurrence carries. A repeat that
 * runs until the year ten thousand is a repeat that runs forever, and saying so is the only honest
 * rendering — see {@link isForever}.
 */
const foreverYear = 9999;

const isTimeParts = (value: unknown): value is TimeParts =>
    typeof value === 'object' &&
    value !== undefined &&
    value !== null &&
    typeof (value as TimeParts).hour === 'number' &&
    typeof (value as TimeParts).minute === 'number';

/**
 * Normalizes whatever landed in a `TimeOnly` field into an hour and a minute.
 *
 * ⚠ **`00:00` comes back as a real time here, not as `undefined`.** That is deliberate and it is the
 * one place this differs from {@link toDateParts}. `CALENDAR.md` §1 states the cost of the model
 * openly: *"an entry starting at exactly 00:00 is indistinguishable from an all-day entry"* — so the
 * all-day question is answered by the read model's own `isAllDay` flag and never by looking at the
 * clock. Resolving midnight to nothing here would move that decision back into a time check, which
 * is exactly the defect the flag exists to prevent. See {@link occurrenceTimeFor}.
 *
 * @param value The field value.
 * @returns The time, or `undefined` when the field held nothing readable.
 */
export const toTimeParts = (value: TimeOnlyLike): TimeParts | undefined => {
    if (isTimeParts(value)) {
        return value;
    }

    if (typeof value === 'string') {
        const match = /^(\d{1,2}):(\d{2})/.exec(value);
        if (!match) return undefined;
        return { hour: Number(match[1]), minute: Number(match[2]) };
    }

    return undefined;
};

/**
 * Whether a recurrence's end date means "no end at all".
 *
 * @param value The `repeatsUntil` field.
 * @returns True when the repeat is open-ended.
 */
export const isForever = (value: DateOnlyLike): boolean => {
    const parts = toDateParts(value);
    return !parts || parts.year >= foreverYear;
};

/**
 * The day a recurrence with no end carries.
 *
 * `RecurrenceUntil.Forever` is `DateOnly.MaxValue`, chosen over a null so no event property is ever
 * nullable — see `Recurrence.cs`. Sending it explicitly rather than omitting the field says what is
 * meant on the wire instead of relying on the server's null handling to mean the same thing.
 *
 * Lives at the module root rather than in one slice because three commands now state a recurrence —
 * `Schedule` sets it, `Recur` replaces it, and the entry screen reads it back — and a sentinel two
 * of them agreed on separately is a sentinel that can come to disagree.
 */
export const foreverDate = '9999-12-31';

/**
 * The time an entry with no clock time carries.
 *
 * `TimeOfDay.NotSet` is `TimeOnly.MinValue` — midnight — rather than a null, so no event property is
 * ever nullable (`TimeOfDay.cs`). The backend derives `isAllDay` from both times being this, which
 * is what a state module returning `undefined` for a time means: the caller sends the sentinel.
 *
 * The cost is stated openly in `CALENDAR.md` §1: an entry that genuinely starts at midnight cannot
 * be expressed, and both alternatives — a nullable on an event, or a second boolean beside the time
 * that can disagree with it — are worse.
 */
export const unsetTime = '00:00:00';

/**
 * Whether a clock field holds the backend's unset sentinel.
 *
 * Midnight is the sentinel throughout the Calendar model, so it cannot also be expressed as an end
 * time: TimeOfDay reports it as unset and the command validators treat it that way before a read
 * surface sees it. An occurrence reader must still trust its explicit isAllDay flag before looking
 * at either clock field; the entry-detail model has no such flag and necessarily inherits the
 * model's inability to distinguish an all-day entry from a midnight start.
 *
 * @param value The time field.
 * @returns True when the field is absent or carries midnight.
 */
export const isUnsetTime = (value: TimeOnlyLike): boolean => {
    const parts = toTimeParts(value);
    return !parts || (parts.hour === 0 && parts.minute === 0);
};

/*
 * `guidKey` and `isUnsetGuid` are `guids.ts` and are re-exported at the top of this file, so every
 * Calendar screen still reads an id through its own module.
 *
 * ⚠ What the unset sentinel MEANS here is Calendar's alone, and it is not what it means on a chore.
 * An entry nobody owns is not an absence but a statement — it belongs to the household — and
 * `CALENDAR.md` is explicit that rendering it as ownerless quietly demotes it. See {@link ownerFor},
 * which is where that reading lives.
 */

/**
 * The months, in the order they are numbered, as keys into `strings.common.months`.
 *
 * A list rather than a `strings` lookup for the reason spelled out on `common.months` itself:
 * `strings` is a Proxy and an array does not survive it. A caller with a month *number* indexes this
 * and then reads the tree with the key it gets back.
 */
export const monthKeys = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december',
] as const;

/** One month, as it is keyed in `strings.common.months`. */
export type MonthKey = (typeof monthKeys)[number];

/**
 * The weekdays, Monday first, as keys into `strings.common.weekdays`.
 *
 * Monday first because that is the week a Norwegian household plans in, and because it matches the
 * server's `Balance.StartOfWeek` anchor — see `CALENDAR.md` §3.
 */
export const weekdayKeys = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
] as const;

/** One weekday, as it is keyed in `strings.common.weekdays`. */
export type WeekdayKey = (typeof weekdayKeys)[number];

/**
 * Which month a day falls in.
 * @param value The day.
 * @returns The month's locale key, or `undefined` when there is no real day.
 */
export const monthKeyFor = (value: DateOnlyLike): MonthKey | undefined => {
    const parts = toDateParts(value);
    if (!parts || parts.month < 1 || parts.month > 12) return undefined;
    return monthKeys[parts.month - 1];
};

/**
 * Which weekday a day falls on.
 *
 * Calendar arithmetic on a fixed date, not a reading of the clock: the same day always produces the
 * same weekday, on any machine, in any time zone. The `Date` is built from local parts and read back
 * with `getDay`, so no offset ever enters it.
 *
 * @param value The day.
 * @returns The weekday's locale key, or `undefined` when there is no real day.
 */
export const weekdayKeyFor = (value: DateOnlyLike): WeekdayKey | undefined => {
    const parts = toDateParts(value);
    if (!parts) return undefined;

    // getDay() is Sunday-based; the household's week starts on Monday.
    const sundayBased = new Date(parts.year, parts.month - 1, parts.day).getDay();
    return weekdayKeys[(sundayBased + 6) % 7];
};

/**
 * A day as the numbers a heading is built from.
 *
 * Returned as parts rather than as a sentence because the sentence is the language's: English writes
 * "Tue 12 Aug" and Bokmål "Tir 12. aug", and the difference is a template in the locale tree rather
 * than a branch in here.
 *
 * @param value The day.
 * @returns The weekday key, the day number and the month key, or `undefined` when there is no day.
 */
export const dayHeadingFor = (
    value: DateOnlyLike
): { readonly weekday: WeekdayKey; readonly day: number; readonly month: MonthKey } | undefined => {
    const parts = toDateParts(value);
    const weekday = weekdayKeyFor(parts);
    const month = monthKeyFor(parts);
    if (!parts || !weekday || !month) return undefined;
    return { weekday, day: parts.day, month };
};

/**
 * Moves a day by a whole number of days.
 *
 * The week view's paging, and the only date arithmetic in the module. It is safe precisely because
 * it does not try to be clever: `ForWeekOf` accepts **any** day and re-anchors to Monday on the
 * server, so the browser adds seven and never has to work out where a week starts. Month and year
 * boundaries are handled by `Date` itself rather than by a table of month lengths.
 *
 * @param value The day to move from.
 * @param days How many days to move. Negative moves backwards.
 * @returns The new day, or `undefined` when there was no day to move.
 */
export const shiftDays = (value: DateOnlyLike, days: number): DateParts | undefined => {
    const parts = toDateParts(value);
    if (!parts) return undefined;

    const moved = new Date(parts.year, parts.month - 1, parts.day + days);
    return { year: moved.getFullYear(), month: moved.getMonth() + 1, day: moved.getDate() };
};

/** A day written the way a query parameter wants it. */
export const toIsoDate = (parts: DateParts): string =>
    `${parts.year.toString().padStart(4, '0')}-${parts.month
        .toString()
        .padStart(2, '0')}-${parts.day.toString().padStart(2, '0')}`;

/** An hour and a minute, each already zero-padded for `strings.common.timeLabel`. */
export interface ClockParts {
    /** The hour, two digits. */
    readonly hour: string;
    /** The minute, two digits. */
    readonly minute: string;
}

/**
 * A time as the two padded numbers a clock label is built from.
 *
 * Padded here rather than by `Intl`, and that is a decision. A calendar entry's time is a **wall
 * clock reading in one household's time zone** (`CALENDAR.md` §1) — not an instant — so running it
 * through a date formatter would ask a locale to reinterpret something that has no offset to
 * reinterpret. The separator still belongs to the language, which is why the two halves come back
 * separately and `strings.common.timeLabel` joins them.
 *
 * @param value The time.
 * @returns The padded hour and minute, or `undefined` when there was no time.
 */
export const clockPartsFor = (value: TimeOnlyLike): ClockParts | undefined => {
    const parts = toTimeParts(value);
    if (!parts) return undefined;
    return {
        hour: parts.hour.toString().padStart(2, '0'),
        minute: parts.minute.toString().padStart(2, '0'),
    };
};

/** When an entry is on, in the three shapes a screen actually draws. */
export type OccurrenceTime =
    /** No clock time at all. It occupies the day. */
    | { readonly kind: 'all-day' }
    /** A start with no end — "from 14:30". */
    | { readonly kind: 'at'; readonly start: ClockParts }
    /** A start and an end. */
    | { readonly kind: 'range'; readonly start: ClockParts; readonly end: ClockParts };

/** The parts of a calendar entry that decide when it is on. */
export interface TimedLike {
    /** Whether it runs all day rather than at a time. */
    readonly isAllDay: boolean;
    /** When it starts, or the unset sentinel. */
    readonly startsAt: TimeOnlyLike;
    /** When it ends, or the unset sentinel. */
    readonly endsAt: TimeOnlyLike;
}

/**
 * Works out how to say when an entry is on.
 *
 * ⚠ **`isAllDay` is read, never inferred here.** The occurrence read model has already applied the
 * domain's `TimeOnly.MinValue` sentinel rule, under which a midnight start means all day and a
 * genuinely timed midnight start cannot be expressed. Keeping that decision at the read-model
 * boundary prevents this formatter from inventing a second, subtly different interpretation.
 *
 * An unset end is the midnight sentinel, not an end equal to the start. Reading those as equivalent
 * made every ordinary start-only entry claim it ended at midnight; the validator already prevents
 * a zero-length appointment from being stored.
 *
 * @param occurrence The entry.
 * @returns Which of the three shapes to draw.
 */
export const occurrenceTimeFor = (occurrence: TimedLike): OccurrenceTime => {
    if (occurrence.isAllDay) return { kind: 'all-day' };

    const start = clockPartsFor(occurrence.startsAt);
    if (!start) return { kind: 'all-day' };

    const end = clockPartsFor(occurrence.endsAt);
    if (!end || isUnsetTime(occurrence.endsAt)) {
        return { kind: 'at', start };
    }

    return { kind: 'range', start, end };
};

/** A household member, as this module needs to read one. */
export interface MemberLike {
    /** The member's id. */
    readonly memberId: GuidLike;
    /** What they are shown as. */
    readonly name: string;
    /** Their avatar key, such as `'fox'`. */
    readonly avatar: string;
}

/** Whose an entry is. */
export type OccurrenceOwner =
    /** Nobody's in particular, which on a family calendar means everybody's. */
    | { readonly kind: 'household' }
    /** One member's, and the household knows who. */
    | {
          readonly kind: 'member';
          /** The member's id, as a comparable string. */
          readonly memberId: string;
          /** What to write. */
          readonly name: string;
          /** Their avatar key. */
          readonly avatar: string;
      }
    /** One member's, but this screen cannot say whose. */
    | { readonly kind: 'unknown' };

/**
 * Decides whose an entry is, and whether the screen can name them.
 *
 * Three outcomes rather than two, and the third is the point. An unset owner is **the household's**,
 * and `CALENDAR.md` is explicit that it must be drawn as the household's rather than as nobody's — a
 * shared dentist run belongs to the family, and rendering it ownerless quietly demotes it. But an
 * owner the member list has not caught up with is a different state again, and the honest answer
 * there is to draw no name at all: guessing produces a face beside somebody else's appointment,
 * which is the one error on this screen a household would act on.
 *
 * @param owner The entry's owner field.
 * @param members Everybody in the household, in any order.
 * @returns Whose it is.
 */
export const ownerFor = (owner: GuidLike, members: readonly MemberLike[]): OccurrenceOwner => {
    if (isUnsetGuid(owner)) return { kind: 'household' };

    const key = guidKey(owner);
    const match = members.find(member => guidKey(member.memberId) === key);
    if (!match) return { kind: 'unknown' };

    return { kind: 'member', memberId: key, name: match.name, avatar: match.avatar };
};

/**
 * The event kinds, in the order the enum numbers them, as keys into `strings.calendar.event.kind`.
 *
 * `none` sits at index zero and has no key: it is an unset enum rather than a kind of thing, and a
 * chip reading "None" beside an appointment says nothing anybody needs.
 */
const eventKindKeys = [
    undefined,
    'appointment',
    'school',
    'activity',
    'birthday',
    'holiday',
    'trip',
    'reminder',
] as const;

/** One event kind, as it is keyed in `strings.calendar.event.kind`. */
export type EventKindKey = Exclude<(typeof eventKindKeys)[number], undefined>;

/** Every event kind a person can choose, in the order the sheet offers them. */
export const choosableEventKinds: readonly EventKindKey[] = [
    'appointment',
    'activity',
    'school',
    'birthday',
    'trip',
    'holiday',
    'reminder',
];

/**
 * What sort of thing an entry is, as a locale key.
 * @param kind The `EventKind` value off the read model.
 * @returns The key, or `undefined` for the unset kind.
 */
export const eventKindKeyFor = (kind: number): EventKindKey | undefined =>
    eventKindKeys[kind] ?? undefined;

/** The `EventKind` enum value a key stands for, for posting back. */
export const eventKindValueFor = (key: EventKindKey): number => eventKindKeys.indexOf(key);

/**
 * The icon drawn beside an entry of a given kind.
 *
 * A lookup rather than an interpolated name, and every value is one of the 38 names `Icon` actually
 * declares. `UX.md` §5.4 requires a shape as well as a colour on every status, and an entry's kind
 * is the shape a reader picks it out by across a seven-column week.
 *
 * `calendar` is the fallback rather than a blank, because an entry with no kind set is still an
 * entry and the column has to keep its rhythm.
 */
const iconByEventKind: Record<EventKindKey, IconName> = {
    appointment: 'clock',
    school: 'list',
    activity: 'star',
    birthday: 'sparkle',
    holiday: 'sun',
    trip: 'map-pin',
    reminder: 'bell',
};

/**
 * Which icon an entry of this kind draws.
 * @param kind The `EventKind` value off the read model.
 * @returns The `Icon` name.
 */
export const eventKindIconFor = (kind: number): IconName => {
    const key = eventKindKeyFor(kind);
    return key ? iconByEventKind[key] : 'calendar';
};
