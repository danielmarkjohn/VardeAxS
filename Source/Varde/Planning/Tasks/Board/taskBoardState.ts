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

import { toDateParts, type DateOnlyLike } from 'Locales/dates';

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { formatDay, intlLocale, toDateParts } from 'Locales/dates';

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

/** The reversible ownership action one member may take from a task card. */
export type OwnershipAction = 'take' | 'release';

/** The direct card commands whose progress is shown on the board itself. */
export type TaskCommandAction = 'complete' | 'drop' | 'take';

/** One direct card command currently in flight. */
export interface TaskBoardBusy {
    /** The task being changed. */
    readonly taskId: string;
    /** Which command is changing it. */
    readonly action: TaskCommandAction;
}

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
    /** The direct card command in flight, when this is the busy task. */
    readonly busyAction?: TaskCommandAction;
}

/** The board, in the bands it is drawn in. */
export type TaskBoardGroups = Readonly<Record<TaskBand, readonly TaskCard[]>>;

/** What the board knows that the server does not yet. */
export interface TaskBoardSignals {
    /** The task and direct card command in flight. */
    readonly busy?: TaskBoardBusy;
}

/** The task id as the string every local signal is keyed on. */
export const taskIdOf = (entry: TaskEntryLike): string => entry.taskId.toString();

/**
 * The ownership move the signed-in member may make directly from this card.
 *
 * Read from ownership alone, never from {@link TaskBand}. An overdue task can still be unassigned,
 * and a task due today can still be mine; the date band changes where the card is drawn, not whether
 * taking it or handing it back is allowed. Somebody else's task offers nothing here because moving
 * that work remains the Parent-only `Reassign` command.
 *
 * @param entry The task as the looking member sees it.
 * @returns Whether to take or release it, or nothing when somebody else owns it.
 */
export const ownershipActionFor = (entry: TaskEntryLike): OwnershipAction | undefined => {
    if (entry.isMine) return 'release';
    if (entry.isUnassigned) return 'take';
    return undefined;
};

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
        const busyAction = signals.busy?.taskId === id ? signals.busy.action : undefined;
        groups[band].push({
            id,
            entry,
            band,
            busy: busyAction !== undefined,
            busyAction,
        });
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
 * `toDateParts`, `intlLocale` and `formatDay` are `Locales/dates.ts` and are re-exported at the top
 * of this file, so `TaskBoardView` and this slice's specs still read them here. What stays is the
 * one date question that is Planning's own.
 */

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
