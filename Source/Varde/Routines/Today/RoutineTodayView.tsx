import {
    Button,
    Card,
    Chip,
    cn,
    EmptyState,
    errorText,
    Icon,
    PageHeader,
    TickRow,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { anchorKey } from '../anchorState';
import type { RoutineCard, RoutineStepCard } from './routineTodayState';
import { undoTargetOf } from './routineTodayState';

/** Props for {@link RoutineTodayView}. */
export interface RoutineTodayViewProps {
    /** Today's routines, already resolved into cards by `buildDay`. */
    routines: readonly RoutineCard[];
    /** Nothing runs today at all. */
    isDayBare: boolean;
    /** Every routine that runs today is finished. */
    isDayFinished: boolean;
    /** Which surface this is being drawn on. Only the sizes differ; the layout does not. */
    surface: SurfaceMode;
    /** The routines whose whole plan is currently open, keyed by routine id. */
    openPlans: readonly string[];
    /** Called when a step is ticked. */
    onComplete: (routine: RoutineCard, step: RoutineStepCard) => void;
    /** Called when a step is put back. */
    onUndo: (routine: RoutineCard, step: RoutineStepCard) => void;
    /** Called when the whole plan is opened or closed on one routine. */
    onTogglePlan: (routineId: string) => void;
    /** A command that came back refused, in the words the server used. */
    error?: string;
}

/**
 * The routine runner — the surface a child actually meets.
 *
 * Presentational and total: everything it draws is a function of its props, so the whole screen can
 * be reasoned about without a server or a command. `RoutineTodayPage` owns the query and the two
 * commands; `routineTodayState` decides which step is next and when a plan is finished.
 *
 * ── One step, large ──────────────────────────────────────────────────────────────────────────────
 *
 * `RoutineToday` is shaped so that rendering ONE step is the easy thing and rendering the wall takes
 * extra work, and this screen takes that shape at its word. A seven-year-old holds two or three
 * items in working memory; a twelve-item list is a demand rather than a plan, and the usual result
 * is that she reads none of it and asks an adult what to do — the exact dependency the routine was
 * written to remove.
 *
 * But the plan is a guide, not a gate. "The whole plan" is one labelled tap away, every step in it
 * can be ticked in any order, and nothing is hidden behind anything else. A wizard with a mandatory
 * Next button is the thing both design documents refuse; a way to see the rest is not.
 *
 * ── What this screen must never grow ─────────────────────────────────────────────────────────────
 *
 * No countdown, no clock, no timer of any kind — a routine hangs off an event in the day precisely
 * because "08:00" is a number a child can recite and cannot act on. Nothing counts what was not
 * done: no missed steps, no adherence, no streak, and nothing red. Nothing cheers a single tap; the
 * one quiet acknowledgement comes at the end of the whole chain. And undo is a first-class visible
 * control, because an app that cannot take a tap back teaches that taps are dangerous, and a child
 * who is careful about tapping stops using the plan.
 */
export const RoutineTodayView = ({
    routines,
    isDayBare,
    isDayFinished,
    surface,
    openPlans,
    onComplete,
    onUndo,
    onTogglePlan,
    error,
}: RoutineTodayViewProps) => {
    const kiosk = surface === 'kiosk';
    const t = strings.routines.today;

    /*
     * No `PageShell` here: `HouseShell` already draws one around every route under `/house`, and a
     * second would nest two padded, max-width columns inside each other. What the surface still
     * decides is control SIZE — `kiosk` targets are for arm's length, not for a bigger layout.
     */
    return (
        <>
            <PageHeader title={t.title} size={kiosk ? 'kiosk' : 'lg'} />

            {error && <p className={errorText}>{error}</p>}

            {isDayBare ? (
                <EmptyState
                    icon='repeat'
                    title={t.empty}
                    description={t.emptyDescription}
                    size='lg'
                />
            ) : (
                <div className='flex flex-col gap-5'>
                    {/*
                     * Once the whole day is done it is said once, here, and each card stops saying
                     * it for itself. Two acknowledgements for one event is how a screen starts
                     * cheering, and cheering teaches that the tap was the achievement.
                     */}
                    {isDayFinished && (
                        <EmptyState icon='check-circle' title={t.dayFinished} tone='celebrate' />
                    )}

                    {routines.map(routine => (
                        <RoutineCardView
                            key={routine.id}
                            routine={routine}
                            kiosk={kiosk}
                            dayIsFinished={isDayFinished}
                            planIsOpen={openPlans.includes(routine.id)}
                            onComplete={onComplete}
                            onUndo={onUndo}
                            onTogglePlan={onTogglePlan}
                        />
                    ))}
                </div>
            )}
        </>
    );
};

/** Props for {@link RoutineCardView}. */
interface RoutineCardViewProps {
    /** The routine to draw. */
    routine: RoutineCard;
    /** Whether this is the wall tablet rather than a phone. */
    kiosk: boolean;
    /** Every routine on the day is finished, so the day says so and this card does not repeat it. */
    dayIsFinished: boolean;
    /** Whether the whole plan is open on this routine. */
    planIsOpen: boolean;
    /** Called when a step is ticked. */
    onComplete: (routine: RoutineCard, step: RoutineStepCard) => void;
    /** Called when a step is put back. */
    onUndo: (routine: RoutineCard, step: RoutineStepCard) => void;
    /** Called when the whole plan is opened or closed. */
    onTogglePlan: (routineId: string) => void;
}

/** One routine on the day: its name, the one step in front of her, and a way to see the rest. */
const RoutineCardView = ({
    routine,
    kiosk,
    dayIsFinished,
    planIsOpen,
    onComplete,
    onUndo,
    onTogglePlan,
}: RoutineCardViewProps) => {
    const t = strings.routines.today;
    const key = anchorKey(routine.anchor);
    const undoTarget = undoTargetOf(routine);
    const next = routine.next;

    /* Any control a child touches is `child` at the smallest, `kiosk` at arm's length. */
    const controlSize = kiosk ? 'kiosk' : 'child';
    const anyStepBusy = routine.steps.some(step => step.busy);

    return (
        <Card padding={kiosk ? 'lg' : 'md'} className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center gap-3'>
                <h2
                    className={cn(
                        'font-bold text-home-text-primary',
                        kiosk ? 'text-home-title-l' : 'text-home-title-m'
                    )}
                >
                    {routine.title}
                </h2>
                {key && <Chip tone='neutral'>{strings.routines.anchor[key].name}</Chip>}
            </div>

            {routine.isEmpty ? (
                <p className='text-home-body-l text-home-text-secondary'>{t.noSteps}</p>
            ) : (
                <>
                    <PlanProgress routine={routine} />

                    {routine.isFinished ? (
                        !dayIsFinished && (
                            <EmptyState
                                icon='check-circle'
                                title={t.finished}
                                tone='celebrate'
                                size='sm'
                            />
                        )
                    ) : (
                        next && (
                            <div className='flex flex-col gap-3'>
                                <span className='text-home-body-s font-semibold uppercase tracking-wide text-home-text-tertiary'>
                                    {t.next}
                                </span>
                                {/*
                                 * The whole if-then sentence, exactly as `StepRevelation.PlanFor`
                                 * joined it. Never re-joined here: a surface that renders the *så*
                                 * alone has turned an implementation intention back into the bare
                                 * imperative the evidence is not about.
                                 */}
                                <p
                                    className={cn(
                                        'font-semibold text-home-text-primary',
                                        kiosk ? 'text-home-hero' : 'text-home-title-l'
                                    )}
                                >
                                    {next.plan}
                                </p>
                                <Button
                                    variant='primary'
                                    size={controlSize}
                                    iconLeft='check'
                                    block
                                    loading={next.busy}
                                    disabled={anyStepBusy}
                                    onClick={() => onComplete(routine, next)}
                                >
                                    {t.stepDone}
                                </Button>
                            </div>
                        )
                    )}

                    {/*
                     * Undo sits directly under the tick, at the same target size and with a label
                     * rather than an icon alone. It leaves no trace afterwards — no "was undone"
                     * mark, no correction row, nothing — because a trace is a record of a mistake
                     * and this app does not keep those about children.
                     */}
                    {undoTarget && (
                        <Button
                            variant='secondary'
                            size={controlSize}
                            iconLeft='undo'
                            block
                            loading={undoTarget.busy}
                            disabled={anyStepBusy}
                            onClick={() => onUndo(routine, undoTarget)}
                        >
                            {t.undo}
                        </Button>
                    )}

                    <Button
                        variant='ghost'
                        size={kiosk ? 'child' : 'md'}
                        iconLeft='list'
                        onClick={() => onTogglePlan(routine.id)}
                        aria-expanded={planIsOpen}
                    >
                        {planIsOpen ? t.showOneStep : t.showWholePlan}
                    </Button>

                    {/*
                     * `role='list'` beside `list-none`: removing the marker also removes the list
                     * semantics in WebKit, and this is the one list on the screen whose length is
                     * the information.
                     */}
                    {planIsOpen && (
                        <ul
                            role='list'
                            className='flex list-none flex-col gap-2'
                            aria-label={t.wholePlanLabel}
                        >
                            {routine.steps.map(step => (
                                <li key={step.id}>
                                    <TickRow
                                        size='child'
                                        ticked={step.isDone}
                                        disabled={anyStepBusy}
                                        ariaLabel={`${step.plan} ${stepStateOf(step)}`}
                                        label={
                                            /*
                                             * `TickRow` truncates its label to one line, which
                                             * would cut a når/så sentence in half. Wrapping is
                                             * restored here rather than in the primitive, which is
                                             * shared with the shopping list.
                                             */
                                            <span className='block whitespace-normal'>
                                                {step.plan}
                                            </span>
                                        }
                                        onToggle={ticked =>
                                            ticked ? onComplete(routine, step) : onUndo(routine, step)
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}
        </Card>
    );
};

/** What a step's state is called out loud. */
const stepStateOf = (step: RoutineStepCard): string => {
    const t = strings.routines.today;
    if (step.isDone) return t.stepDone;
    return step.isNext ? t.stepNext : t.stepNotDone;
};

/** Props for {@link PlanProgress}. */
interface PlanProgressProps {
    /** The routine whose progress to draw. */
    routine: RoutineCard;
}

/**
 * How far the plan has come: one mark per step, plus what is left in words.
 *
 * Dots rather than a fraction, and the reason is not decoration. `2/5` is a completion rate, and a
 * completion rate put in front of a seven-year-old is a score she got on a Friday. The marks are
 * shape-coded — a filled tick for done, an open ring for not — so removing all colour leaves the row
 * still readable, and they are hidden from assistive technology because the sentence beside them
 * says the same thing better.
 *
 * The count is phrased as what is LEFT, never as what is behind. There is no missed count anywhere
 * in this module and nothing in the model to build one from.
 */
const PlanProgress = ({ routine }: PlanProgressProps) => {
    const t = strings.routines.today;

    return (
        <div className='flex flex-wrap items-center gap-3'>
            <div className='flex items-center gap-1.5' aria-hidden='true'>
                {routine.steps.map(step => (
                    <Icon
                        key={step.id}
                        name={step.isDone ? 'check-circle' : 'circle'}
                        size={20}
                        strokeWidth={step.isNext ? 2.6 : 2}
                        className={
                            step.isDone
                                ? 'text-home-done-fill'
                                : step.isNext
                                  ? 'text-home-primary-600'
                                  : 'text-home-border-strong'
                        }
                    />
                ))}
            </div>

            {!routine.isFinished && (
                <span className='home-tnum text-home-body-s text-home-text-secondary'>
                    {routine.stepsRemaining === 1
                        ? t.oneRemaining
                        : format(t.remaining, { count: routine.stepsRemaining })}
                </span>
            )}
        </div>
    );
};
