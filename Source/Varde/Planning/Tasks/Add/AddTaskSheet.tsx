import { useState } from 'react';

import { DateOnly, Guid } from '@cratis/fundamentals';
import { Button, Field, Select, Sheet, TextInput } from 'Components';
import strings from 'Strings';

import { commandProblems } from '../../../commandProblems';
import { Add } from './Add';
import {
    dueToSend,
    emptyOwner,
    emptyTaskDraft,
    isReadyToSave,
    noteToSend,
    ownerOptions,
    taskNoteLimit,
    taskTitleLimit,
    titleToSend,
    type MemberLike,
    type TaskDraft,
} from './addTaskState';

/** Props for {@link AddTaskSheet}. */
export interface AddTaskSheetProps {
    /** Whether the sheet is open. */
    readonly open: boolean;
    /** The household's members, for the owner picker. */
    readonly members: readonly MemberLike[];
    /** Closes it without writing anything down. */
    readonly onClose: () => void;
    /** Called once the server has accepted the task. */
    readonly onAdded: () => void;
}

/**
 * Writes down something the household has to get done.
 *
 * ⚠ One required field, and the ordering of this sheet says so: the title is first, focused, and
 * the only thing standing between an intention and a record of it. Who and when come after, and the
 * save control does not care whether they were filled in. An app that demands a name and a date
 * before it will write something down is an app that stops getting told things — which is precisely
 * the failure this module exists to prevent.
 *
 * The owner defaults to nobody, which is a destination rather than a gap. Most of what a household
 * has to do is not assigned to anybody at the moment somebody notices it.
 */
export const AddTaskSheet = ({ open, members, onClose, onAdded }: AddTaskSheetProps) => {
    const [add] = Add.use();
    const [draft, setDraft] = useState<TaskDraft>(emptyTaskDraft);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const close = () => {
        setDraft(emptyTaskDraft);
        setProblems([]);
        onClose();
    };

    const submit = async () => {
        setProblems([]);
        setBusy(true);

        const due = dueToSend(draft);
        const note = noteToSend(draft);

        add.title = titleToSend(draft);
        add.note = note ?? '';
        add.owner = Guid.parse(draft.owner || emptyOwner);
        if (due) add.due = DateOnly.parse(due);

        const result = await add.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblems(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages
                )
            );
            return;
        }

        setDraft(emptyTaskDraft);
        onAdded();
        onClose();
    };

    return (
        <Sheet
            open={open}
            onClose={close}
            title={strings.planning.tasks.newTaskTitle}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    loading={busy}
                    disabled={!isReadyToSave(draft)}
                    onClick={() => void submit()}
                >
                    {strings.planning.tasks.save}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field label={strings.planning.tasks.taskTitle} required error={problems[0]}>
                    {({ id, invalid }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            autoFocus
                            value={draft.title}
                            invalid={invalid}
                            maxLength={taskTitleLimit}
                            placeholder={strings.planning.tasks.taskTitlePlaceholder}
                            onChange={event => setDraft({ ...draft, title: event.target.value })}
                        />
                    )}
                </Field>

                <Field label={strings.planning.tasks.note}>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            size='lg'
                            value={draft.note}
                            maxLength={taskNoteLimit}
                            onChange={event => setDraft({ ...draft, note: event.target.value })}
                        />
                    )}
                </Field>

                <Field label={strings.planning.tasks.owner}>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={draft.owner}
                            options={[...ownerOptions(members, strings.planning.tasks.nobody)]}
                            onChange={value => setDraft({ ...draft, owner: value })}
                        />
                    )}
                </Field>

                <Field label={strings.planning.tasks.due}>
                    {({ id }) => (
                        <TextInput
                            id={id}
                            type='date'
                            size='lg'
                            value={draft.due}
                            onChange={event => setDraft({ ...draft, due: event.target.value })}
                        />
                    )}
                </Field>

                {problems.slice(1).map(problem => (
                    <p
                        key={problem}
                        role='alert'
                        className='text-home-body font-medium text-home-overdue-ink'
                    >
                        {problem}
                    </p>
                ))}
            </div>
        </Sheet>
    );
};
