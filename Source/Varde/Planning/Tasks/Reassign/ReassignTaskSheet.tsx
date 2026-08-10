import { useEffect, useState } from 'react';

import { Guid } from '@cratis/fundamentals';
import { Button, Field, Select, Sheet } from 'Components';
import strings from 'Strings';

import { commandProblems } from '../../../commandProblems';
import { emptyOwner, ownerOptions, type MemberLike } from '../Add/addTaskState';
import { Reassign } from './Reassign';

/** Props for {@link ReassignTaskSheet}. */
export interface ReassignTaskSheetProps {
    /** The task being handed on, or nothing when the sheet is shut. */
    readonly task?: { readonly id: string; readonly title: string; readonly owner: string };
    /** The household's members, for the picker. */
    readonly members: readonly MemberLike[];
    /** Closes it without moving anything. */
    readonly onClose: () => void;
    /** Called once the server has accepted the move. */
    readonly onReassigned: () => void;
}

/**
 * Moves a household task onto somebody, or off everybody.
 *
 * "Nobody" is a real choice here and not an empty one — `Reassign` with an unset owner puts a task
 * back to whoever gets to it, which is a destination and not a failure to decide. It is the first
 * option in the picker for that reason, and the label says what happens rather than what is missing.
 */
export const ReassignTaskSheet = ({
    task,
    members,
    onClose,
    onReassigned,
}: ReassignTaskSheetProps) => {
    const [reassign] = Reassign.use();
    const [owner, setOwner] = useState('');
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const taskId = task?.id;
    const currentOwner = task?.owner ?? '';

    // A second task opened from the same board starts from ITS owner, not the previous one's.
    useEffect(() => {
        setOwner(currentOwner === emptyOwner ? '' : currentOwner);
        setProblems([]);
    }, [taskId, currentOwner]);

    const submit = async () => {
        if (!taskId) return;

        setProblems([]);
        setBusy(true);

        reassign.taskId = Guid.parse(taskId);
        reassign.owner = Guid.parse(owner || emptyOwner);
        const result = await reassign.execute();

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

        onReassigned();
        onClose();
    };

    return (
        <Sheet
            open={Boolean(task)}
            onClose={onClose}
            title={strings.planning.tasks.reassignTitle}
            subtitle={task?.title}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    loading={busy}
                    onClick={() => void submit()}
                >
                    {strings.planning.tasks.reassign}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field label={strings.planning.tasks.reassignTo} error={problems[0]}>
                    {({ id }) => (
                        <Select
                            id={id}
                            size='lg'
                            value={owner}
                            options={[...ownerOptions(members, strings.planning.tasks.handBack)]}
                            onChange={value => setOwner(value)}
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
