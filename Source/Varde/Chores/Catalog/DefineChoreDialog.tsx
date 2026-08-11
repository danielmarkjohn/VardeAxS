import { useCommandFormContext } from '@cratis/arc.react/commands';
import { DialogResult, useDialogContext } from '@cratis/arc.react/dialogs';
import { CommandDialog } from '@cratis/components/CommandDialog';
import { Guid } from '@cratis/fundamentals';
import { useRef, useState } from 'react';

import {
    Button,
    CommandDraftNotice,
    HomeNumberField,
    HomeSelectField,
    HomeTextField,
    HomeWeekdaysField,
    Icon,
    NumberInput,
    Select,
    cn,
    draftLaidOver,
    fieldLabel,
    helperText,
    useFormDraft,
} from 'Components';
import strings, { format } from 'Strings';

import { ChoreKind } from '../ChoreKind';
import { Weekdays } from '../Weekdays';
import { Define } from '../Define/Define';
import { longestChoreInMinutes, suggestedReward } from '../Define/defineChoreState';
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

/** Props for {@link RewardEstimate}. */
interface RewardEstimateProps {
    /** Called with the accepted suggestion, so the draft can be told what happened. */
    onAccepted: (reward: number) => void;
}

/**
 * The minutes-to-kroner calculator, sitting above the reward field.
 *
 * ── Why this exists ──────────────────────────────────────────────────────────────────────────────
 *
 * A parent hand-authors the entire reward ladder, so every chore they define makes them adjudicate
 * *"what is emptying the dishwasher worth?"* from nothing. That is the single most expensive thing
 * this form asks of anybody, and parent effort is the thing that kills apps in this category. This
 * turns it into a question a person can answer — *roughly how long does it take?*
 *
 * ⚠ **The minutes are local state and reach nothing else.** Not the command, not the event, not the
 * read model, not the proxy, and deliberately **not the form draft either** — the draft survives the
 * ninety-second sign-out into `localStorage`, and a number describing how long a chore ought to take
 * has no business outliving the form it was typed into. Re-entering it after an interruption costs
 * one gesture. See `defineChoreState.ts` for why a stored estimate is a line this must not cross.
 *
 * The suggestion is a **suggestion**: it is offered beside the field, put there by a tap, and freely
 * overwritten. It is never written silently, because a price that appears in a box the parent did
 * not touch is a price they will not notice is wrong.
 *
 * `setCommandValues` rather than assignment to the instance: it writes through the same path a field
 * change does, so the reward field repaints and its validation runs. `CommandDraftNotice` does the
 * same thing for the same reason.
 *
 * ⚠ **The suggestion appears when the minutes box commits, not on each keystroke, and that was
 * measured rather than assumed.** `NumberInput` wraps PrimeReact's `InputNumber` and reads
 * `onValueChange`, which fires on blur and on the stepper buttons — not on `onChange`. Driven in a
 * real browser: typing `25` shows nothing, tabbing out shows "About 25 kr", and accepting it puts
 * `25 kr` in the price field. Left alone deliberately. The stepper commits immediately and it is the
 * primary interaction on the wall tablet, which is the primary surface; the typing path is a desktop
 * keyboard, where moving to the next field is the next thing a person does anyway. Fixing it means
 * changing `NumberInput` for every caller in the app to buy a repaint on one form.
 */
