import { useEffect, useState } from 'react';

import { DateOnly, Guid } from '@cratis/fundamentals';
import { Button, Field, Sheet, TextInput, errorText, helperText } from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { Reschedule } from './Reschedule';
import { dayToSend, hasMoved, willClearTheDay } from './moveTaskState';

/** The task whose day is being moved. */
export interface MovableTask {
    /** The task id as a string. */
    readonly id: string;
    /** What needs doing, shown as the sheet's subtitle. */
    readonly title: string;
    /** The day it is wanted by as `'YYYY-MM-DD'`, or empty when nobody dated it. */
    readonly day: string;
}

/** Props for {@link MoveTaskSheet}. */
export interface MoveTaskSheetProps {
    /** The task being moved, or nothing when the sheet is shut. */
    readonly task?: MovableTask;
    /** Closes it without moving anything. */
    readonly onClose: () => void;
    /** Called once the server has accepted the move. */
    readonly onMoved: () => void;
}

/**
 * Giving a household task a different day, or no day at all.
 *
 * ── Why this exists ──────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ `Add` used to be the only command in this module carrying a `DueDate`, so a dated task the
 * household had not got to could only be **done or dropped**. The board bands it overdue from the
 * next local midnight and nothing moved it off that band — which makes the screen a debt ledger
 * with no escape, the shape the household-periods ruling refuses in the words *an absence must be
 * structural, not remembered*. Bestille dekkskift did not stop needing doing because Friday went
 * past.
 *
 * ── Who gets it ──────────────────────────────────────────────────────────────────────────────────
 *
 * Everybody, and this control is deliberately **outside** the `canManage` fence that wraps *No
 * longer needed* and *Hand it to someone*. Those two are about work changing hands, which D1 puts
 * with the parent; moving a day is the household saying when it now expects to get to something.
 * A seven-year-old who wrote «fikse sykkelen min» needs the same way out an adult does, and `Drop`
 * being parent-only is precisely why she had none.
 *
 * ── The empty box ────────────────────────────────────────────────────────────────────────────────
 *
 * ⚠ **Clearing the date is a first-class outcome and Save must never gate on the box being full.**
 * `DueDate.NotSet` is the value `Add` already names for an undated task, and taking a date off is
 * the only move that removes a debt rather than deferring it. The form that gated Save on typing a
 * PIN is this project's recorded instance of getting that wrong, and it is the same shape exactly.
 *
 * Nothing here counts how many times a task has been moved, and there is nowhere for such a count
 * to come from: `TaskRescheduled` carries only the new day and the register overwrites. A tally of
 * postponements is a debt ledger with a gentler name.
 *
 * The fields are hand-authored — `Field` plus the primitives — rather than `CommandForm`'s bound
 * fields, matching `RescheduleEventSheet`: those draw their own dialog chrome and this already
 * lives inside a `Sheet`.
 */
export const MoveTaskSheet = ({ task, onClose, onMoved }: MoveTaskSheetProps) => {
    const copy = strings.planning.tasks;
    const [reschedule] = Reschedule.use();

    const [opened, setOpened] = useState('');
    const [day, setDay] = useState('');
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const taskId = task?.id;
    const taskDay = task?.day ?? '';

    // Re-read on every opening rather than once at mount: the board keeps this sheet mounted, so a
    // second task opened from it must start on ITS day and not on the previous one's. `opened` is
    // kept beside the live value so "has anything actually changed" compares against the day the
    // task had when this form was opened.
    useEffect(() => {
        setOpened(taskDay);
        setDay(taskDay);
        setProblems([]);
        setBusy(false);
    }, [taskId, taskDay]);

    const moved = hasMoved(day, opened);
    const clearing = willClearTheDay(day);

    const submit = async () => {
        if (!taskId) return;

        setProblems([]);
        setBusy(true);

        reschedule.taskId = Guid.parse(taskId);
        // Assigned unconditionally, always. `useCommand` builds the instance once and the board
        // keeps it mounted, so a property left unassigned still holds whatever the last save put
        // there — which is how one task quietly acquires another's date.
        reschedule.due = DateOnly.parse(dayToSend(day));

        const result = await reschedule.execute();
        setBusy(false);

        if (!result.isSuccess) {
            // Rendered untouched. The server already answered in the household's language — «Den
            // ble lagt bort — åpne den igjen før den får en ny dag» — and a control that stops and
            // says nothing is the worst of the three outcomes available.
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages,
                    copy.moveFailed
                )
            );
            return;
        }

        onMoved();
        onClose();
    };

    return (
        <Sheet
            open={Boolean(task)}
            onClose={onClose}
            title={copy.moveTitle}
            subtitle={task?.title}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    iconLeft='calendar'
                    disabled={!moved}
                    loading={busy}
                    onClick={() => void submit()}
                >
                    {copy.moveSave}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field label={copy.moveDay}>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            type='date'
                            value={day}
                            onChange={event => setDay(event.target.value)}
                        />
                    )}
                </Field>

                {/* An empty box does something, which is the one thing nobody guesses — so it is
                    said rather than left to be discovered by tapping. */}
                {clearing && <p className={helperText}>{copy.moveClears}</p>}

                {/* A disabled control that says nothing is this project's named worst outcome, so
                    the reason sits beside it. */}
                {!moved && <p className={helperText}>{copy.moveUnchanged}</p>}

                {problems.length > 0 && (
                    <div role='alert' className='flex flex-col gap-1'>
                        {problems.map(problem => (
                            <p key={problem} className={errorText}>
                                {problem}
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </Sheet>
    );
};
