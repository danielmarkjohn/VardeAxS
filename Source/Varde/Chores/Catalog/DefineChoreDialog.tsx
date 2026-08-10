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
import { Weekdays } from '../Weekdays';
import { Define } from '../Define/Define';
import { canPay, unsetMemberId } from './choresPageState';

/**
 * The most a single chore may ever pay.
 *
 * Mirrors `DefineValidator.MaximumReward`, and only to bound the stepper — the server still owns
 * the rule and says so in the household's language. It is a guard against a slipped decimal point,
 * not a household budget.
 */
const maximumReward = 500;

/** The level cap, mirroring `Levelling.MaxLevel`. Bounds the stepper, nothing more. */
const maximumLevel = 50;

/** One member a chore can be assigned to. */
export interface AssigneeOption {
    /** The member id, as a string. */
    readonly id: string;
    /** What the member is shown as. */
    readonly name: string;
}

/** Props for {@link DefineChoreDialog}. */
export interface DefineChoreDialogProps {
    /** Who the chore can be given to. "Anyone" is prepended by the dialog. */
    members: readonly AssigneeOption[];
}

/**
 * The chore definition form.
 *
 * Seven fields, one screen, no wizard (UX.md §3.7). The two that carry the model's weight are the
 * kind and the unlock level, and both are given their consequence in words underneath rather than
 * left for a parent to infer:
 *
 *   • **Plikt vs Oppdrag** decides whether money may attach to the chore at all. Choosing Plikt
 *     replaces the reward field with a locked, zeroed panel — the backend rejects a paying Plikt
 *     outright, and a form that lets someone type 25 kr and then refuses it has wasted their time
 *     to teach them a rule it could have shown.
 *   • **Unlocks at** is the authoring surface for the whole unlock ladder. Levels gate availability,
 *     never price: a chore always pays exactly what it says, and climbing a level makes new,
 *     better-paid work appear rather than discounting the work already being done.
 *
 * Validation failures come back from `DefineValidator` already localized and land under the field
 * that caused them — the form does not re-implement a single rule.
 */