const RewardEstimate = ({ onAccepted }: RewardEstimateProps) => {
    const { setCommandValues } = useCommandFormContext<Record<string, unknown>>();
    const [minutes, setMinutes] = useState<number | undefined>(undefined);
    const e = strings.chores.define.estimate;

    // Oppdrag, because this only ever renders where a price is being asked for. Passing the kind
    // through would offer the caller a way to render it on a Plikt, which is the one place it must
    // never appear.
    const suggestion = suggestedReward(ChoreKind.oppdrag, minutes ?? Number.NaN);

    const accept = () => {
        if (suggestion === undefined) return;
        setCommandValues({ reward: suggestion });
        onAccepted(suggestion);
    };

    return (
        <div className='flex flex-col gap-2 rounded-home-md bg-home-subtle p-4'>
            <span className={fieldLabel}>{e.label}</span>
            <div className='flex flex-wrap items-center gap-3'>
                <div className='w-32'>
                    <NumberInput
                        value={minutes ?? undefined}
                        onChange={value => setMinutes(value ?? undefined)}
                        min={1}
                        max={longestChoreInMinutes}
                        step={5}
                        suffix={` ${e.minutesSuffix}`}
                        ariaLabel={e.label}
                    />
                </div>
                {suggestion !== undefined && (
                    <>
                        <span className='home-tnum text-home-body font-bold text-home-coin-ink'>
                            {format(e.suggestion, { reward: suggestion })}
                        </span>
                        <Button variant='secondary' size='sm' onClick={accept}>
                            {e.useSuggestion}
                        </Button>
                    </>
                )}
            </div>
            <p className={helperText}>{e.help}</p>
        </div>
    );
};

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
    /**
     * The signed-in member, and the only thing a kept draft is ever scoped to.
     *
     * ⚠ Not the assignee. Who the chore is *for* is a field on the form; who is *typing* is who the
     * half-finished sentence belongs to, and on a wall tablet the household shares those are
     * routinely different people. A draft keyed on the assignee would hand a parent's half-written
     * chore to the child it was being written for.
     */
    memberId: string;
}

/**
 * What the form shows before anybody touches it, as plain values.
 *
 * The same object does three jobs: it seeds the command, it tells the draft store what counts as
 * "nothing has been typed yet", and it is what *Start over* puts back. One copy, because three
 * copies of a default is how a form comes back from *Start over* subtly different from how it opened.
 *
 * `assignedTo` is the unset id as a **string** rather than as a parsed `Guid`, and that is what the
 * select needs: it matches an option by value, a `Guid` is an object, and an object never equals the
 * string on the option — so the box read as empty even though the property was set. Every later
 * value of this property is a string anyway (the select binds one, and `onBeforeExecute` parses it
 * back), so this is the shape being made honest rather than a new one.
 */
