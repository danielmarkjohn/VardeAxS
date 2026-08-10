import { useCallback, useEffect, useRef, useState } from 'react';

import type { CommandResult } from '@cratis/arc/commands';
import { Guid } from '@cratis/fundamentals';
import {
    Button,
    Chip,
    cn,
    draftLaidOver,
    DraftNotice,
    errorText,
    Field,
    helperText,
    IconButton,
    PlainList,
    Select,
    Sheet,
    TextInput,
    useFormDraft,
    WeekdayToggle,
    Weekdays,
} from 'Components';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../commandProblems';
import { unsetGuid } from '../../guids';
import { AddStep } from '../AddStep/AddStep';
import { anchorKey, anchorsInDayOrder } from '../anchorState';
import { Define } from '../Define/Define';
import { RemoveStep } from '../RemoveStep/RemoveStep';
import { ReorderSteps } from '../ReorderSteps/ReorderSteps';
import { RoutineById } from './Catalog';
import type { MemberLike, RoutinePlan } from './routineCatalogState';
import { buildPlan, canAddStep, orderedSteps, reordered, suggestedWhen } from './routineCatalogState';

/**
 * The sentinel a `Guid`-typed property carries when nothing was chosen.
 *
 * What the backend's `ChoreId.NotSet` serializes to, taken from `guids.ts` rather than written out
 * again — this used to be a local copy of the literal under a fifth name for the same value. It
 * needs a name at all because a `Select` binds to a string and the "no chore" option has to carry a
 * value that is not the empty string.
 */
const unsetChoreId = unsetGuid;

/** The longest a *når* or a *så* may be, mirroring `AddStepValidator`'s `maxLength`. */
const halfSentenceLimit = 80;

/** The longest a routine title may be, mirroring `DefineValidator`'s `maxLength`. */
const titleLimit = 40;

/** One chore a step can be wired to. */
export interface ChoreOption {
    /** The chore id, as a string. */
    readonly id: string;
    /** What the chore is called on the board. */
    readonly title: string;
}

/** Props for {@link RoutineEditor}. */
export interface RoutineEditorProps {
    /** Whether the sheet is open. */
    open: boolean;
    /**
     * The routine being edited, or `undefined` to write a new one.
     *
     * A routine's name, owner, anchor and days are set once, at `Define`, and there is no command to
     * change any of them afterwards — so an existing routine opens straight on its steps.
     */
    routine?: RoutinePlan;
    /** Who a new routine can be written for. */
    members: readonly MemberLike[];
    /** The chores a step can be wired to. */
    chores: readonly ChoreOption[];
    /** The signed-in member, and the only thing a kept draft is ever scoped to. */
    memberId: string;
    /** Called when the sheet is dismissed. */
    onClose: () => void;
    /** Called after anything the sheet did that the catalogue behind it should re-read. */
    onChanged: () => void;
}

/**
 * What the first stage shows before anybody touches it, and what *Start over* puts back.
 *
 * ⚠ Only the first stage is kept, and that is not an omission. The steps are written against a
 * routine that already exists on the server — every `AddStep` is a command that has landed — so
 * there is nothing there for an interruption to take. Naming the routine is the part that is only
 * in the parent's head and in this form.
 */
const emptyRoutineDraft = {
    title: '',
    belongsTo: '',
    anchor: anchorsInDayOrder[0],
    days: Weekdays.none as number,
};

