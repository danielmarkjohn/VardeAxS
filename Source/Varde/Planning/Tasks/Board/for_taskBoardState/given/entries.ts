import type { TaskEntryLike } from '../../taskBoardState';

/**
 * A task with everything filled in, so a spec states only the field it is about.
 *
 * A plain object rather than a constructed `TaskBoardEntry`: `taskBoardState` declares its inputs
 * structurally, so an object literal satisfies them — and a plain `string` id satisfies
 * `{ toString(): string }`, which keeps every spec free of `Guid` and of the Arc runtime.
 */
export const aTask = (overrides: Partial<TaskEntryLike> = {}): TaskEntryLike => ({
    taskId: 'task-1',
    title: 'Ring rørleggeren',
    note: '',
    due: undefined,
    owner: undefined,
    isOverdue: false,
    isDueToday: false,
    isMine: false,
    isUnassigned: true,
    ...overrides,
});

/** A task somebody was supposed to have done by a day that has passed. */
export const overdue = (taskId: string, overrides: Partial<TaskEntryLike> = {}): TaskEntryLike =>
    aTask({ taskId, due: { year: 2026, month: 8, day: 3 }, isOverdue: true, ...overrides });

/** A task whose day is today. */
export const dueToday = (taskId: string, overrides: Partial<TaskEntryLike> = {}): TaskEntryLike =>
    aTask({ taskId, due: { year: 2026, month: 8, day: 10 }, isDueToday: true, ...overrides });

/** A task the person looking has taken on, with no day on it. */
export const mine = (taskId: string, overrides: Partial<TaskEntryLike> = {}): TaskEntryLike =>
    aTask({ taskId, owner: 'member-1', isMine: true, isUnassigned: false, ...overrides });

/** A task waiting for whoever gets to it. */
export const unassigned = (
    taskId: string,
    overrides: Partial<TaskEntryLike> = {}
): TaskEntryLike => aTask({ taskId, isUnassigned: true, ...overrides });

/** A task somebody else has taken on, with no day on it. */
export const somebodyElses = (
    taskId: string,
    overrides: Partial<TaskEntryLike> = {}
): TaskEntryLike => aTask({ taskId, owner: 'member-2', isMine: false, isUnassigned: false, ...overrides });

/** The unset `DateOnly` the backend sends for a task nobody put a day on. */
export const noDay = { year: 1, month: 1, day: 1 };
