import { useEffect, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import { Button, Field, Sheet, TextInput, helperText } from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { SetPin } from './SetPin';

/** The member whose code is being changed. */
export interface SetPinMember {
    /** The member's id. */
    readonly id: Guid;
    /** What the member is shown as. */
    readonly name: string;
}

/**
 * The words the sheet is drawn with.
 *
 * ⚠ **A prop rather than a fixed path into `strings`, because the same sheet is read by two
 * different people.** An administrator at the household table is looking at a row about somebody
 * else, so that tree says *"They will sign in by tapping their own picture"*; a member on her own
 * progress screen is the person the code belongs to, and on that screen she is seven. One sheet, one
 * command, one D12 decision — two voices. Both blocks have this shape, which is what keeps them
 * from drifting apart silently.
 */
export interface SetPinSheetCopy {
    /** The sheet's heading. */
    readonly title: string;
    /** The code field. */
    readonly field: {
        /** The field label. */
        readonly label: string;
        /** What the empty box shows. */
        readonly placeholder: string;
        /** The line under the field. */
        readonly help: string;
    };
    /** The save control. */
    readonly save: string;
    /** The removal control, which is its own action and not an empty save. */
    readonly remove: string;
    /** The line under the removal control, stating the trade plainly. */
    readonly removeHelp: string;
    /** What is said when the server refuses without saying why. */
    readonly failed: string;
}

/** Props for {@link SetPinSheet}. */
export interface SetPinSheetProps {
    /** The member being changed, or nothing when the sheet is shut. */
    readonly member?: SetPinMember;
    /** The words to draw it with. Defaults to the household table's, which is where it began. */
    readonly copy?: SetPinSheetCopy;
    /** Shuts it without changing anything. */
    readonly onClose: () => void;
}

/**
 * Gives a member a sign-in code, or takes theirs away.
 *
 * ── Two ways in, and the second one is the point ─────────────────────────────────────────────────
 *
 * Opened from the household table on `/parent/household`, which is administrator-only, **and from
 * the member's own `/progress`, which any signed-in member reaches.** `SetPin` used to be
 * `[Roles(Administrator)]` and the table was the whole of its reach, so a child whose sibling had
 * learned her code could not change it without finding an administrator — which made the
 * credential's own purpose unserviceable, because the threat the PIN answers *is* a sibling.
 *
 * The command is now open to every member and the ownership rule lives in `SetPinValidator`, so
 * nothing here decides who may change whose. A sibling who reaches this sheet through a forced URL
 * is refused by the server, in Norwegian, and that sentence is rendered untouched.
 *
 * ── Two buttons, on purpose ──────────────────────────────────────────────────────────────────────
 *
 * ⚠ Removal is its own action rather than "empty the box and save". Decision D12 rules that a member
 * may have **no credential at all** — a child signs in by tapping her own face, because four digits
 * typed several times a day is friction a seven-year-old pays for a threat that does not exist
 * inside her own kitchen. A removal reachable only by working out that an empty field means
 * something is not reachable, and D12's half that keeps getting lost is precisely this one: the
 * add-member form shipped with Save gated on typing a PIN for the same reason.
 *
 * The server still owns who may go without. Clearing a parent's code comes back refused with
 * `SetPin_ParentMustHaveAPin`, already in the household's language, and nothing here pre-empts that
 * rule — a second copy in the browser is a second thing that can disagree, and only one of the two
 * speaks Norwegian.
 */
export const SetPinSheet = ({
    member,
    copy = strings.parent.household.code.sheet,
    onClose,
}: SetPinSheetProps) => {
    const [setPin] = SetPin.use();
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const memberId = member?.id;

    // A second member opened from the same table starts from an empty box, not the previous one's
    // digits — and never from the member's own code, which the browser cannot and must not know.
    useEffect(() => {
        setCode('');
        setProblems([]);
    }, [memberId]);

    const submit = async (wanted: string) => {
        if (!memberId) return;

        setProblems([]);
        setBusy(true);

        setPin.memberId = memberId;
        setPin.pin = wanted;

        const result = await setPin.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages,
                    copy.failed
                )
            );
            return;
        }

        onClose();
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
                        disabled={code.length === 0}
                        onClick={() => void submit(code)}
                    >
                        {copy.save}
                    </Button>

                    {/*
                     * The empty string is `Pin.NotSet` — a real, valid state and not a missing
                     * value. It reaches the server as an absent code, `Pin.WasGiven` answers false,
                     * and `MemberPinCleared` is appended.
                     */}
                    <Button
                        variant='secondary'
                        size='child'
                        block
                        disabled={busy}
                        onClick={() => void submit('')}
                    >
                        {copy.remove}
                    </Button>
                </div>
            }
        >
            <div className='flex flex-col gap-4'>
                <Field
                    label={copy.field.label}
                    description={copy.field.help}
                    error={problems[0]}
                >
                    {({ id, describedBy, invalid }) => (
                        /*
                         * `type='tel'` rather than a number input: it asks a phone for the numeric
                         * keypad without bringing the spinner, the scroll-wheel increment or the
                         * exponent notation a `number` input carries. The four-digit rule itself is
                         * `PinValidator`'s, and it answers localized.
                         */
                        <TextInput
                            id={id}
                            aria-describedby={describedBy}
                            invalid={invalid}
                            size='lg'
                            type='tel'
                            inputMode='numeric'
                            autoComplete='off'
                            maxLength={4}
                            placeholder={copy.field.placeholder}
                            value={code}
                            onChange={event => setCode(event.target.value)}
                        />
                    )}
                </Field>

                <p className={helperText}>{copy.removeHelp}</p>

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
