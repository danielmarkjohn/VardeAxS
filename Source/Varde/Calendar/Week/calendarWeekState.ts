/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The family week, and how the arrows page it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The grid's contract is the exact opposite of the agenda's, and the contrast is worth stating
 * because the two modules sit one pill apart and look alike.
 *
 * **Every one of the seven days is drawn, empty ones included.** `CALENDAR.md` §3: *"a week that
 * omits the days nothing is on is a list, and a list cannot show a household the free Thursday —
 * which is the single most useful thing a family calendar renders."* So there is deliberately no
 * filter in this file. `CalendarWeek` is also shaped as a sibling of `KitchenWeek` so the two render
 * column for column on the tablet; dropping a column here would break that alignment as well.
 *
 * The agenda drops its later empty days, because it is a scroll of what is happening rather than a
 * grid. Both are right, for opposite reasons, and neither may be "made consistent" with the other.
 */

import { shiftDays, toDateParts, type DateOnlyLike, type DateParts } from '../calendarState';
import type { AgendaEventLike } from '../Agenda/agendaState';

/** One day of the week grid, as it arrives. */
export interface CalendarWeekDayLike {
    /** The day. */
    readonly date: DateOnlyLike;
    /** Whether the day is today, in the household's time zone. Computed server-side. */
    readonly isToday: boolean;
    /** Everything on the calendar that lands on it, in reading order. */
    readonly events?: readonly AgendaEventLike[];
}

/** A week of the calendar, as it arrives. */
export interface CalendarWeekLike {
    /** The Monday it starts on. */
    readonly from?: DateOnlyLike;
    /** The Sunday it ends on. */
    readonly to?: DateOnlyLike;
    /** All seven days, in order, empty ones included. */
    readonly days?: readonly CalendarWeekDayLike[];
}

/** One column of the week grid, resolved into what the view draws. */
export interface WeekDayView {
    /** The React key. */
    readonly key: string;
    /** The day, or `undefined` when the field held nothing readable. */
    readonly date: DateParts | undefined;
    /** Whether the household's clock says this is today. */
    readonly isToday: boolean;
    /** What lands on it, in the server's reading order. */
    readonly events: readonly AgendaEventLike[];
    /** Nothing is on. The column is still drawn — that is the point of the grid. */
    readonly isBare: boolean;
}

/**
 * The seven columns, in order.
 *
 * Every day the server sent, unfiltered and unsorted. The ordering is the backend's — Monday-first,
 * anchored by `Balance.StartOfWeek`, the *same function* Kitchen uses rather than a copy of it — and
 * re-deriving it here would be the fastest way to make the two weeks stop lining up.
 *
 * @param week The week, straight off `ThisWeek`, `ForWeekOf` or `ForMember`.
 * @returns One view per day, empty days included.
 */
export const buildWeek = (week: CalendarWeekLike | undefined): readonly WeekDayView[] =>
    (week?.days ?? []).map((day, index) => {
        const date = toDateParts(day.date);
        const events = day.events ?? [];
        return {
            key: date ? `${date.year}-${date.month}-${date.day}` : `day-${index}`,
            date,
            isToday: day.isToday,
            events,
            isBare: events.length === 0,
        };
    });

/**
 * Whether the week on screen is the one the household is living in.
 *
 * Read off the server's own `isToday` flags rather than compared against the browser's clock, for
 * the reason `CALENDAR.md` §1 gives: every date-relative question is answered at query time from
 * `IHouseholdClock.Today()`, because a client-side answer is right for at most one day and then goes
 * quietly wrong at local midnight — on a tablet that is never reloaded, which is the tablet this
 * runs on.
 *
 * @param days The columns from {@link buildWeek}.
 * @returns True when one of the seven days is today.
 */
export const isCurrentWeek = (days: readonly WeekDayView[]): boolean =>
    days.some(day => day.isToday);

/**
 * The day to ask `ForWeekOf` about to reach the next or previous week.
 *
 * Seven days off whichever day the current week starts on. `ForWeekOf` accepts **any** day and
 * re-anchors to Monday itself, which is exactly why this can be a naive addition: the browser never
 * has to work out where a week begins, and the one calculation that could disagree with the server
 * is not made here at all.
 *
 * Falls back to the first day the grid holds when the week's own `from` did not arrive, so the
 * arrows keep working against a partially-populated response instead of going dead.
 *
 * @param week The week currently on screen.
 * @param days The columns from {@link buildWeek}.
 * @param direction `1` for the week after, `-1` for the week before.
 * @returns The day to query, or `undefined` when there is nothing to page from.
 */
export const weekAnchorFor = (
    week: CalendarWeekLike | undefined,
    days: readonly WeekDayView[],
    direction: 1 | -1
): DateParts | undefined => {
    const from = toDateParts(week?.from) ?? days.find(day => day.date)?.date;
    return shiftDays(from, direction * 7);
};
