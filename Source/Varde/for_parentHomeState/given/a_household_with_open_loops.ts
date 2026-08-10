import type { DueTaskEntryLike, OwedEntryLike } from '../../parentHomeState';

/*
 * Builders for the parent home's two list inputs.
 *
 * Both take a `Partial<T>` of overrides so a spec states only the field it is about, and both are
 * plain object literals rather than instances of the generated read models: the queries hand back
 * data, so a structural shape satisfies them, and constructing a `PayoutQueueEntry` would drag the
 * Arc runtime into a process that needs none of it.
 *
 * The household is the one the rest of the corpus uses — Emily, Oskar, Mamma — and the chores and
 * tasks are the Norwegian nouns that are actually written on the board.
 */

/** A member the household owes money to. */
export const owedEntry = (overrides: Partial<OwedEntryLike> = {}): OwedEntryLike => ({
    memberId: 'emily',
    name: 'Emily',
    avatar: 'fox',
    owed: 18,
    oldestUnsettledOn: { year: 2026, month: 7, day: 12 },
    unsettled: [],
    ...overrides,
});

/** An open household task. */
export const dueTask = (overrides: Partial<DueTaskEntryLike> = {}): DueTaskEntryLike => ({
    taskId: 'ring-rorleggeren',
    title: 'Ring rørleggeren',
    due: { year: 2026, month: 8, day: 10 },
    isOverdue: false,
    isDueToday: true,
    isUnassigned: false,
    ...overrides,
});
