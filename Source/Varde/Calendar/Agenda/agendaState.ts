/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning one agenda query into the days, and the three groups inside each day.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * `HouseholdAgenda` is the module's payoff and the reason `/house/today` is the landing screen. The
 * server has already done the hard half — it folds calendar entries, planned meals and dated tasks
 * across three modules into one run of days — so what is left here is small, and every piece of it
 * is a decision somebody could plausibly get wrong in the other direction.
 *
 * ── The rule this file exists to hold ────────────────────────────────────────────────────────────
 *
 * **Three labelled groups per day, never one merged timeline with a kind flag.** `CALENDAR.md` §3:
 * they answer *"where do I have to be"*, *"what are we eating"* and *"what have I said I would
 * do"*, and merging them *"forces a lowest-common-denominator shape on three genuinely different
 * things, at which point the agenda carries less than the three surfaces it replaced."* There is
 * deliberately no function in this module that returns one flat list of everything on a day. If a
 * future screen wants one, it is a product decision, not a refactor.
 *
 * The other three, all from the same section and all the server's job rather than this one's:
 * overdue tasks are pulled forward onto today by the backend; undated tasks never appear at all;
 * and meals are never filtered by member, even on a personal agenda. Nothing here re-derives any of
 * them, and nothing here may start to.
 */

import {
    dayHeadingFor,
    guidKey,
    toDateParts,
    type DateOnlyLike,
    type DateParts,
    type GuidLike,
    type TimedLike,
} from '../calendarState';

/** One calendar entry landing on a day, as the agenda reads it. */
export interface AgendaEventLike extends TimedLike {
    /** The entry this is a landing of. */
    readonly eventId: GuidLike;
    /** What it is called. */
    readonly title: string;
    /** What sort of thing it is. */
    readonly kind: number;
    /** Where it happens, or empty. */
    readonly location: string;
    /** Whose it is, or the unset sentinel for the household's. */
    readonly owner: GuidLike;
    /** Whether this landing came from the recurrence rather than the entry's own day. */
    readonly isRepeat: boolean;
}

/** A meal the household has put on a day, as the agenda reads it. */
export interface AgendaMealLike {
    /** The dish. */
    readonly dish: GuidLike;
    /** What the household calls it. */
    readonly name: string;
    /** Whether it is a dinner, baking, a drink or a procedure. */
    readonly kind: number;
}

/** A household task wanted by a day, as the agenda reads it. */
export interface AgendaTaskLike {
    /** The task. */
    readonly taskId: GuidLike;
    /** What needs doing. */
    readonly title: string;
    /** Anything whoever does it needs to know, or empty. */
    readonly note: string;
    /** Whether its day has passed, as of today. Computed server-side. */
    readonly isOverdue: boolean;
}

/** One day of the agenda, as it arrives. */
export interface AgendaDayLike {
    /** The day. */
    readonly date: DateOnlyLike;
    /** Whether the day is today, in the household's time zone. Computed server-side. */
    readonly isToday: boolean;
    /** Everything on the calendar that lands on it, in reading order. */
    readonly events?: readonly AgendaEventLike[];
    /** What is planned to be eaten. */
    readonly meals?: readonly AgendaMealLike[];
    /** What wants doing by it, longest overdue first. */
    readonly tasks?: readonly AgendaTaskLike[];
}

/** The whole agenda, as it arrives. */
export interface HouseholdAgendaLike {
    /** Every day in the span, in order, empty ones included. */
    readonly days?: readonly AgendaDayLike[];
}

/**
 * How near a day is, said in words rather than in a date.
 *
 * ⚠ **Derived from the server's own `isToday` flag and the position of the day in the span — never
 * from the browser's clock.** `CALENDAR.md` §1 puts every date-relative question at query time
 * against `IHouseholdClock.Today()`, because a stored or client-computed answer is correct for at
 * most one day and then goes quietly wrong at local midnight. "Tomorrow" is legitimate here only
 * because it means *the day after the one the household's clock called today*, read off a list the
 * household's clock already annotated.
 */
export type DayRelation =
    /** The day the household's clock says it is. */
    | 'today'
    /** The day immediately after that one, in this same span. */
    | 'tomorrow'
    /** Any other day. */
    | 'later';