export const DefineChoreDialog = ({ members }: DefineChoreDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.chores.form;

    // Mirrored into React state so the reward field can react to it. The command instance is not
    // observable from here, and `onFieldChange` is the documented way to be told it moved.
    const [kind, setKind] = useState<ChoreKind>(ChoreKind.oppdrag);

    /*
     * Held in local state and written onto the command in `onBeforeExecute`, rather than bound
     * through a `HomeSelectField`. The command form fields carry `string | number` values because
     * that is what the underlying dropdown binds, and this one property is a boolean. Coercing it
     * through a numeric field would put a 0/1 in the form for a question a parent answers in words,
     * and there is no validation rule on this property for a bound field to surface anyway.
     */
    const [isSharedWork, setIsSharedWork] = useState(false);

    const sharedWorkOptions = [
        { value: 0, label: f.sharedWorkField.each },
        { value: 1, label: f.sharedWorkField.once },
    ];

    const assigneeOptions = [
        { value: unsetMemberId, label: strings.parent.shared.anyone },
        ...members.map(member => ({ value: member.id, label: member.name })),
    ];

    const kindOptions = [
        { value: ChoreKind.oppdrag, label: strings.chores.kind.oppdrag.name },
        { value: ChoreKind.plikt, label: strings.chores.kind.plikt.name },
    ];

    return (
        <CommandDialog<Define>
            command={Define}
            visible
            title={f.title}
            okLabel={strings.common.save}
            cancelLabel={strings.parent.shared.cancel}
            initialValues={{
                kind: ChoreKind.oppdrag,
                unlocksAt: 1,
                reward: 0,
                experience: 10,
                /*
                 * `Weekdays.none`, written onto the command rather than left to the field.
                 *
                 * `DefineValidator` rejects it and says `Define_ScheduleMustHaveADay` in the
                 * household's language, so a parent has to make an explicit choice rather than
                 * silently defining a chore nobody is ever expected to do — and now hears why.
                 *
                 * ⚠ Omitting it here does NOT leave the property at `Weekdays.none`; it leaves it
                 * `undefined`. `HomeWeekdaysField`'s `defaultValue` is what the toggle DISPLAYS and
                 * is never written back to the command, and the `required` prop only draws the
                 * asterisk. An unset property fails the client's own required-property check, which
                 * `CommandForm` derives `isValid` from — so Save greyed out with nothing beside it,
                 * and the localized refusal could only ever fire on the tap-a-day-then-untap-it
                 * path. The sentinel is what puts the explanation back in front of the parent.
                 */
                schedule: Weekdays.none,
                assignedTo: Guid.parse(unsetMemberId),
                isSharedWork: false,
            }}
            onFieldChange={(command, fieldName, _oldValue, newValue) => {
                if (fieldName !== 'kind') return;
                const chosen = Number(newValue) as ChoreKind;
                setKind(chosen);
                // Zero it the moment Plikt is chosen, so what the form shows and what the server
                // will record never disagree while the parent is still looking at it.
                if (!canPay(chosen)) command.reward = 0;
            }}
            onBeforeExecute={command => {
                // The select binds a plain string; the command wants a Guid.
                command.assignedTo = Guid.parse(String(command.assignedTo ?? unsetMemberId));
                if (!canPay(command.kind)) command.reward = 0;
                command.isSharedWork = isSharedWork;
                return command;
            }}
            onSuccess={() => closeDialog(DialogResult.Ok)}
            onCancel={() => closeDialog(DialogResult.Cancelled)}
        >
            <div className='flex flex-col gap-5 py-1'>
                <div className='flex flex-col gap-1'>
                    <HomeTextField<Define>
                        value={command => command.title}
                        title={f.titleField.label}
                        placeholder={f.titleField.placeholder}
                        maxLength={60}
                        required
                    />
                    <p className={helperText}>{f.titleField.help}</p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeSelectField<Define>
                        value={command => command.kind}
                        title={f.kindField.label}
                        options={kindOptions}
                        required
                    />
                    <p className={helperText}>{f.kindField.help}</p>
                    <p className={helperText}>
                        {canPay(kind)
                            ? strings.chores.kind.oppdrag.gloss
                            : strings.chores.kind.plikt.gloss}
                    </p>
                </div>

                <div className='flex flex-col gap-1'>
                    <HomeNumberField<Define>
                        value={command => command.unlocksAt}
                        title={f.unlocksAtField.label}
                        min={1}
                        max={maximumLevel}
                        required
                    />
                    <p className={helperText}>{f.unlocksAtField.help}</p>
                </div>

                <div className='grid gap-5 sm:grid-cols-2'>
                    {canPay(kind) ? (
                        <div className='flex flex-col gap-1'>
                            <HomeNumberField<Define>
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
                        /*
                         * Not a disabled input: an input a parent can focus and type into, that then
                         * throws the value away, is a worse lie than a panel that says plainly there
                         * is nothing to type. The label stays so the form does not change shape.
                         */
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
                        <HomeNumberField<Define>
                            value={command => command.experience}
                            title={f.experienceField.label}
                            suffix={` ${strings.parent.shared.experienceSuffix}`}
                            min={1}
                            required
                        />
                        <p className={helperText}>{f.experienceField.help}</p>
                    </div>
                </div>

                <HomeWeekdaysField<Define>
                    value={command => command.schedule}
                    title={f.scheduleField.label}
                    required
                />

                <HomeSelectField<Define>
                    value={command => command.assignedTo}
                    title={f.assignedToField.label}
                    placeholder={f.assignedToField.placeholder}
                    options={assigneeOptions}
                />

                {/*
                 * Beside the assignee, because it is the same conversation and a different question.
                 * "Whose is it" and "how many of them are there" look like one decision and are not:
                 * a chore left open to anyone may still be one bed each, and a chore with one owner
                 * today may be the only dishwasher in the house tomorrow.
                 */}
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
