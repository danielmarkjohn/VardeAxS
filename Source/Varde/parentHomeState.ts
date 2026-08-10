/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The parent home — what needs me.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ NOTHING ON THIS SCREEN IS ABOUT A CHILD. EVERYTHING ON IT IS A THING *I* HAVE NOT DONE YET.
 *
 * That sentence is the guard rail, and it is the whole design. Money owed is a debt I have not
 * settled; an unread notice is a fact I have not read; a task whose day has come is work nobody has
 * done. Three open loops of mine, and no fourth.
 *
 * The moment a row becomes an observation *about a person* — "Emily has done 2 of 5 chores", "the
 * board has been ignored for a week", a bar, a rate, a trend — this screen stops being a worklist and
 * becomes the private performance record `NEURODIVERGENCE.md` §6.13 refuses by name, and the
 * comparison `domain.md` forbids under "the deliberate absences". A trend creates a baseline, a
 * baseline creates a deviation, and a deviation gets used in an argument. The child never gets to
 * argue back, and a cohabiting adult argues back with the numbers.
 *
 * Two consequences that look like omissions and are not:
 *
 * - **The tasks row is built from `ForMember`, never `ForHousehold`.** `ForMember` is *mine plus the
 *   ones nobody has taken*, which is exactly the set of things I have not done. `ForHousehold` would
 *   put another adult's undone job on my home under a heading that reads as a worklist, which is a
 *   measurement of housework between two people who live together — `HOUSEHOLD.md` §4 is explicit
 *   that such a number is *for* being used in an argument.
 * - **No row carries an age, and none escalates.** The oldest unsettled *date* is carried, because
 *   `NEURODIVERGENCE.md` §4.7 asks for exactly that and in exactly that form — "«Emily · 18 kr ·
 *   eldste fra 12. juli». Never a badge that escalates, never red, never a count of days." A date is
 *   a fact about a chore that was done; "waiting 23 days" is a score against the person reading it.
 *
 * Pure: no React, no Arc, no DOM and no clock. `ParentHomePage` owns the three queries,
 * `ParentHomeView` owns the markup, and every decision about what a row means lives here, where it is
 * specified under `for_parentHomeState/` without a server.
 *
 * ⚠ Whether a task's day has come is read off the flags the server computed — never by comparing a
 * date to the browser's idea of today. `TaskBoardEntry.IsOverdue` and `IsDueToday` are derived from
 * `IHouseholdClock.Today()` on every read for the reason `Board.cs` states at length: a second answer
 * in the browser goes wrong at local midnight and stays wrong.
 */

import type { DateOnlyLike } from 'Locales/dates';

import {
    outstandingFor,
    paydayOrder,
    type PaydayEntryLike,
} from './Rewards/Queue/payoutQueueState';

export type { DateOnlyLike, DateParts } from 'Locales/dates';
export { formatDay, intlLocale, toDateParts } from 'Locales/dates';

/**
 * A member this household owes money to, as the home reads one.
 *
 * Extends the payday shape rather than restating it, so the NaN and negative guards in
 * {@link outstandingFor} are the same code on both screens. Two implementations of "what is a member
 * owed" is two answers to a question about somebody's pocket money.
 */
export interface OwedEntryLike extends PaydayEntryLike {
    /** The member's picture. */
    readonly avatar?: string;
}

/**
 * One open household task, as the home reads one.
 *
 * Narrower than `taskBoardState.TaskEntryLike` on purpose: the home draws a title and a day, and
 * declaring a field this module does not use would invite a later row to start using it. The owner in
 * particular is deliberately absent — see the note at the top of the file.
 */
export interface DueTaskEntryLike {
    /** The task. */
    readonly taskId: { toString(): string };
    /** What needs doing. */
    readonly title: string;
    /** The day it is wanted by, or the unset sentinel. */
    readonly due?: DateOnlyLike;
    /** Whether its day has passed, as of today. Computed by the server, never here. */
    readonly isOverdue: boolean;
    /** Whether today is its day. Computed by the server, never here. */
    readonly isDueToday: boolean;
    /** Whether it is waiting for whoever gets to it. */
    readonly isUnassigned: boolean;
}

