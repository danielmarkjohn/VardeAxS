import { useEffect, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import { Button, Field, Select, Sheet } from '../../../Components';
import strings from '../../../Locales/Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { MemberRole } from '../../MemberRole';
import { SetRole } from './SetRole';

/** The member whose authority is being changed. */
export interface SetRoleMember {
    /** The member's id. */
    readonly id: Guid;
    /** What the member is shown as. */
    readonly name: string;
    /** The authority they hold now. */
    readonly role: MemberRole;
}

/** Props for {@link SetRoleSheet}. */
export interface SetRoleSheetProps {
    /** The member being changed, or nothing when the sheet is shut. */
    readonly member?: SetRoleMember;
    /** Shuts the sheet without changing anything. */
    readonly onClose: () => void;
    /** Revalidates whichever identity may have changed. */
    readonly onChanged: () => void;
}

/** Changes one member's role without replacing their identity or history. */
export const SetRoleSheet = ({ member, onClose, onChanged }: SetRoleSheetProps) => {
    const [command] = SetRole.use();
    const [role, setRole] = useState<MemberRole>(MemberRole.none);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const roleCopy = strings.parent.household.role;

    useEffect(() => {
        setRole(member?.role ?? MemberRole.none);
        setProblems([]);
    }, [member]);

    const submit = async () => {
        if (!member || role === member.role || role === MemberRole.none) return;

        setBusy(true);
        setProblems([]);
        command.memberId = member.id;
        command.role = role;
        const result = await command.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map((rejection) => rejection.message),
                    result.exceptionMessages,
                    roleCopy.failed,
                ),
            );
            return;
        }

        command.clear();
        onClose();
        onChanged();
    };

    const options = [
        { value: MemberRole.child, label: strings.parent.roles.child },
        { value: MemberRole.parent, label: strings.parent.roles.parent },
        { value: MemberRole.administrator, label: strings.parent.roles.administrator },
    ];

    return (
        <Sheet
            open={Boolean(member)}
            onClose={onClose}
            title={roleCopy.title}
            subtitle={member?.name}
            footer={
                <Button
                    variant='primary'
                    size='child'
                    block
                    loading={busy}
                    disabled={!member || role === member.role || role === MemberRole.none}
                    onClick={() => void submit()}
                >
                    {roleCopy.save}
                </Button>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field label={roleCopy.field} error={problems[0]}>
                    {({ id, invalid }) => (
                        <Select
                            id={id}
                            ariaLabel={roleCopy.field}
                            value={role}
                            options={options}
                            invalid={invalid}
                            disabled={busy}
                            onChange={setRole}
                            className='w-full'
                        />
                    )}
                </Field>

                {problems.slice(1).map((problem) => (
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
