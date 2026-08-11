/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Deciding what "move this to another day" means, before anything is sent.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure: no React, no Arc, no DOM and no clock. `MoveTaskSheet` owns the command and the field;
 * every decision about what the box opens on, what counts as a move, and what reaches the wire
 * lives here and is specified under `for_moveTaskState/` without a server.
 *
 * ⚠ **The undated case is the point of the whole slice, so it is the case this file is built
 * around.** A household task that cannot lose its date can only ever be postponed, and a board of
 * postponed things is the debt ledger `Tasks/Reschedule` exists to escape. So an empty box is a
 * real answer here — it means *no day at all* — and never a half-filled form.
 */

import { noDueDate } from '../Add/addTaskState';
import { toDateParts, type DateOnlyLike } from 'Locales/dates';

export { noDueDate };

/** A task whose day is being moved, as this sheet reads one. */
export interface MovableTaskLike {
    /** The day it is wanted by, or the unset sentinel. */
    readonly due?: DateOnlyLike;
}

/**
 * The `'YYYY-MM-DD'` a native date input needs, or an empty string.
 *
 * ⚠ Built by hand rather than through `Date`. A `Date` built from parts and read back through
 * `toISOString` is in UTC, so a household east of Greenwich gets yesterday for every day before
 * lunch — and the box would open on the wrong day roughly half the time, which nobody would report
 * as a bug because it is only ever one day out.
 *
 * @param value The day as it arrived from the server.
 * @returns The day for the input, or `''` when there is no day.
 */
export const openingDayFor = (value: DateOnlyLike): string => {
    const parts = toDateParts(value);
    if (!parts) return '';

    const month = String(parts.month).padStart(2, '0');
    const day = String(parts.day).padStart(2, '0');
    return `${parts.year}-${month}-${day}`;
};

/**
 * The day as it should reach the command — the one that was typed, or the unset sentinel.
 *
 * ⚠ **It always returns a day, and leaving the property off the payload is not an option.** `due` is
 * declared `isOptional: false` on the generated proxy, and `Command.execute()` runs its
 * required-property check *before* it fetches — so an unset `due` is refused by the browser with
 * `'due is required'`, a hardcoded English sentence from `@cratis/arc`, in a sheet whose reader is
 * seven and reads Norwegian. The request is never made, so no amount of backend localization can
 * reach it. `addTaskState.dueToSend` carries the same note for the same reason, and this reuses its
 * sentinel rather than restating it.
 *
 * Only a complete `YYYY-MM-DD` counts as typed: a native date input reports a half-typed date as an
 * empty string on most browsers and as a partial one on some, and a partial date parsed leniently
 * becomes a real deadline nobody chose.
 *
 * @param day The value in the date box.
 * @returns The date as written, or the unset sentinel.
 */
export const dayToSend = (day: string): string =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : noDueDate;

/**
 * Whether the day in the box is different from the day the sheet opened on.
 *
 * Compared as what would be *sent* rather than as what was typed, so a box cleared on a task that
 * never had a day is correctly no move at all — both sides resolve to the sentinel — while a box
 * cleared on a dated task is very much one.
 *
 * @param day The value in the date box.
 * @param opened The value the box opened on.
 * @returns True when there is something to send.
 */
export const hasMoved = (day: string, opened: string): boolean =>
    dayToSend(day) !== dayToSend(opened);

/**
 * Whether saving now would leave the task with no day at all.
 *
 * Drives the line under the field, because an empty box doing something is exactly the thing a
 * person will not guess. It is not a warning: losing a date is the honest outcome for most of what
 * a household writes down, and the copy says what will happen rather than asking whether they are
 * sure.
 *
 * @param day The value in the date box.
 * @returns True when the task is about to become undated.
 */
export const willClearTheDay = (day: string): boolean => dayToSend(day) === noDueDate;