/**
 * Where a routine and its steps are written.
 *
 * Two stages, because `Define` carries no steps: the routine is named first and the steps are
 * authored afterwards, against the id `Define` handed back. An existing routine skips straight to
 * the second stage.
 *
 * ── A table, not an admin form ───────────────────────────────────────────────────────────────────
 *
 * The *når* is free text in the child's own words, not generated and not templated, because the
 * sentence has to be one she recognises as hers — and it stays editable at the table, which is where
 * a plan is supposed to be written. The editor suggests the previous step's *så* as the next step's
 * *når* on a control the parent taps; it never fills the field on its own.
 *
 * ── Where the rules live ─────────────────────────────────────────────────────────────────────────
 *
 * On the server, all of them. A blank *når*, an eighth step, a routine with no anchor or no day —
 * every one of those is refused by a validator that answers in the household's language, and what
 * comes back is rendered verbatim. What this file does instead is stop the parent reaching a state
 * the server will refuse: `maxLength` on the inputs, a disabled save while a required field is
 * blank, and no "Another step" once the plan holds seven. Those are affordances. There is no second
 * copy of a rule here and no sentence written to explain one.
 */
export const RoutineEditor = ({
    open,
    routine,
    members,
    chores,
    memberId,
    onClose,
    onChanged,
}: RoutineEditorProps) => {
    const p = strings.routines.plan;
    const s = strings.routines.step;

    const kept = useFormDraft({
        form: 'routines.define',
        memberId,
        initial: emptyRoutineDraft,
    });

    const [define] = Define.use();
    const [addStep] = AddStep.use();
    const [removeStep] = RemoveStep.use();
    const [reorderSteps] = ReorderSteps.use();

    /** The routine being edited: the one passed in, or the one `Define` has just minted. */
    const [definedId, setDefinedId] = useState<string | undefined>(undefined);
    const routineId = routine?.id ?? definedId;

    /*
     * A snapshot read of the routine being edited, and the sheet's source of truth for its steps.
     *
     * Deliberately NOT the catalogue behind the sheet. `AllRoutines` is an observable query, so the
     * list under the sheet is meant to repaint off the change stream — but the sheet has to be right
     * about a step the parent added two seconds ago whether or not that stream is delivering, and a
     * snapshot re-performed after each command is the answer that does not depend on it. It also
     * covers the case the catalogue cannot: a routine `Define` has only just minted.
     *
     * `.when` keeps the hook unconditional while the query stays idle until there is an id.
     */
    const [defined, refreshDefined] = RoutineById.when(routineId !== undefined).use({
        routineId: routineId ? Guid.parse(routineId) : Guid.empty,
    });

    const [title, setTitle] = useState('');
    const [belongsTo, setBelongsTo] = useState('');
    const [anchor, setAnchor] = useState<number>(anchorsInDayOrder[0]);
    const [days, setDays] = useState<number>(Weekdays.none);

    const [when, setWhen] = useState('');
    const [then, setThen] = useState('');
    const [completesChore, setCompletesChore] = useState(unsetChoreId);

    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<string[]>([]);
    const [restored, setRestored] = useState(false);

    /** Whether the fields hold what this opening should be working on — see the restore effect. */
    const [hydrated, setHydrated] = useState(false);

    /** Whether the sheet has ever been open — see the reset effect below. */
    const wasOpen = useRef(false);

    /*
     * Every field resets on close, so the next routine does not open on the last one's answers —
     * and the kept draft goes with them. `open` turns false for two reasons, a dismissal and having
     * finished, and both are the parent done with the form. **An interruption is neither**: a
     * sign-out, a navigation and a closed tab take the whole component away without this running,
     * which is the difference the draft exists to keep.
     *
     * ⚠ `wasOpen` is what stops this deleting the draft on the very first render, when the catalogue
     * mounts the editor shut.
     */
    useEffect(() => {
        if (open) {
            wasOpen.current = true;
            return;
        }
        if (!wasOpen.current) return;
        wasOpen.current = false;

        setDefinedId(undefined);
        setTitle('');
        setBelongsTo('');
        setAnchor(anchorsInDayOrder[0]);
        setDays(Weekdays.none);
        setWhen('');
        setThen('');
        setCompletesChore(unsetChoreId);
        setProblems([]);
        setRestored(false);
        kept.forget();
    }, [open, kept]);

    /*
     * A new routine opens on whatever was half-written when the tablet signed itself out. An
     * existing one does not: its name, owner, anchor and days are already on the server, and there
     * is no command to change them — the sheet opens straight on its steps.
     *
     * ⚠ `hydrated` keeps the write effect below off the values this one has only *scheduled*. Both
     * run in the same commit as the one that opens the sheet, so without it the write would see a
     * blank form, read it as "nothing typed", and delete the draft this is restoring.
     */
    useEffect(() => {
        if (!open || routine) {
            setHydrated(false);
            return;
        }
        const held = kept.recall();
        setHydrated(true);
        if (!held) return;

        const laid = draftLaidOver(emptyRoutineDraft, held);
        setTitle(laid.title);
        setBelongsTo(laid.belongsTo);
        setAnchor(laid.anchor);
        setDays(laid.days);
        setRestored(true);
    }, [open, routine, kept]);

    useEffect(() => {
        if (!open || !hydrated || routine || definedId) return;
        kept.remember({ title, belongsTo, anchor, days });
    }, [open, hydrated, routine, definedId, title, belongsTo, anchor, days, kept]);

    const startOver = () => {
        setTitle('');
        setBelongsTo('');
        setAnchor(anchorsInDayOrder[0]);
        setDays(Weekdays.none);
        setRestored(false);
        kept.forget();
    };

    /**
     * The steps as they currently stand.
     *
     * The snapshot when it has arrived, otherwise whatever the catalogue handed in, otherwise
     * nothing. The fallback matters on the first frame after the sheet opens: showing an empty plan
     * for one render and then filling it in reads as data loss to the person who wrote it.
     */
    const steps = defined.data?.id
        ? buildPlan(defined.data, new Date()).steps
        : (routine?.steps ?? orderedSteps([]));

    const show = useCallback((result: CommandResult<unknown>): boolean => {
        if (result.isSuccess) {
            setProblems([]);
            return true;
        }
        setProblems(
            commandProblemsOrFallback(
                result.validationResults.map(rejection => rejection.message),
                result.exceptionMessages,
                strings.routines.plan.failed
            )
        );
        return false;
    }, []);

    const onDefine = useCallback(async () => {
        setBusy(true);
        define.title = title.trim();
        define.belongsTo = Guid.parse(belongsTo);
        define.anchor = anchor;
        define.days = days;
        const result = await define.execute();
        setBusy(false);

        if (!show(result)) return;

        // A successful `Define` answers with the new routine's id, and the sheet moves onto its
        // steps against it. Nothing to move onto without one, so the sheet stays where it is rather
        // than opening a step form that would post to nowhere.
        const minted = result.response?.toString();
        if (!minted) return;

        // The routine exists now, so the first stage is a record rather than an intention and the
        // draft is a duplicate of it.
        kept.forget();
        setRestored(false);

        setDefinedId(minted);
        onChanged();
    }, [define, title, belongsTo, anchor, days, show, onChanged, kept]);

    const onAddStep = useCallback(async () => {
        if (!routineId) return;
        setBusy(true);
        addStep.routineId = Guid.parse(routineId);
        addStep.when = when.trim();
        addStep.then = then.trim();
        addStep.completesChore = Guid.parse(completesChore);
        const result = await addStep.execute();
        setBusy(false);

        if (!show(result)) return;

        setWhen('');
        setThen('');
        setCompletesChore(unsetChoreId);
        await refreshDefined({ routineId: Guid.parse(routineId) });
        onChanged();
    }, [addStep, routineId, when, then, completesChore, show, refreshDefined, onChanged]);

    const onRemoveStep = useCallback(
        async (stepId: string) => {
            if (!routineId) return;
            setBusy(true);
            removeStep.routineId = Guid.parse(routineId);
            removeStep.stepId = Guid.parse(stepId);
            const result = await removeStep.execute();
            setBusy(false);

            if (!show(result)) return;

            await refreshDefined({ routineId: Guid.parse(routineId) });
            onChanged();
        },
        [removeStep, routineId, show, refreshDefined, onChanged]
    );

    const onMoveStep = useCallback(
        async (stepId: string, offset: number) => {
            if (!routineId) return;
            const order = reordered(steps, stepId, offset);
            setBusy(true);
            reorderSteps.routineId = Guid.parse(routineId);
            // The command is refused unless the new order lists every step exactly once, so the
            // whole permutation goes over the wire rather than a single-move delta.
            reorderSteps.order = order.map(id => Guid.parse(id));
            const result = await reorderSteps.execute();
            setBusy(false);

            if (!show(result)) return;

            await refreshDefined({ routineId: Guid.parse(routineId) });
            onChanged();
        },
        [reorderSteps, routineId, steps, show, refreshDefined, onChanged]
    );

    const memberOptions = members.map(member => ({
        value: member.id.toString(),
        label: member.name,
    }));

    const anchorOptions = anchorsInDayOrder.map(candidate => {
        const key = anchorKey(candidate);
        return {
            value: candidate,
            label: key ? strings.routines.anchor[key].name : '',
        };
    });

    const choreOptions = [
        { value: unsetChoreId, label: s.noChore },
        ...chores.map(chore => ({ value: chore.id, label: chore.title })),
    ];

    const suggestion = suggestedWhen(steps);
    const mayDefine = title.trim().length > 0 && belongsTo.length > 0 && days !== 0;
    const mayAddStep = when.trim().length > 0 && then.trim().length > 0;

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={routineId ? p.editorTitle : p.editorNewTitle}
            subtitle={routineId ? undefined : p.editorTwoStages}
            side='right'
        >
            <div className='flex flex-col gap-6'>
                {problems.length > 0 && (
                    <PlainList className='flex flex-col gap-1'>
                        {problems.map(problem => (
                            <li key={problem} className={errorText}>
                                {problem}
                            </li>
                        ))}
                    </PlainList>
                )}

                {!routineId ? (
                    <div className='flex flex-col gap-5'>
                        {restored && <DraftNotice onStartOver={startOver} />}

                        <Field label={p.titleField} required>
                            {({ id, invalid }) => (
                                <TextInput
                                    id={id}
                                    value={title}
                                    onChange={event => setTitle(event.target.value)}
                                    placeholder={p.titlePlaceholder}
                                    maxLength={titleLimit}
                                    invalid={invalid}
                                />
                            )}
                        </Field>

                        <Field label={p.whose} required>
                            {({ id }) => (
                                <Select<string>
                                    id={id}
                                    value={belongsTo}
                                    options={memberOptions}
                                    onChange={setBelongsTo}
                                    ariaLabel={p.whose}
                                />
                            )}
                        </Field>

                        <Field label={p.whenInTheDay} required>
                            {({ id }) => (
                                <Select<number>
                                    id={id}
                                    value={anchor}
                                    options={anchorOptions}
                                    onChange={setAnchor}
                                    ariaLabel={p.whenInTheDay}
                                />
                            )}
                        </Field>

                        <Field label={p.days} required>
                            {() => (
                                <WeekdayToggle
                                    value={days}
                                    onChange={setDays}
                                    ariaLabel={p.days}
                                />
                            )}
                        </Field>

                        <Button
                            variant='primary'
                            size='lg'
                            block
                            loading={busy}
                            disabled={!mayDefine}
                            onClick={() => void onDefine()}
                        >
                            {strings.common.save}
                        </Button>
                    </div>
                ) : (
                    <div className='flex flex-col gap-5'>
                        <StepList
                            steps={steps}
                            chores={chores}
                            busy={busy}
                            onRemove={stepId => void onRemoveStep(stepId)}
                            onMove={(stepId, offset) => void onMoveStep(stepId, offset)}
                        />

                        {canAddStep(steps) ? (
                            <div className='flex flex-col gap-4 rounded-home-lg border border-home-border-subtle p-4'>
                                <Field label={s.when} description={s.whenHint} required>
                                    {({ id }) => (
                                        <TextInput
                                            id={id}
                                            value={when}
                                            onChange={event => setWhen(event.target.value)}
                                            placeholder={s.whenPlaceholder}
                                            maxLength={halfSentenceLimit}
                                        />
                                    )}
                                </Field>

                                {suggestion && (
                                    <Button
                                        variant='ghost'
                                        size='sm'
                                        iconLeft='arrow-right'
                                        onClick={() => setWhen(suggestion)}
                                    >
                                        {s.useThePreviousStep}
                                    </Button>
                                )}

                                <Field label={s.then} description={s.thenHint} required>
                                    {({ id }) => (
                                        <TextInput
                                            id={id}
                                            value={then}
                                            onChange={event => setThen(event.target.value)}
                                            placeholder={s.thenPlaceholder}
                                            maxLength={halfSentenceLimit}
                                        />
                                    )}
                                </Field>

                                <Field label={s.completesChore}>
                                    {({ id }) => (
                                        <Select<string>
                                            id={id}
                                            value={completesChore}
                                            options={choreOptions}
                                            onChange={setCompletesChore}
                                            ariaLabel={s.completesChore}
                                        />
                                    )}
                                </Field>

                                <Button
                                    variant='primary'
                                    size='lg'
                                    block
                                    iconLeft='plus'
                                    loading={busy}
                                    disabled={!mayAddStep}
                                    onClick={() => void onAddStep()}
                                >
                                    {s.add}
                                </Button>
                            </div>
                        ) : (
                            <p className={helperText}>{s.full}</p>
                        )}
                    </div>
                )}
            </div>
        </Sheet>
    );
};

