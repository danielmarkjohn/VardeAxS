/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning a task board query result into the bands the board reads in.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no Arc, no DOM, no clock. `TaskBoardPage` owns the queries and the commands,
 * `TaskBoardView` owns the markup, and every decision about which band a task belongs in lives here,
 * where it is specified under `for_taskBoardState/` without a server.
 *
 * ⚠ `TaskBoardEntry` carries four booleans and three of them can be true of the same task at once —
 * a job of mine, dated yesterday, is overdue AND mine. {@link bandFor} is therefore a PRECEDENCE and
 * not a filter, and the precedence is the whole design of this screen:
 *
 *   overdue → due today → mine → unassigned → somebody else's
 *
 * Overdue first because the thing that has been late longest is the thing the household has most
 * likely stopped seeing. Unassigned *below* mine but *above* everybody else's, because a job nobody
 * owns is the exact failure this module exists to stop — the mental-load failure is never the task
 * somebody has, it is the one everybody assumed somebody else had.
 *
 * ⚠ Nothing here counts. There is no "3 overdue" figure, no badge and no per-member total, and the
 * band headings deliberately have nowhere to put one. A board that says a number in red at somebody
 * who is already aware of the number has stopped being a board and started being a report card.
 */

import type { Locale } from 'Strings';

/** A calendar day, as `DateOnly` from `@cratis/fundamentals` exposes one. */
export interface DateParts {
    readonly year: number;
    readonly month: number;
    readonly day: number;
}

/** Anything that might arrive in a `DateOnly`-typed field. */
export type DateOnlyLike = DateParts | string | undefined;

/** One task on the board, as this screen reads it. */
export interface TaskEntryLike {
    /** The task. */
    readonly taskId: { toString(): string };
    /** What needs doing. */
    readonly title: string;
    /** Anything whoever does it needs to know, or empty. */
    readonly note: string;
    /** The day it is wanted by, or the unset sentinel. */
    readonly due?: DateOnlyLike;
    /**
     * The member who has taken it on, or the unset sentinel.
     *
     * Only ever resolved to a name. Nothing on this board counts what anybody has done — a
     * measurement of housework between two adults who live together gets used in an argument.
     */
    readonly owner?: { toString(): string };
    /** Whether its day has passed, as of today. Computed by the server, never here. */
    readonly isOverdue: boolean;
    /** Whether today is its day. */
    readonly isDueToday: boolean;
    /** Whether the person looking is the one who took it on. */
    readonly isMine: boolean;
    /** Whether it is waiting for whoever gets to it. */
    readonly isUnassigned: boolean;
}

/**
 * One of the bands the board is drawn in.
 *
 * `elsewhere` is only ever reachable from `ForHousehold` — `ForMember` returns this member's tasks
 * and the unowned ones, so nothing falls that far through. It exists anyway rather than being
 * folded into `unassigned`, because a task somebody else has taken on and a task nobody has are
 * opposite states, and merging them would tell the household that a job with an owner is going
 * spare.
 */
export type TaskBand = 'overdue' | 'dueToday' | 'mine' | 'unassigned' | 'elsewhere';

/** The bands, in the order they are drawn, top to bottom. */
export const taskBands: readonly TaskBand[] = [
    'overdue',
    'dueToday',
    'mine',
    'unassigned',
    'elsewhere',
];

/** One task, resolved into everything a card needs to draw itself. */
export interface TaskCard {
    /** The task id as a string — the React key, and the handle every signal is keyed on. */
    readonly id: string;
    /** The entry exactly as the server sent it. */
    readonly entry: TaskEntryLike;
    /** Which band it sits in. */
    readonly band: TaskBand;
    /** A command against this task is in flight. */
    readonly busy: boolean;
}

/** The board, in the bands it is drawn in. */
export type TaskBoardGroups = Readonly<Record<TaskBand, readonly TaskCard[]>>;

/** What the board knows that the server does not yet. */
export interface TaskBoardSignals {
    /** The task whose command is in flight. */
    readonly busy?: string;
}

/** The task id as the string every local signal is keyed on. */
export const taskIdOf = (entry: TaskEntryLike): string => entry.taskId.toString();

/**
 * Which band a task belongs in.
 *
 * A precedence, first match wins — see the note at the top of this file. Read `isOverdue` and
 * `isDueToday` off the entry rather than comparing the date to today: the server computed both
 * against the household's clock at the moment it answered, and a second comparison in the browser
 * is a second answer that goes wrong at local midnight and stays wrong.
 *
 * @param entry The task.
 * @returns The band it is drawn in.
 */
