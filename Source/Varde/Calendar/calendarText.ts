/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The words for what `calendarState` decided.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A thin layer between the pure state modules and the views, and the split is deliberate.
 * `calendarState` hands back locale KEYS — `'tuesday'`, `'august'`, `'appointment'`, a padded hour
 * and a padded minute — so it can be specified without a language loaded. Every function here turns
 * one of those into the sentence a person reads, and it does that by touching `strings`, which is a
 * Proxy resolving against whichever language is active **at the moment it is read**.
 *
 * ⚠ That last clause is why all of these are functions and none is a constant. A module-level
 * `const allDayText = strings.calendar.event.allDay` would freeze the word in whatever language the
 * bundle happened to boot in, and the language toggle would stop working for this module only —
 * which is exactly the failure `HouseShell.labelFor` carries the same warning about.
 *
 * These are not specified, on purpose: every one of them is a `format()` call over a key, so a spec
 * would assert that the locale file says what the locale file says. The decisions worth pinning are
 * next door in `calendarState.ts` and `agendaState.ts`.
 */

import strings, { format } from 'Strings';

import { describeSchedule } from 'Components';

import {
    isForever,
    type ClockParts,
    type DateOnlyLike,
    type EventKindKey,
    type MonthKey,
    type OccurrenceOwner,
    type OccurrenceTime,
    type WeekdayKey,
    dayHeadingFor,
} from './calendarState';

/** A clock time, with the separator the language uses. */
export const clockText = (parts: ClockParts): string =>
    format(strings.common.timeLabel, { hour: parts.hour, minute: parts.minute });

/**
 * When an entry is on, in one phrase.
 * @param time The shape {@link OccurrenceTime} resolved it to.
 * @returns "All day", "From 14:30" or "14:30–15:00".
 */
export const occurrenceTimeText = (time: OccurrenceTime): string => {
    switch (time.kind) {
        case 'all-day':
            return strings.common.allDay;
        case 'at':
            return format(strings.calendar.event.from, { time: clockText(time.start) });
        case 'range':
            return format(strings.calendar.event.timeRange, {
                start: clockText(time.start),
                end: clockText(time.end),
            });
    }
};

/** One weekday, abbreviated the way a heading writes it. */
export const weekdayText = (key: WeekdayKey): string => strings.common.weekdays[key].abbreviation;

/** One weekday, written out. */
export const weekdayFullText = (key: WeekdayKey): string => strings.common.weekdays[key].full;

/** One month, as a heading writes it. */
export const monthText = (key: MonthKey): string => strings.common.months[key];

/**
 * A day as a heading.
 *
 * @param value The day.
 * @returns The heading, or an empty string when the field held no readable day.
 */
export const dayHeadingText = (value: DateOnlyLike): string => {
    const heading = dayHeadingFor(value);
    if (!heading) return '';
    return format(strings.calendar.day.heading, {
        weekday: weekdayText(heading.weekday),
        day: heading.day,
        month: monthText(heading.month),
    });
};

/** What sort of thing an entry is. Empty for the unset kind, which is not a kind of thing. */
export const eventKindText = (key: EventKindKey | undefined): string =>
    key ? strings.calendar.event.kind[key] : '';

/**
 * Whose an entry is.
 *
 * The unknown case answers "somebody in the house" rather than falling silent: the entry plainly
 * belongs to a person, and saying so without naming them is honest, where drawing nothing would
 * read as the household's.
 *
 * @param owner Whose it is.
 * @returns What to write beside it.
 */
export const ownerText = (owner: OccurrenceOwner): string => {
    switch (owner.kind) {
        case 'household':
            return strings.calendar.event.household;
        case 'member':
            return owner.name;
        case 'unknown':
            return strings.calendar.event.someone;
    }
};

/**
 * A recurrence, said the way a household says it.
 *
 * `repeatsOn` of nothing with an interval of one is what turns a repeat off — that is the wire
 * convention `Recur` uses, so it is the convention this has to read. An interval alone with no day
 * mask still repeats, on the entry's own weekday, which is why the day list is appended rather than
 * required.
 *
 * @param repeatsOn The `Weekdays` bit mask.
 * @param repeatsEvery The week interval.
 * @param repeatsUntil The end date, or the max-value sentinel for no end.
 * @returns The whole phrase, or an empty string when it does not repeat.
 */
export const recurrenceText = (
    repeatsOn: number,
    repeatsEvery: number,
    repeatsUntil: DateOnlyLike
): string => {
    const repeats = strings.calendar.repeat;
    const everyWeeks = Math.max(1, Math.trunc(repeatsEvery || 1));
    const hasDays = repeatsOn > 0;

    if (!hasDays && everyWeeks <= 1) return '';

    const interval =
        everyWeeks === 1
            ? repeats.everyWeek
            : everyWeeks === 2
              ? repeats.everyOtherWeek
              : format(repeats.everyNWeeks, { weeks: everyWeeks });

    const phrase = hasDays
        ? format(repeats.onDays, { interval, days: describeSchedule(repeatsOn) })
        : interval;

    if (isForever(repeatsUntil)) return phrase;

    // The separator is the language's too, so it lives in the tree rather than being concatenated
    // here — the same reason `common.timeLabel` owns the colon between an hour and a minute.
    return format(repeats.andUntil, {
        repeat: phrase,
        until: format(repeats.until, { day: dayHeadingText(repeatsUntil) }),
    });
};