/** Props for {@link StepList}. */
interface StepListProps {
    /** The steps, in the plan's order. */
    steps: readonly { id: string; when: string; then: string; completesChore: string }[];
    /** The chores a step can be wired to, for naming the one it is. */
    chores: readonly ChoreOption[];
    /** A command is in flight. */
    busy: boolean;
    /** Called to take a step out of the plan. */
    onRemove: (stepId: string) => void;
    /** Called to move a step earlier (`-1`) or later (`1`). */
    onMove: (stepId: string, offset: number) => void;
}

/** The plan as it currently reads, each step movable and removable. */
const StepList = ({ steps, chores, busy, onRemove, onMove }: StepListProps) => {
    const s = strings.routines.step;
    const p = strings.routines.plan;

    if (steps.length === 0) {
        return <p className={helperText}>{p.noSteps}</p>;
    }

    return (
        <PlainList className='flex flex-col gap-2'>
            {steps.map((step, index) => {
                const chore = chores.find(candidate => candidate.id === step.completesChore);
                return (
                    <li
                        key={step.id}
                        className={cn(
                            'flex items-start gap-2 rounded-home-lg border p-3',
                            'border-home-border-subtle bg-home-surface'
                        )}
                    >
                        <div className='flex min-w-0 flex-1 flex-col gap-1'>
                            <span className='text-home-body text-home-text-primary'>
                                <b>{s.when}</b> {step.when}
                            </span>
                            <span className='text-home-body text-home-text-primary'>
                                <b>{s.then}</b> {step.then}
                            </span>
                            {chore && (
                                <Chip tone='primary' size='sm' icon='check'>
                                    {chore.title}
                                </Chip>
                            )}
                        </div>

                        <div className='flex shrink-0 items-center gap-1'>
                            <IconButton
                                icon='chevron-left'
                                label={s.moveEarlier}
                                variant='ghost'
                                disabled={busy || index === 0}
                                onClick={() => onMove(step.id, -1)}
                            />
                            <IconButton
                                icon='chevron-right'
                                label={s.moveLater}
                                variant='ghost'
                                disabled={busy || index === steps.length - 1}
                                onClick={() => onMove(step.id, 1)}
                            />
                            <IconButton
                                icon='trash'
                                label={s.remove}
                                variant='ghost'
                                disabled={busy}
                                onClick={() => onRemove(step.id)}
                            />
                        </div>
                    </li>
                );
            })}
        </PlainList>
    );
};