export const bandFor = (entry: TaskEntryLike): TaskBand => {
    if (entry.isOverdue) return 'overdue';
    if (entry.isDueToday) return 'dueToday';
    if (entry.isMine) return 'mine';
    if (entry.isUnassigned) return 'unassigned';
    return 'elsewhere';
};

/**
 * Sorts a board query result into its bands, applying whatever the screen knows locally.
 *
 * Within a band the server's order is kept exactly: overdue oldest first, then dated tasks by how
 * soon, then the undated ones alphabetically. Re-sorting here would shuffle lines about between page
 * loads, and a list that reorders itself between two glances is a list nobody trusts.
 *
 * @param entries The board, straight off `ForMember` or `ForHousehold`.
 * @param signals What has happened on this screen since the query last ran.
 * @returns The bands, each in the server's order.
 */
export const buildTaskBoard = (
    entries: readonly TaskEntryLike[] = [],
    signals: TaskBoardSignals = {}
): TaskBoardGroups => {
    const groups: Record<TaskBand, TaskCard[]> = {
        overdue: [],
        dueToday: [],
        mine: [],
        unassigned: [],
        elsewhere: [],
    };

    for (const entry of entries) {
        const id = taskIdOf(entry);
        const band = bandFor(entry);
        groups[band].push({ id, entry, band, busy: signals.busy === id });
    }

    return groups;
};

/**
 * How many tasks are on the board altogether.
 *
 * Used to decide between the board and the empty state, and for nothing a person reads — see the
 * note at the top about counts.
 *
 * @param groups The bands.
 * @returns The number of cards across every band.
 */
export const taskCount = (groups: TaskBoardGroups): number =>
    taskBands.reduce((total, band) => total + groups[band].length, 0);

/**
 * Whether the board has nothing on it.
 *
 * The state that earns the celebrate-tone empty state. A household with nothing outstanding is the
 * best thing this module ever gets to report, and drawing it as a grey "no items" would throw that
 * away — the same reasoning as the chore board's finished day.
 *
 * @param groups The bands.
 * @returns True when every band is empty.
 */
export const isBoardClear = (groups: TaskBoardGroups): boolean => taskCount(groups) === 0;

/** The bands that have something in them, in drawing order. */
export const bandsWithTasks = (groups: TaskBoardGroups): readonly TaskBand[] =>
    taskBands.filter(band => groups[band].length > 0);

/*
 * ── Dates ────────────────────────────────────────────────────────────────────────────────────────
 *
 * The same tolerant shape as `Rewards/Queue/payoutQueueState.ts`, and copied rather than imported:
 * a Planning screen reaching into a Rewards slice for a date helper is a dependency neither module
 * wants. The three of them want lifting into a shared module, which is a change to a file this
 * slice does not own.
 */

/** The date the backend uses for "nothing here", which must never be printed as a real day. */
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
 * Tolerant of a raw `'YYYY-MM-DD'` string as well as a deserialized `DateOnly`. `DateOnly.MinValue`
 * — what the server sends for a task nobody put a date on — resolves to `undefined` rather than to
 * the year 1, so an undated task prints as "no date" instead of as wanted two thousand years ago.
 *
 * @param value The field value.
 * @returns The day, or `undefined` when there is no real day in there.
 */
export const toDateParts = (value: DateOnlyLike): DateParts | undefined => {
    if (isDateParts(value)) {
        return value.year < minimumYear ? undefined : value;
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
 * Whether a task has a day on it at all.
 *
 * A task with no date is never overdue, which is a product rule and not an accident of formatting:
 * most of what a household writes down has no deadline, and inventing one turns a note into a
 * failure waiting to happen.
 *
 * @param entry The task.
 * @returns True when somebody put a date on it.
 */
export const hasDueDate = (entry: TaskEntryLike): boolean => toDateParts(entry.due) !== undefined;

/** The BCP-47 tag `Intl` should format dates under, for one of the app's two languages. */
export const intlLocale = (locale: Locale): string => (locale === 'no' ? 'nb-NO' : 'en-GB');

/**
 * A day, written the way somebody scanning a board reads one: weekday and date, no year.
 *
 * The weekday is what a person actually recognises, and the year is dropped because everything on
 * an open board is near by construction.
 *
 * @param value The day to write.
 * @param locale The language being rendered.
 * @returns The formatted day, or an empty string when there is no day.
 */
export const formatDay = (value: DateOnlyLike, locale: Locale): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const date = new Date(parts.year, parts.month - 1, parts.day);
    return new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(date);
};
