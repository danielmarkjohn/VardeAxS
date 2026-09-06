import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';
import { useRef, useState } from 'react';

import {
    CommandDraftNotice,
    HomeAvatarPickerField,
    HomeSelectField,
    HomeTextField,
    draftLaidOver,
    helperText,
    useFormDraft,
} from 'Components';
import strings from 'Strings';

import { MemberRole } from '../MemberRole';
import { Add } from './Add/Add';

/** Props for {@link AddMemberDialog}. */
export interface AddMemberDialogProps {
    /** Avatar keys already spoken for — shown greyed with a padlock, never hidden. */
    taken: readonly string[];
    /** The signed-in administrator, and the only thing a kept draft is ever scoped to. */
    memberId: string;
}

/**
 * What the form shows before anybody touches it, and what *Start over* puts back.
 *
 * ⚠ **The PIN is not here, and it is not kept.** Three fields survive an interruption — the name,
 * the picture and the role — and the fourth never reaches storage: `formDrafts.ts` refuses to write
 * any field called `pin` from any form, so this is documentation of a rule enforced elsewhere rather
 * than the rule itself. `domain.md` hashes the PIN before it reaches the event store because an
 * event store keeps every value forever; `localStorage` on the kitchen wall tablet is weaker than
 * that, not stronger, and the whole point of the credential is that a sibling cannot use it.
 *
 * The name and the picture are the two that cost a re-entry — the picture especially, because
 * choosing it is a conversation with the child rather than a keystroke.
 */
const formDefaults = { name: '', avatar: '', role: MemberRole.child as number };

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
export const AddMemberDialog = ({ taken, memberId }: AddMemberDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.household.form;

    /*
     * `pin` is named again here even though `neverPersistedFields` already covers it. The duplicate
     * is deliberate: this is the file somebody reads when they wonder whether the PIN is written
     * down, and "it is handled somewhere else" is not an answer a reader can check from here.
     */
    const kept = useFormDraft({
        form: 'household.addMember',
        memberId,
        initial: formDefaults,
        exclude: ['pin'],
    });
    const [opening] = useState(() => draftLaidOver(formDefaults, kept.restored));
    const [restored, setRestored] = useState(kept.restored !== undefined);

    const held = useRef<Record<string, unknown>>({ ...opening });

    const write = (name: string, value: unknown) => {
        held.current = { ...held.current, [name]: value };
        kept.remember(held.current);
    };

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
            okLabel={strings.common.save}
            cancelLabel={strings.parent.shared.cancel}
            initialValues={opening}
            onFieldChange={(_command, fieldName, _oldValue, newValue) =>
                write(fieldName, newValue)
            }
            // A save means the member exists and a cancel means the answer was no; only an
            // interruption reaches neither, and only an interruption keeps the draft.
            onSuccess={() => {
                kept.forget();
                closeDialog(DialogResult.Ok);
            }}
            onCancel={() => {
                kept.forget();
                closeDialog(DialogResult.Cancelled);
            }}
        >
            <div className='flex flex-col gap-5 py-1'>
                {restored && (
                    <CommandDraftNotice
                        // The PIN box is included in what *Start over* clears even though it was
                        // never written down, because "start over" has to mean the whole form.
                        defaults={{ ...formDefaults, pin: '' }}
                        onStartOver={() => {
                            held.current = { ...formDefaults };
                            setRestored(false);
                            kept.forget();
                        }}
                    />
                )}

                <div className='flex flex-col gap-1'>
                    <HomeTextField<Add>
                        value={(command) => command.name}
                        title={f.nameField.label}
                        placeholder={f.nameField.placeholder}
                        maxLength={40}
                        required
                    />
                    <p className={helperText}>{f.nameField.help}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeAvatarPickerField<Add>
                        value={(command) => command.avatar}
                        title={f.avatarField.label}
                        taken={[...taken]}
                        required
                    />
                    <p className={helperText}>{f.avatarField.help}</p>
                </div>

                <HomeSelectField<Add>
                    value={(command) => command.role}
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
                     * all — that is D12. Who may go without is a rule about roles, and the server
                     * owns it: leave a parent's blank and it comes back refused, already in the
                     * household's language.
                     *
                     * ⚠ **Omitting `required` is not what makes the field optional, and on its own
                     * it did nothing.** `asCommandFormField` reads the prop only to draw the
                     * asterisk and set `aria-required`; the gate on Save is the generated proxy's
                     * `PropertyDescriptor(…, isOptional)`, which the proxy generator emits straight
                     * off the C# nullability. While `Add.Pin` was a non-nullable `Pin`, the
                     * descriptor said `false`, `CommandForm` derived `isValid` from the same
                     * required-property check the client runs before fetching, and Save stayed dead
                     * until a parent typed a digit into a box D12 says they never need to touch.
                     * The fix is `Pin?` in `Add.cs` — read the remarks there before changing
                     * either end.
                     */}
                    <HomeTextField<Add>
                        value={(command) => command.pin}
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
