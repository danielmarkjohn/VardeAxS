import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';

import {
    HomeAvatarPickerField,
    HomeSelectField,
    HomeTextField,
    helperText,
} from 'Components';
import strings from 'Strings';

import { MemberRole } from '../MemberId';
import { Add } from './Add/Add';

/** Props for {@link AddMemberDialog}. */
export interface AddMemberDialogProps {
    /** Avatar keys already spoken for — shown greyed with a padlock, never hidden. */
    taken: readonly string[];
}

/**
 * The add-member form.
 *
 * Four fields (UX.md §3.8): name, picture, role, PIN. The picture is the load-bearing one — it is
 * what a seven-year-old taps to sign in, so it gets the whole grid rather than a dropdown, and
 * avatars belonging to somebody else are shown locked rather than removed so the grid never changes
 * shape between visits.
 *
 * Both uniqueness rules — one name per household, one picture per member — are kernel constraints
 * and answer from the server in the household's language ("Someone in the household already has
 * that name"). Nothing here pre-empts them: a client-side check would be a second rule to keep in
 * step, and it could not see a member being added on another device at the same moment.
 */
export const AddMemberDialog = ({ taken }: AddMemberDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.household.form;

    const roleOptions = [
        { value: MemberRole.child, label: strings.parent.roles.child },
        { value: MemberRole.parent, label: strings.parent.roles.parent },
        { value: MemberRole.administrator, label: strings.parent.roles.administrator },
    ];

    return (
        <CommandDialog<Add>
            command={Add}
            visible
            title={f.title}
            okLabel={strings.parent.shared.save}
            cancelLabel={strings.parent.shared.cancel}
            initialValues={{ role: MemberRole.child }}
            onSuccess={() => closeDialog(DialogResult.Ok)}
            onCancel={() => closeDialog(DialogResult.Cancelled)}
        >
            <div className='flex flex-col gap-5 py-1'>
                <div className='flex flex-col gap-1'>
                    <HomeTextField<Add>
                        value={command => command.name}
                        title={f.nameField.label}
                        placeholder={f.nameField.placeholder}
                        maxLength={40}
                        required
                    />
                    <p className={helperText}>{f.nameField.help}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeAvatarPickerField<Add>
                        value={command => command.avatar}
                        title={f.avatarField.label}
                        taken={[...taken]}
                        required
                    />
                    <p className={helperText}>{f.avatarField.help}</p>
                </div>

                <HomeSelectField<Add>
                    value={command => command.role}
                    title={f.roleField.label}
                    options={roleOptions}
                    required
                />

                <div className='flex flex-col gap-1'>
                    {/*
                     * `type='tel'` rather than a number input: it asks a phone for the numeric
                     * keypad without bringing the spinner, the scroll-wheel increment or the
                     * exponent notation a `number` input carries. The four-digit rule itself is
                     * `AddValidator`'s, and it answers localized.
                     *
                     * Deliberately NOT `required`. A child is meant to be addable with no code at
                     * all — that is D12, and it is the whole point of the change that made this
                     * field optional. Marking it required here would put the old rule back in the
                     * one place the server can no longer contradict it. Who may go without is a
                     * rule about roles, and the server owns it: leave a parent's blank and it comes
                     * back refused, already in the household's language.
                     */}
                    <HomeTextField<Add>
                        value={command => command.pin}
                        title={f.pinField.label}
                        type='tel'
                        placeholder={f.pinField.placeholder}
                        maxLength={4}
                    />
                    <p className={helperText}>{f.pinField.help}</p>
                </div>
            </div>
        </CommandDialog>
    );
};