/** One day of the agenda, resolved into everything the view draws. */
export interface AgendaDayView {
    /** The React key, and a stable handle on the day. */
    readonly key: string;
    /** The day, or `undefined` when the field held nothing readable. */
    readonly date: DateParts | undefined;
    /** The weekday, day number and month, as locale keys, for the heading. */
    readonly heading: ReturnType<typeof dayHeadingFor>;
    /** How near it is. */
    readonly relation: DayRelation;
    /** Where we have to be. Never merged with the two below. */
    readonly events: readonly AgendaEventLike[];
    /** What we are eating. Never merged with the two above. */
    readonly meals: readonly AgendaMealLike[];
    /** What we said we would do. Never merged with the two above. */
    readonly tasks: readonly AgendaTaskLike[];
    /** Nothing at all is on this day. */
    readonly isBare: boolean;
}

/** Whether a day holds nothing in any of its three groups. */
const isBare = (day: AgendaDayLike): boolean =>
    (day.events?.length ?? 0) === 0 &&
    (day.meals?.length ?? 0) === 0 &&
    (day.tasks?.length ?? 0) === 0;

/**
 * How near one day is, given where today sits in the same span.
 *
 * `todayAt` of `-1` means the household's clock did not flag any day in this span, which is what an
 * agenda for a future week looks like. Nothing is "tomorrow" then — and calling the first day of
 * next month "tomorrow" because it happens to be first in the list is exactly the failure this
 * positional form is written to avoid.
 */
const relationFor = (index: number, todayAt: number): DayRelation => {
    if (todayAt < 0) return 'later';
    if (index === todayAt) return 'today';
    if (index === todayAt + 1) return 'tomorrow';
    return 'later';
};

/**
 * Which days the agenda draws, and what is on each of them.
 *
 * Two decisions, and they pull in opposite directions on purpose.
 *
 * **An empty today is always drawn.** A household standing at the tablet on a free Wednesday has
 * asked a question, and "nothing on" is the answer to it — dropping the day would leave the screen
 * looking as though it had failed to load. This is the same instinct behind the week grid keeping
 * its empty columns (`CALENDAR.md` §3: *"a week that omits the days nothing is on is a list, and a
 * list cannot show a household the free Thursday"*), and it is why the `isToday` clause below is
 * load-bearing rather than defensive.
 *
 * **A later empty day is not drawn.** The agenda is a scroll of what is happening, not a grid — the
 * week view is the grid, one pill away. Six headings each saying "nothing on" would bury the one
 * day that has something on it under five days that do not, which is precisely the load this screen
 * exists to lift.
 *
 * Inside each day the server's order is preserved exactly, in all three groups. It is not arbitrary:
 * events arrive in reading order, meals alphabetically, and tasks **longest overdue first**. Sorting
 * any of them here would discard an ordering the backend computed deliberately and replace it with
 * one that merely looks tidy.
 *
 * @param agenda The agenda, straight off `Today`, `ThisWeek`, `ForDays` or `ForMember`.
 * @returns The days to draw, in the server's order.
 */
export const buildAgenda = (agenda: HouseholdAgendaLike | undefined): readonly AgendaDayView[] => {
    const days = agenda?.days ?? [];
    const todayAt = days.findIndex(day => day.isToday);

    return days
        .map((day, index) => ({ day, index }))
        .filter(({ day }) => day.isToday || !isBare(day))
        .map(({ day, index }) => {
            const date = toDateParts(day.date);
            return {
                key: date ? `${date.year}-${date.month}-${date.day}` : `day-${index}`,
                date,
                heading: dayHeadingFor(day.date),
                relation: relationFor(index, todayAt),
                events: day.events ?? [],
                meals: day.meals ?? [],
                tasks: day.tasks ?? [],
                isBare: isBare(day),
            };
        });
};

/**
 * Whether the whole agenda has nothing on it anywhere.
 *
 * Distinct from a single bare day, and drawn differently: a bare day says "nothing on this day"
 * under its own heading, while a bare agenda replaces the list entirely. `EmptyState` earns its
 * `'celebrate'` tone on neither — an unbooked week is neither an achievement nor a failure, it is
 * just a week, and the calendar has no opinion about it.
 *
 * @param days The days from {@link buildAgenda}.
 * @returns True when no day holds anything.
 */
export const isAgendaBare = (days: readonly AgendaDayView[]): boolean =>
    days.every(day => day.isBare);

/** A stable React key for one calendar entry on one day. */
export const eventKeyFor = (event: AgendaEventLike, index: number): string =>
    `${guidKey(event.eventId)}-${index}`;

/** A stable React key for one meal on one day. */
export const mealKeyFor = (meal: AgendaMealLike, index: number): string =>
    `${guidKey(meal.dish)}-${index}`;

/** A stable React key for one task on one day. */
export const taskKeyFor = (task: AgendaTaskLike, index: number): string =>
    `${guidKey(task.taskId)}-${index}`;