/** Everything the three queries answered, before the home has decided anything about it. */
export interface ParentHomeSnapshot {
    /** Everyone the household owes, in the order `Outstanding` returned them. */
    readonly owed?: readonly OwedEntryLike[];
    /** How many notices are waiting for the signed-in member. */
    readonly unread?: number;
    /** The signed-in member's open tasks plus the unowned ones, as `ForMember` returned them. */
    readonly tasks?: readonly DueTaskEntryLike[];
}

/** One member's line in the money row. */
export interface OwedLine {
    /** The member id as a string — the React key. */
    readonly id: string;
    /** What the member is shown as. */
    readonly name: string;
    /** The member's picture. */
    readonly avatar?: string;
    /** What is not yet handed over, in whole kroner. */
    readonly amount: number;
    /** The day of the oldest chore still unpaid, or nothing when there is no usable day. */
    readonly oldest?: DateOnlyLike;
}

/** One task's line in the tasks row. */
export interface DueTaskLine {
    /** The task id as a string — the React key. */
    readonly id: string;
    /** What needs doing. */
    readonly title: string;
    /** The day it is wanted by. */
    readonly due?: DateOnlyLike;
    /** Whether its day has already passed. */
    readonly isOverdue: boolean;
    /** Whether nobody has taken it on. */
    readonly isUnassigned: boolean;
}

/** Money a parent has not handed over. */
export interface MoneyRow {
    readonly kind: 'money';
    /** Everything outstanding across the household, in whole kroner. */
    readonly total: number;
    /** Who it is owed to, in the server's role-then-name order. */
    readonly lines: readonly OwedLine[];
}

/** Notices waiting in the inbox. */
export interface UnreadRow {
    readonly kind: 'unread';
    /** How many are waiting. Always at least one — the row is dropped otherwise. */
    readonly count: number;
}

/** Household tasks whose day has come. */
export interface TasksRow {
    readonly kind: 'tasks';
    /** The ones drawn, in the server's order. */
    readonly lines: readonly DueTaskLine[];
    /** How many more there are than fit, or zero. */
    readonly more: number;
}

/** One row of the home. */
export type HomeRow = MoneyRow | UnreadRow | TasksRow;

/** Which row is which, for a caller that needs to name one. */
export type HomeRowKind = HomeRow['kind'];

/** The home, decided. */
export interface ParentHome {
    /** The rows with something in them, in drawing order. */
    readonly rows: readonly HomeRow[];
    /** Nothing is owed, nothing is unread and nothing has come due. */
    readonly isClear: boolean;
}

/**
 * The rows, in the order they are drawn, top to bottom.
 *
 * Fixed, and never re-ordered by size, age or urgency. A screen that rearranges itself between two
 * glances is a screen nobody trusts, and sorting rows by "how bad it is" is the first step towards a
 * severity, which is a score.
 *
 * Money first: it is the highest-executive-function surface in the app and the only one on the
 * critical path of a child's trust — a debt that accrues silently and has to be discharged with coins,
 * in person, with no deadline (`NEURODIVERGENCE.md` §3.11.7). Unread second, because decision D15
 * traded push away on the promise that the count would appear where a parent already looks, and a
 * promise met at the bottom of a page is not met. Tasks last: the board is one pill away and nothing
 * on it was promised to another person.
 */
export const homeRowOrder: readonly HomeRowKind[] = ['money', 'unread', 'tasks'];

/**
 * How many due tasks the home draws before it stops and points at the board.
 *
 * The home is a way in, not a second board. Past a handful the list stops being glanceable and starts
 * being the thing it links to, and the screen's whole value is that it can be read standing up.
 */
export const tasksShownOnHome = 5;

/**
 * Whether a task's day has come.
 *
 * Overdue *or* due today — the two are one situation from the home's chair, because both mean the
 * date somebody wrote down is no longer in the future. A task with no date is never either, which is
 * a product rule: nothing was promised, so nothing was missed.
 *
 * @param task The task.
 * @returns True when the day written on it has arrived or passed.
 */
export const hasComeDue = (task: DueTaskEntryLike): boolean => task.isOverdue || task.isDueToday;

