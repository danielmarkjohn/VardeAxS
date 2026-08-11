import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';
import { Guid } from '@cratis/fundamentals';
import { useState } from 'react';

import {
    HomeNumberField,
    HomeSelectField,
    HomeTextField,
    HomeWeekdaysField,
    Icon,
    Select,
    cn,
    fieldLabel,
    helperText,
} from 'Components';
import strings, { format } from 'Strings';

import { ChoreKind } from '../ChoreKind';
import type { AssigneeOption } from '../Catalog/DefineChoreDialog';
import { unsetMemberId } from '../Catalog/choresPageState';
import { Amend } from './Amend';
import { type AmendableChoreLike, amendableTerms, offersAPrice } from './amendChoreState';

/**
 * The most a single chore may ever pay.
 *
 * Mirrors `DefineValidator.MaximumReward`, and only to bound the stepper — the server still owns the
 * rule and says so in the household's language.
 */
const maximumReward = 500;

/** The level cap, mirroring `Levelling.MaxLevel`. Bounds the stepper, nothing more. */
const maximumLevel = 50;

/** Props for {@link AmendChoreDialog}. */
export interface AmendChoreDialogProps {
    /** The chore being changed, as a string. */
    choreId: string;
    /**
     * The chore's current terms.
     *
     * ⚠ Handed down rather than fetched here. `Chores/Amend` replaces all seven terms at once, so a
     * dialog that fetched its own row would render at least one frame holding nothing — and a parent
     * who typed fast enough would save seven blanks over a chore that was correctly set up. Same
     * hazard and the same answer as `DescribeChoreDialog`.
     */
    chore: AmendableChoreLike;
    /** The member the chore is currently assigned to, as a string, or undefined for "anyone". */
    assignedTo?: string;
    /** Who the chore can be given to. "Anyone" is prepended by the dialog. */
    members: readonly AssigneeOption[];
}

/**
 * The form for changing a chore that already exists.
 *
 * Seven fields — every term on the definition form except the kind, which is settled at definition
 * and is not on the command at all. Where the kind field would be, the form says so and says what to
 * do instead: a chore that crosses the plikt/oppdrag boundary is a different chore, so retire and
 * redefine is the honest operation rather than a missing feature.
 *
 * ⚠ **No draft is kept here, and that is a decision rather than an omission.** `DefineChoreDialog`
 * keeps one because it is authored from nothing and losing it to the ninety-second sign-out costs a
 * parent everything they typed. This form opens holding the chore, so an interruption costs the
 * edits and nothing else — and a restored draft would be strictly worse than reopening: it would lay
 * half-remembered values over a chore that may have been amended by the other parent in the
 * meantime, and the parent would have no way to tell which numbers were theirs.
 *
 * Validation failures come back from `AmendValidator` already localized and land under the field
 * that caused them. The form re-implements no rule.
 */