const formDefaults = {
    title: '',
    kind: ChoreKind.oppdrag as number,
    unlocksAt: 1,
    reward: 0,
    experience: 10,
    schedule: Weekdays.none as number,
    assignedTo: unsetMemberId,
    isSharedWork: false,
};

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
export const DefineChoreDialog = ({ members, memberId }: DefineChoreDialogProps) => {
    const { closeDialog } = useDialogContext();
    const f = strings.parent.chores.form;

    /*
     * ── Surviving the ninety-second sign-out ─────────────────────────────────────────────────────
     *
     * This is the form the draft store exists for. It is the longest one in the app, it is authored
     * on the wall tablet, and the wall tablet returns itself to the member picker after ninety
     * seconds of stillness — a timer that never fires while somebody types and always fires while
     * they are dealing with whatever called them out of the kitchen.
     *
     * ⚠ The restore reaches the command through `initialValues` and through nothing else.
     * `useDialog` mounts this component only while the dialog is open, so `useCommand` constructs a
     * fresh instance every time and `CommandForm` applies `initialValues` to it exactly once, before
     * the first render. Writing a draft onto an instance that had already been used is the shape of
     * the sticky-due-date defect (`DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`), and
     * there is deliberately no code path here that could.
     */
    const kept = useFormDraft({ form: 'chores.define', memberId, initial: formDefaults });
    const [opening] = useState(() => draftLaidOver(formDefaults, kept.restored));
    const [restored, setRestored] = useState(kept.restored !== undefined);

    /*
     * Everything the form is holding, as primitives.
     *
     * A ref rather than state: `onFieldChange` reports one field at a time and this is only ever
     * read in order to be written down, so mirroring it into state would cost a re-render of the
     * whole dialog per character typed on a tablet and buy nothing.
     */
    const held = useRef<Record<string, unknown>>({ ...opening });

    const write = (name: string, value: unknown) => {
        held.current = { ...held.current, [name]: value };
        kept.remember(held.current);
    };

    // Mirrored into React state so the reward field can react to it. The command instance is not
    // observable from here, and `onFieldChange` is the documented way to be told it moved.
    const [kind, setKind] = useState<ChoreKind>(opening.kind as ChoreKind);

    /*
     * Held in local state and written onto the command in `onBeforeExecute`, rather than bound
     * through a `HomeSelectField`. The command form fields carry `string | number` values because
     * that is what the underlying dropdown binds, and this one property is a boolean. Coercing it
     * through a numeric field would put a 0/1 in the form for a question a parent answers in words,
     * and there is no validation rule on this property for a bound field to surface anyway.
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
            /*
             * `formDefaults`, with whatever survived an interruption laid over the top.
             *
             * ⚠ `schedule` is written onto the command rather than left to the field, and the
             * sentinel is the point. `DefineValidator` rejects `Weekdays.none` and says
             * `Define_ScheduleMustHaveADay` in the household's language, so a parent has to make an
             * explicit choice rather than silently defining a chore nobody is ever expected to do —
             * and hears why. Omitting it would NOT leave the property at `Weekdays.none`; it would
             * leave it `undefined`. `HomeWeekdaysField`'s `defaultValue` is what the toggle DISPLAYS
             * and is never written back to the command, and the `required` prop only draws the
             * asterisk. An unset property fails the client's own required-property check, which
             * `CommandForm` derives `isValid` from — so Save greyed out with nothing beside it, and
             * the localized refusal could only ever fire on the tap-a-day-then-untap-it path.
             *
             * ⚠ `assignedTo` goes in as a string, and the cast is honest rather than a shortcut: the
             * property is typed `Guid` and holds one only until the first tap, because the select
             * binds a plain string and `onBeforeExecute` parses it back. A `Guid` object matches no
             * option, so the box read as empty — and a *restored* assignee would have read as
             * "Anyone" while the command held somebody else, which is worse than losing it.
             */
            initialValues={{
                ...opening,
                assignedTo: opening.assignedTo as unknown as Guid,
            }}
            onFieldChange={(command, fieldName, _oldValue, newValue) => {
                write(fieldName, newValue);

                if (fieldName !== 'kind') return;
                const chosen = Number(newValue) as ChoreKind;
                setKind(chosen);
                // Zero it the moment Plikt is chosen, so what the form shows and what the server
                // will record never disagree while the parent is still looking at it.
                if (!canPay(chosen)) {
                    command.reward = 0;
                    write('reward', 0);
                }
            }}
            onBeforeExecute={command => {
                // The select binds a plain string; the command wants a Guid.
                command.assignedTo = Guid.parse(String(command.assignedTo ?? unsetMemberId));
                if (!canPay(command.kind)) command.reward = 0;
                command.isSharedWork = isSharedWork;
                return command;
            }}
            /*
             * Both exits delete the draft, for the same reason, and the reason is not "the dialog
             * closed". A save means the chore exists, so the draft is a duplicate of it; a cancel
             * means the parent answered, and the answer was no. What is left over — the sign-out,
             * the tablet sleeping, the tab being closed — reaches neither handler, and that is
             * exactly the set of events the draft is kept for.
             */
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
                        defaults={formDefaults}
                        onStartOver={() => {
                            held.current = { ...formDefaults };
                            setKind(formDefaults.kind as ChoreKind);
                            setIsSharedWork(formDefaults.isSharedWork);
                            setRestored(false);
                            kept.forget();
                        }}
                    />
                )}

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

                {/*
                  * Above the reward field rather than beside it, and only where a price is being
                  * asked for at all. A Plikt cannot carry money, so a calculator offering to price
                  * one would be inviting the parent across the boundary the next field then refuses
                  * to let them cross.
                  */}
                {canPay(kind) && (
                    <RewardEstimate onAccepted={reward => write('reward', reward)} />
                )}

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
                        onChange={value => {
                            setIsSharedWork(value === 1);
                            // Not bound through a `CommandForm` field, so `onFieldChange` never
                            // hears about it and the draft has to be told by hand.
                            write('isSharedWork', value === 1);
                        }}
                        ariaLabel={f.sharedWorkField.label}
                    />
                    <p className={helperText}>{f.sharedWorkField.help}</p>
                </div>
            </div>
        </CommandDialog>
    );
};