/**
 * The money row's lines, in the order the server gave them.
 *
 * ⚠ **Never sorted, and never by amount.** `Outstanding` answers in role-then-name order for the
 * reason `paydayOrder` states: with several children on one screen, the vertical order stops being a
 * worklist and becomes a statement about the people in it, and by-amount is a ranking of children by
 * money. `paydayOrder` is called rather than reimplemented so that the guarantee has one spec and one
 * place to delete a test from.
 *
 * A member whose balance rounds to nothing is dropped rather than drawn as a zero. A zero is not a
 * thing I have not done.
 *
 * @param entries The queue, as `Outstanding` returned it.
 * @returns One line per member with something outstanding, in the server's order.
 */
export const owedLines = (entries: readonly OwedEntryLike[] = []): OwedLine[] =>
    paydayOrder(entries)
        .map(entry => ({
            id: String(entry.memberId),
            name: entry.name,
            avatar: entry.avatar,
            amount: outstandingFor(entry),
            oldest: entry.oldestUnsettledOn,
        }))
        .filter(line => line.amount > 0);

/**
 * Everything the household has not handed over.
 * @param lines The money row's lines.
 * @returns The total in whole kroner.
 */
export const owedTotal = (lines: readonly OwedLine[]): number =>
    lines.reduce((total, line) => total + line.amount, 0);

/**
 * The tasks whose day has come, in the order the server gave them.
 *
 * The board's own order is kept exactly — overdue oldest first, then by how soon — because it is
 * already the order a person reads them in, and re-sorting here would make the same two tasks swap
 * places between the home and the board.
 *
 * @param entries The board, as `ForMember` returned it.
 * @returns One line per task that has come due, in the server's order.
 */
export const dueTaskLines = (entries: readonly DueTaskEntryLike[] = []): DueTaskLine[] =>
    entries.filter(hasComeDue).map(task => ({
        id: task.taskId.toString(),
        title: task.title,
        due: task.due,
        isOverdue: task.isOverdue,
        isUnassigned: task.isUnassigned,
    }));

/**
 * How many notices are waiting, as a number that is safe to draw.
 *
 * A query that has not answered yet, or a count that arrived as nothing, is not "zero notices" — but
 * it renders identically, and rendering it as a row saying "0 waiting" would put a thing on the home
 * that is not a thing I have to do.
 *
 * @param count Whatever `UnreadNotifications.count` held.
 * @returns The count, never negative and never `NaN`.
 */
export const unreadCount = (count: number | undefined): number =>
    Number.isFinite(count) ? Math.max(0, Math.trunc(count as number)) : 0;

/**
 * Turns what the three queries answered into the rows the home draws.
 *
 * **A row with nothing in it is not drawn.** Not greyed out, not shown as a zero, not left as an
 * outline waiting to be filled — omitted. "Nothing is owed" is not a thing I have not done, and a
 * screen whose job is to list my open loops must not list closed ones; a permanent row that is
 * usually empty is a demand with no off switch, which is the shape `NEURODIVERGENCE.md` §4.5 objects
 * to. The consequence is the good one: when every row is gone, the home is *empty*, and an empty home
 * is the best outcome this screen has.
 *
 * @param snapshot What the three queries answered.
 * @returns The rows with something in them, in drawing order, and whether there are none.
 */
export const buildParentHome = (snapshot: ParentHomeSnapshot = {}): ParentHome => {
    const lines = owedLines(snapshot.owed);
    const unread = unreadCount(snapshot.unread);
    const due = dueTaskLines(snapshot.tasks);

    const byKind: Readonly<Record<HomeRowKind, HomeRow | undefined>> = {
        money:
            lines.length > 0
                ? { kind: 'money', total: owedTotal(lines), lines }
                : undefined,
        unread: unread > 0 ? { kind: 'unread', count: unread } : undefined,
        tasks:
            due.length > 0
                ? {
                      kind: 'tasks',
                      lines: due.slice(0, tasksShownOnHome),
                      more: Math.max(0, due.length - tasksShownOnHome),
                  }
                : undefined,
    };

    const rows = homeRowOrder
        .map(kind => byKind[kind])
        .filter((row): row is HomeRow => row !== undefined);

    return { rows, isClear: rows.length === 0 };
};
