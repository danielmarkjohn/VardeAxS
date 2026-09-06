import { useEffect, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import { Button, Sheet } from '../../../Components';
import strings from '../../../Locales/Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { StepBack } from './StepBack';

/** The member who may step back from the active household surfaces. */
export interface StepBackMember {
    /** The member's id. */
    readonly id: Guid;
    /** What the member is shown as. */
    readonly name: string;
}

/** Props for {@link StepBackSheet}. */
export interface StepBackSheetProps {
    /** The member stepping back, or nothing when the sheet is shut. */
    readonly member?: StepBackMember;
    /** Shuts the sheet without changing anything. */
    readonly onClose: () => void;
    /** Revalidates whichever identity may have changed. */
    readonly onChanged: () => void;
}

/** Confirms a reversible step back while saying what stays untouched. */
export const StepBackSheet = ({ member, onClose, onChanged }: StepBackSheetProps) => {
    const [command] = StepBack.use();
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const copy = strings.parent.household.stepBack;

    useEffect(() => setProblems([]), [member]);

    const submit = async () => {
        if (!member) return;

        setBusy(true);
        setProblems([]);
        command.memberId = member.id;
        const result = await command.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map((rejection) => rejection.message),
                    result.exceptionMessages,
                    copy.failed,
                ),
            );
            return;
        }

        command.clear();
        onClose();
        onChanged();
    };

    return (
        <Sheet
            open={Boolean(member)}
            onClose={onClose}
            title={copy.title}
            subtitle={member?.name}
            footer={
                <div className='flex flex-col gap-3'>
                    <Button
                        variant='primary'
                        size='child'
                        block
                        loading={busy}
                        onClick={() => void submit()}
                    >
                        {copy.confirm}
                    </Button>
                    <Button
                        variant='ghost'
                        size='lg'
                        block
                        disabled={busy}
                        onClick={onClose}
                    >
                        {strings.common.close}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-3'>
                <p className='text-home-body text-home-text-primary'>
                    {copy.explanation}
                </p>
                <p className='text-home-body-s text-home-text-secondary'>{copy.kept}</p>
                {problems.map((problem) => (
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
