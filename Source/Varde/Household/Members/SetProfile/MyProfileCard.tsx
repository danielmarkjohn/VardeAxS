import { useEffect, useMemo, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import {
    AvatarPicker,
    Button,
    Card,
    Field,
    Sheet,
    TextInput,
    helperText,
} from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { AllMembers } from '../Listing/Listing';
import { SetProfile } from './SetProfile';

/** The identity fields changed by {@link SetProfile}. */
export interface ProfileIdentity {
    /** The name used around the household. */
    readonly name: string;
    /** The picture used around the household. */
    readonly avatar: string;
}

/** Props for {@link MyProfileCard}. */
export interface MyProfileCardProps extends ProfileIdentity {
    /** The signed-in member. */
    readonly memberId: Guid;
    /** Applies the accepted identity immediately while projections catch up. */
    readonly onChanged: (identity: ProfileIdentity) => void;
}

/** The member's own way to change the name and picture they recognize as themselves. */
export const MyProfileCard = ({
    memberId,
    name,
    avatar,
    onChanged,
}: MyProfileCardProps) => {
    const [members] = AllMembers.use();
    const [command] = SetProfile.use();
    const [open, setOpen] = useState(false);
    const [wantedName, setWantedName] = useState(name);
    const [wantedAvatar, setWantedAvatar] = useState(avatar);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);
    const copy = strings.progression.profile.identity;

    useEffect(() => {
        if (!open) return;
        setWantedName(name);
        setWantedAvatar(avatar);
        setProblems([]);
    }, [avatar, name, open]);

    const taken = useMemo(
        () =>
            members.data
                .filter((member) => member.id.toString() !== memberId.toString())
                .map((member) => member.avatar),
        [memberId, members.data],
    );

    const trimmedName = wantedName.trim();
    const changed = trimmedName !== name || wantedAvatar !== avatar;
    const canSave = trimmedName.length > 0 && wantedAvatar.length > 0 && changed && !busy;

    const submit = async () => {
        if (!canSave) return;

        setBusy(true);
        setProblems([]);
        command.clear();
        command.memberId = memberId;
        command.name = trimmedName;
        command.avatar = wantedAvatar;
        const result = await command.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map((rejection) => rejection.message),
                    result.exceptionMessages,
                    copy.sheet.failed,
                ),
            );
            return;
        }

        onChanged({ name: trimmedName, avatar: wantedAvatar });
        setOpen(false);
    };

    return (
        <section className='flex flex-col gap-3'>
            <h2 className='text-home-title-s font-bold text-home-text-primary'>
                {copy.title}
            </h2>
            <Card padding='md' className='flex flex-col gap-3'>
                <p className={helperText}>{copy.description}</p>
                <Button
                    variant='secondary'
                    size='child'
                    block
                    iconLeft='users'
                    aria-label={copy.change}
                    onClick={() => setOpen(true)}
                >
                    {copy.change}
                </Button>
            </Card>

            <Sheet
                open={open}
                onClose={() => setOpen(false)}
                title={copy.sheet.title}
                footer={
                    <Button
                        variant='primary'
                        size='child'
                        block
                        loading={busy}
                        disabled={!canSave}
                        onClick={() => void submit()}
                    >
                        {copy.sheet.save}
                    </Button>
                }
            >
                <div className='flex flex-col gap-5'>
                    <Field label={copy.sheet.name} error={problems[0]}>
                        {({ id, describedBy, invalid }) => (
                            <TextInput
                                id={id}
                                aria-describedby={describedBy}
                                invalid={invalid}
                                size='lg'
                                maxLength={40}
                                value={wantedName}
                                onChange={(event) => setWantedName(event.target.value)}
                            />
                        )}
                    </Field>

                    <Field label={copy.sheet.avatar} error={problems[0]}>
                        {({ invalid }) => (
                            <AvatarPicker
                                value={wantedAvatar}
                                taken={taken}
                                invalid={invalid}
                                disabled={busy}
                                ariaLabel={copy.sheet.avatar}
                                onChange={setWantedAvatar}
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
        </section>
    );
};
