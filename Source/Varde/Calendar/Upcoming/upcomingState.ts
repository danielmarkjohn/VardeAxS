/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * "Next N days", flat.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `CALENDAR.md` §3 assigns this shape to a device outright: a flat next-N-days list *"is what a
 * phone home screen wants"*. Flat, not day-bucketed — bucketing by day is the agenda's job, and a
 * panel that did both would be the agenda with a worse heading.
 *
 * ⚠ `UpcomingEvent` carries `daysAway`, `isToday`, `isTomorrow`, `isAllDay` and `isRepeat`, and
 * **every one of them is computed server-side against `IHouseholdClock.Today()`**. Nothing here
 * recomputes any of them. That is the same rule the rest of the module holds, and it matters most
 * here: this is the surface whose entire content is a statement about how far away something is.
 */

import { guidKey, type GuidLike, type TimedLike } from '../calendarState';

/** One entry coming up, as this panel reads it. */
export interface UpcomingEventLike extends TimedLike {
    /** The entry this is a landing of. */
    readonly eventId: GuidLike;
    /** What it is called. */
    readonly title: string;
    /** What sort of thing it is. */
    readonly kind: number;
    /** Where it happens, or empty. */
    readonly location: string;
    /** Whose it is, or the unset sentinel. */
    readonly owner: GuidLike;
    /** How many days off it is. Computed server-side. */
    readonly daysAway: number;
    /** Whether it is today. Computed server-side. */
    readonly isToday: boolean;
    /** Whether it is tomorrow. Computed server-side. */
    readonly isTomorrow: boolean;
    /** Whether this landing came from the recurrence. */
    readonly isRepeat: boolean;
}

/** How far off an entry is, in the words a panel uses. */
export type Nearness =
    /** On today. */
    | { readonly kind: 'today' }
    /** On tomorrow. */
    | { readonly kind: 'tomorrow' }
    /** Further off, by a count of days. */
    | { readonly kind: 'days'; readonly days: number };

/** One row of the panel. */
export interface UpcomingRow {
    /** The React key. */
    readonly key: string;
    /** The entry. */
    readonly event: UpcomingEventLike;
    /** How far off it is. */
    readonly nearness: Nearness;
}

/**
 * How far off an entry is.
 *
 * The two flags win over the number, always. They are not a convenience: the household's clock has
 * already decided what "today" means in its own time zone, and `daysAway` is a count from that same
 * decision — so reading the count and re-deriving the words from it would introduce a second
 * opinion where the server has taken care to publish one.
 *
 * Anything under a day and not flagged falls through to the count rather than being rounded up into
 * "today". A screen that says "today" about something the server did not flag as today is wrong in
 * the one way a person notices.
 *
 * @param event The entry.
 * @returns Today, tomorrow, or a number of days.
 */
export const nearnessFor = (event: UpcomingEventLike): Nearness => {
    if (event.isToday) return { kind: 'today' };
    if (event.isTomorrow) return { kind: 'tomorrow' };
    return { kind: 'days', days: Math.max(0, Math.trunc(event.daysAway)) };
};

/**
 * The panel's rows, flat and in the server's order.
 *
 * No grouping, no re-sorting. The query already returns them soonest-first, and a flat list is the
 * shape this surface was assigned.
 *
 * @param events The entries, straight off `ForMember` or `ForHousehold`.
 * @returns One row per entry.
 */
export const buildUpcoming = (
    events: readonly UpcomingEventLike[] | undefined
): readonly UpcomingRow[] =>
    (events ?? []).map((event, index) => ({
        key: `${guidKey(event.eventId)}-${index}`,
        event,
        nearness: nearnessFor(event),
    }));
