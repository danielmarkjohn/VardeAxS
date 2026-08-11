/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning one tomorrow into what a person standing at the tablet at bedtime reads.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The server has already taken every decision that could go wrong quietly — which entries land on
 * the day, which meals are still planned, which period is in force, and above all what is NOT on
 * the record. `Tomorrow.cs` argues the three absences at length; nothing here may re-introduce one,
 * and there is nothing to re-introduce them from, because chores, routines and tasks never cross
 * the wire.
 *
 * ── The one rule this file owns ──────────────────────────────────────────────────────────────────
 *
 * **A day the household has announced something about is never a bare day.** «Vi er på hytta i
 * morgen» is the whole answer to *hva skjer i morgen*, and a screen that drew «Ingenting» over it
 * because no appointment happened to be typed would be discarding the most useful sentence it had.
 * `isBare` therefore counts three things, not two.
 */

import type { AgendaEventLike } from '../Agenda/agendaState';
import {
    dayHeadingFor,
    guidKey,
    toDateParts,
    type DateOnlyLike,
    type DateParts,
    type GuidLike,
} from '../calendarState';

/**
 * One calendar entry landing on tomorrow, as this screen reads it.
 *
 * ⚠ **`AgendaEventLike` plus the notes, and the notes are the reason this screen exists.**
 * `CalendarOccurrence` has carried `Notes` all along and `EventRow` draws the location and not the
 * note, which is right for the agenda, the week grid and the upcoming strip — a note is detail, and
 * those three are surfaces you scan.
 *
 * At bedtime it is not detail. «Ta med drikkeflaske og leggbeskyttere» under tomorrow's football
 * training is *the* answer to what has to be in the bag, which is the question the whole screen was
 * proposed to answer — and it was on the wire, unread, on the first run against real seed data. The
 * shared renderer is deliberately left alone: adding the note to `EventRow` would put it on three
 * screens that did not ask for it, so this slice draws its own line under the row.
 */
export interface TomorrowEventLike extends AgendaEventLike {
    /** Anything else worth knowing, or empty. What goes in the bag lives here. */
    readonly notes?: string;
}

/** One meal planned for tomorrow, as the screen reads it. */
export interface TomorrowMealLike {
    /** The dish, used only as a React key. */
    readonly dish?: GuidLike;
    /** What the household calls it. */
    readonly name?: string;
}

/**
 * Tomorrow, straight off the `ForHousehold` query.
 *
 * Every field is optional because the generated proxy's `defaultValue` for a `QueryFor<T>` is `{}`,
 * so an unanswered query hands the screen an object with nothing on it rather than `undefined`.
 * Typing them as present would be the type system asserting something the wire does not.
 */
export interface HouseholdTomorrowLike {
    /** The day itself, decided by the household's clock and never by the browser's. */
    readonly date?: DateOnlyLike;
    /** Whether the household has announced anything about the day. */
    readonly isPeriodInForce?: boolean;
    /** The household's own word for it, or empty on an ordinary day. */
    readonly periodName?: string;
    /** Everything landing on the day, in the server's reading order. */
    readonly events?: readonly TomorrowEventLike[];
    /** What is planned to be eaten, alphabetically. */
    readonly meals?: readonly TomorrowMealLike[];
}

/** Tomorrow, resolved into everything the view draws. */
export interface TomorrowView {
    /** The day, or `undefined` when the field held nothing readable. */
    readonly date: DateParts | undefined;
    /** The weekday, day number and month, as locale keys, for the sub-heading. */
    readonly heading: ReturnType<typeof dayHeadingFor>;
    /**
     * The household's own word for the day, or `undefined` on an ordinary one.
     *
     * A word rather than a kind or a flag, which is exactly what the wire carries: `Tomorrow.cs`
     * sends no `Kind` and no suppression boolean, so there is nothing here a screen could branch on
     * to start emptying a day.
     */
    readonly period: string | undefined;
    /** Where the household has to be. Never merged with the meals. */
    readonly events: readonly TomorrowEventLike[];
    /** What it is planning to eat. Never merged with the events. */
    readonly meals: readonly TomorrowMealLike[];
    /** Nothing is on, nothing is planned, and nothing was announced. */
    readonly isBare: boolean;
}

/**
 * Whether the query has actually answered.
 *
 * ⚠ **The test is that an array arrived, not that `data` is set.** The generated proxy's
 * `defaultValue` is `{}`, so `data` is truthy from the very first render and a plain null check
 * would wave the screen through every time — which on this surface means drawing «Ingenting skjer i
 * morgen» over a house that has not been asked yet. An empty tomorrow and an unreachable one look
 * identical to a reader, and of the two only one is true.
 *
 * `events` is the probe rather than `date` because it is a field the server always sets and the
 * default never can: an array is either there or it is not, where a missing string field and a
 * genuinely empty one are the same value in the wrong direction.
 *
 * @param tomorrow The query's data, whatever state it is in.
 * @returns True once the server has really answered.
 */
export const hasAnswered = (tomorrow: HouseholdTomorrowLike | undefined): boolean =>
    Array.isArray(tomorrow?.events);

/**
 * The household's own word for tomorrow, if it has one.
 *
 * Both halves are required. `isPeriodInForce` is the server's answer, and the name is what the
 * banner would say — an announced period whose word came through empty draws nothing rather than an
 * empty banner, because a heading with no text in it reads as a rendering fault.
 *
 * @param tomorrow The query's data.
 * @returns The word, or `undefined` on an ordinary day.
 */
const periodWordFor = (tomorrow: HouseholdTomorrowLike | undefined): string | undefined => {
    if (!tomorrow?.isPeriodInForce) return undefined;

    const word = tomorrow.periodName?.trim() ?? '';
    return word.length > 0 ? word : undefined;
};

/**
 * What tomorrow looks like, from what the server said about it.
 *
 * @param tomorrow The query's data, or `undefined` before it has answered.
 * @returns The day, ready to draw.
 */
export const buildTomorrow = (tomorrow: HouseholdTomorrowLike | undefined): TomorrowView => {
    const events = tomorrow?.events ?? [];
    const meals = tomorrow?.meals ?? [];
    const period = periodWordFor(tomorrow);

    return {
        date: toDateParts(tomorrow?.date),
        heading: dayHeadingFor(tomorrow?.date),
        period,
        events,
        meals,

        // Three things, not two — see the header. A declared period is an answer in its own right.
        isBare: events.length === 0 && meals.length === 0 && period === undefined,
    };
};

/** A stable React key for one calendar entry. */
export const eventKeyFor = (event: TomorrowEventLike, index: number): string =>
    `${guidKey(event.eventId)}-${index}`;

/** A stable React key for one meal. */
export const mealKeyFor = (meal: TomorrowMealLike, index: number): string =>
    `${guidKey(meal.dish)}-${index}`;
