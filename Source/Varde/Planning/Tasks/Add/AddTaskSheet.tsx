import { useEffect, useState } from 'react';

import { DateOnly, Guid } from '@cratis/fundamentals';
import {
    Button,
    DraftNotice,
    Field,
    Select,
    Sheet,
    TextInput,
    draftLaidOver,
    useFormDraft,
} from 'Components';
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
    /**
     * The signed-in member, and the only thing a kept draft is ever scoped to.
     *
     * ⚠ Not `draft.owner`, which is who the task is *for* — a parent may write something down for a
     * child, and that must not put the parent's half-typed sentence in front of the child.
     */
    readonly memberId: string;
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
export const AddTaskSheet = ({
    open,
    members,
    memberId,
    onClose,
    onAdded,
}: AddTaskSheetProps) => {
    const [add] = Add.use();

    const kept = useFormDraft({
        form: 'planning.addTask',
        memberId,
        initial: emptyTaskDraft,
    });

    /*
     * The board keeps this sheet mounted forever, so the draft is read at mount and laid over the
     * empty one before the first render. `draftLaidOver` takes only keys `TaskDraft` already has,
     * and only where the stored value is the same kind of thing — a draft written against an older
     * shape restores what still fits and drops the rest.
     */
    const [draft, setDraft] = useState<TaskDraft>(() =>
        draftLaidOver(emptyTaskDraft, kept.restored)
    );
    const [restored, setRestored] = useState(() => kept.restored !== undefined);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    // Written on every keystroke rather than on unmount: the tablet signing itself out, the browser
    // being closed and the tab being discarded all skip React's teardown, and those are exactly the
    // three interruptions this exists for.
    useEffect(() => {
        if (!open) return;
        kept.remember(draft);
    }, [open, draft, kept]);

    const startOver = () => {
        setDraft(emptyTaskDraft);
        setRestored(false);
        kept.forget();
    };

    // A dismissal is the person answering, not the world interrupting — so the draft goes. Offering
    // back what somebody just decided against is not remembering, it is nagging.
    const close = () => {
        setDraft(emptyTaskDraft);
        setRestored(false);
        setProblems([]);
        kept.forget();
        onClose();
    };

    const submit = async () => {
        setProblems([]);
        setBusy(true);

        /*
         * Every property, every time — none of these is conditional, and that is load-bearing twice
         * over. The command instance is built once by `useCommand` and the board keeps this sheet
         * mounted forever, so a property left unassigned still holds what the previous save put
         * there; and the client refuses to send a command whose property is unset at all, answering
         * `'due is required'` in hardcoded English before it makes the request. `dueToSend` resolves
         * an empty date box to the backend's own unset sentinel for both reasons.
         */
        add.title = titleToSend(draft);
        add.note = noteToSend(draft) ?? '';
        add.owner = Guid.parse(draft.owner || emptyOwner);
        add.due = DateOnly.parse(dueToSend(draft));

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

        // Belt as well as braces. The assignments above already leave nothing stale, but the next
        // property somebody adds to `Add` will be written here conditionally — that is how the
        // sticky due date happened — and a cleared instance turns that mistake into a refusal the
        // server can explain rather than a wrong value nobody sees.
        add.clear();

        // The task is written down, so the draft is now a second copy of it. Nothing else deletes
        // one on a successful save, and a draft that survives its own submit is how the next task
        // opens on the last one's words.
        kept.forget();

        setDraft(emptyTaskDraft);
        setRestored(false);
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
                {restored && <DraftNotice onStartOver={startOver} />}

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