export const AmendChoreDialog = ({
    choreId,
    chore,
    assignedTo,
    members,
}: AmendChoreDialogProps) => {
    const { closeDialog } = useDialogContext();
    const a = strings.chores.amend;
    const f = strings.parent.chores.form;

    const [opening] = useState(() => amendableTerms(chore, assignedTo));

    /*
     * Held in local state and written onto the command in `onBeforeExecute`, rather than bound
     * through a form field. The command form fields carry `string | number` values because that is
     * what the underlying dropdown binds, and this one property is a boolean.
     */
    const [isSharedWork, setIsSharedWork] = useState(opening.isSharedWork);

    const sharedWorkOptions = [
        { value: 0, label: f.sharedWorkField.each },
        { value: 1, label: f.sharedWorkField.once },
    ];

    const assigneeOptions = [
        { value: unsetMemberId, label: strings.parent.shared.anyone },
        ...members.map(member => ({ value: member.id, label: member.name })),
    ];

    const kindName =
        chore.kind === ChoreKind.oppdrag
            ? strings.chores.kind.oppdrag.name
            : strings.chores.kind.plikt.name;

    return (
        <CommandDialog<Amend>
            command={Amend}
            visible
            title={a.title}
            okLabel={strings.common.save}
            cancelLabel={strings.parent.shared.cancel}
            /*
             * The chore as it stands, every field of it.
             *
             * ⚠ `choreId` and `assignedTo` go in as strings and are parsed back in
             * `onBeforeExecute`. Both properties are typed `Guid`; the select binds a plain string,
             * and a `Guid` object matches no option — so a chore assigned to Emily would have read
             * as "Anyone" in the box while the command held her, and saving would then genuinely
             * unassign her. `schedule` is written here too rather than left to the field:
             * `HomeWeekdaysField`'s `defaultValue` is what the toggle DISPLAYS and is never written
             * back, so omitting it would leave the property `undefined` and grey Save out.
             */
            initialValues={{
                choreId: choreId as unknown as Guid,
                title: opening.title,
                unlocksAt: opening.unlocksAt,
                reward: opening.reward,
                experience: opening.experience,
                schedule: opening.schedule,
                assignedTo: opening.assignedTo as unknown as Guid,
                isSharedWork: opening.isSharedWork,
            }}
            onBeforeExecute={command => {
                command.choreId = Guid.parse(String(command.choreId ?? choreId));
                command.assignedTo = Guid.parse(String(command.assignedTo ?? unsetMemberId));
                // Belt and braces beside the server's two checks. The reward box is not drawn on a
                // Plikt, so this only fires if the field ever comes back — and a zero the parent
                // never saw is better than a refusal they did not cause.
                if (!offersAPrice(chore.kind)) command.reward = 0;
                command.isSharedWork = isSharedWork;
                return command;
            }}
            onSuccess={() => closeDialog(DialogResult.Ok)}
            onCancel={() => closeDialog(DialogResult.Cancelled)}
        >
            <div className='flex flex-col gap-5 py-1'>
                <p className={helperText}>{a.subtitle}</p>

                <div className='flex flex-col gap-1'>
                    <HomeTextField<Amend>
                        value={command => command.title}
                        title={f.titleField.label}
                        placeholder={f.titleField.placeholder}
                        maxLength={60}
                        required
                    />
                    <p className={helperText}>{f.titleField.help}</p>
                </div>

                {/*
                 * Where the kind field is on the definition form. Not a disabled select: a control a
                 * parent can open, choose from, and have ignored is a worse lie than a panel that
                 * says plainly the answer is settled and names the way round it.
                 */}
                <div className='flex flex-col gap-2'>
                    <span className={fieldLabel}>{f.kindField.label}</span>
                    <div
                        className={cn(
                            'flex min-h-tap items-center gap-3 rounded-home-md border-2 border-dashed px-4',
                            'border-home-locked-border bg-home-locked-soft text-home-locked-ink'
                        )}
                    >
                        <Icon name='lock' size={20} />
                        <span className='font-bold'>{kindName}</span>
                    </div>
                    <p className={helperText}>{format(a.kindIsSettled, { kind: kindName })}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeNumberField<Amend>
                        value={command => command.unlocksAt}
                        title={f.unlocksAtField.label}
                        min={1}
                        max={maximumLevel}
                        required
                    />
                    <p className={helperText}>{f.unlocksAtField.help}</p>
                </div>

                <div className='grid gap-5 sm:grid-cols-2'>
                    {offersAPrice(chore.kind) ? (
                        <div className='flex flex-col gap-1'>
                            <HomeNumberField<Amend>
                                value={command => command.reward}
                                title={f.rewardField.label}
                                suffix={` ${strings.common.kroner}`}
                                min={0}
                                max={maximumReward}
                            />
                            <p className={helperText}>
                                {format(f.rewardField.help, { max: maximumReward })}
                            </p>
                        </div>
                    ) : (
                        <div className='flex flex-col gap-2'>
                            <span className={fieldLabel}>{f.rewardField.label}</span>
                            <div
                                className={cn(
                                    'flex min-h-tap items-center gap-3 rounded-home-md border-2 border-dashed px-4',
                                    'border-home-locked-border bg-home-locked-soft text-home-locked-ink'
                                )}
                            >
                                <Icon name='lock' size={20} />
                                <span className='home-tnum font-bold'>
                                    0 {strings.common.kroner}
                                </span>
                            </div>
                            <p className={helperText}>{f.rewardField.pliktHelp}</p>
                        </div>
                    )}

                    <div className='flex flex-col gap-1'>
                        <HomeNumberField<Amend>
                            value={command => command.experience}
                            title={f.experienceField.label}
                            suffix={` ${strings.parent.shared.experienceSuffix}`}
                            min={1}
                            required
                        />
                        <p className={helperText}>{f.experienceField.help}</p>
                    </div>
                </div>

                <HomeWeekdaysField<Amend>
                    value={command => command.schedule}
                    title={f.scheduleField.label}
                    required
                />

                <HomeSelectField<Amend>
                    value={command => command.assignedTo}
                    title={f.assignedToField.label}
                    placeholder={f.assignedToField.placeholder}
                    options={assigneeOptions}
                />

                <div className='flex flex-col gap-1'>
                    <span className={fieldLabel}>{f.sharedWorkField.label}</span>
                    <Select<number>
                        value={isSharedWork ? 1 : 0}
                        options={sharedWorkOptions}
                        onChange={value => setIsSharedWork(value === 1)}
                        ariaLabel={f.sharedWorkField.label}
                    />
                    <p className={helperText}>{f.sharedWorkField.help}</p>
                </div>
            </div>
        </CommandDialog>
    );
};
