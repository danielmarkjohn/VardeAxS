import {
    Button,
    Card,
    Chip,
    cn,
    EmptyState,
    errorText,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    ProgressDots,
    TickRow,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import {
    PeriodBanner,
    usePeriodBanner,
} from '../../Household/Periods/Today/PeriodBanner';
import { anchorKey } from '../anchorState';
import type { RoutineCard, RoutineStepCard } from './routineTodayState';
import { mayFinishForNow, undoTargetOf } from './routineTodayState';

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
    /** Closes a routine already underway for the rest of today. */
    onSetAside: (routine: RoutineCard) => void;
    /** The routine whose free exit is in flight. */
    settingAside?: string;
    /**
     * Called when the plan has just been walked through out loud.
     *
     * ⚠ **On this screen and not only on the parent's, which is the disagreement being settled.**
     * `Routines/Rehearsal` is `[Roles(Child, Parent, Administrator)]` and `RehearseValidator` admits
     * `session.Is(routine.BelongsTo) || session.IsParent` — so the owner of the plan may record it
     * about her own plan, deliberately. The only control was on `/parent/routineplans`, which she
     * cannot open, and the audit flagged the two as disagreeing without saying which was wrong.
     *
     * The `roles` array is right and the screen was incomplete. `Rehearsal.cs` says the rehearser is
     * *"the routine's owner rather than whoever is holding the tablet"* and that *"a parent tapping
     * through it beside the child is the expected case — that is what rehearsing IS here."* Both
     * sentences describe two people at one screen, and this is the screen they are both at. The
     * parent's control stays where it is: the setup screen offering it right after the steps are
     * written is the other half of the same act.
     */
    onRehearse: (routine: RoutineCard) => void;
    /** The routine whose `Rehearse` is in flight, or nothing. */
    rehearsing?: string;
    /** A command that came back refused, in the words the server used. */
    error?: string;
    /**
     * The day query stopped answering, so what is drawn is the last thing the house said.
     *
     * ⚠ **Beside the plan and never instead of it.** By the time this is true there are routines on
     * screen — the page draws its own whole-screen refusal when there are none — and blanking a
     * hallway a child is standing in, to tell her about a network, throws away the best guide the
     * house still has. The notice says the rest.
     */
    hasNoAnswer?: boolean;
    /** Asks the house for the day again. */
    onTryAgain?: () => void;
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
    onRehearse,
    rehearsing,
    onSetAside,
    settingAside,
    error,
    hasNoAnswer = false,
    onTryAgain,
}: RoutineTodayViewProps) => {
    const kiosk = surface === 'kiosk';
    const t = strings.routines.today;

    /*
     * ── Why the day is short, when it is short for a reason ──────────────────────────────────────
     *
     * `StepRevelation.ForDay` already honours the household's periods, and it does so silently: a
     * step anchored *etter skolen* simply is not in the list during a holiday, and on a day the
     * household is away the whole day comes back bare. Neither leaves anything on the wire saying
     * why, so without this the child gets a screen that is missing the part of her day she was
     * expecting and no way to tell that from the app having lost it.
     *
     * ⚠ Unlike the chore board, **both** kinds reach here. A holiday at home is precisely the case
     * where *etter skolen* stops happening and everything else carries on — a holiday morning still
     * has a «når jeg våkner» — so the day is genuinely different and genuinely still has things in
     * it. Which sentence goes with which is `periodBannerState`'s, where it is specced.
     */
    const period = usePeriodBanner('routines');

    /*
     * No `PageShell` here: `HouseShell` already draws one around every route under `/house`, and a
     * second would nest two padded, max-width columns inside each other. What the surface still
     * decides is control SIZE — `kiosk` targets are for arm's length, not for a bigger layout.
     */
    return (
        <>
            {/*
             * `md` on the wall tablet, and it is still not inverted by mistake — but the reason is
             * no longer the one that was written here.
             *
             * The old reason was that `PageHeader size='kiosk'` set the h1 in `--text-home-hero` at
             * 90 px, the same size as the sentence below it. That stopped being true when `kiosk`
             * became `display-l`. The live reason is the fold. Measured at 1280x800 with the
             * sentence at 75 px, the household nav takes two rows and *Ferdig* — the only control
             * on this screen — lands at y 679–789. Stepping this heading from `md` to `lg` costs
             * 12 px and moves the button to y 691–801, cut by the bottom edge of the viewport.
             * Losing the primary control to gain a larger word "next" is the wrong trade twice
             * over.
             *
             * So the ordering stands on its own measurement: the heading is chrome and gives way to
             * the sentence a child has to act on. `md` is 45 px at the kiosk root — still larger
             * than the 36 px the phone draws, and the step name is the only thing about this that
             * reads backwards.
             */}
            <PageHeader title={t.title} size={kiosk ? 'md' : 'lg'} />

            {/* Above the plan, because it changes how everything under it should be read: the steps
                are real and they are no longer being kept up to date. `role='status'` inside the
                notice, not `alert` — a LAN that dropped is not an emergency and must not interrupt
                a child mid-routine to say so. */}
            {hasNoAnswer && (
                <NoAnswerNotice
                    message={strings.common.noAnswer.child.line}
                    stale
                    onTryAgain={onTryAgain}
                    size={kiosk ? 'kiosk' : 'child'}
                />
            )}

            {/* `role='alert'`, the same shape every other refusal in the app takes — see
                `Components/Field`. Without it a refused tick is announced to nobody: the sentence
                appears above a step that visibly did not move, which is the one combination a
                screen-reader member cannot tell apart from the app having done nothing at all. */}
            {error && (
                <p role='alert' className={errorText}>
                    {error}
                </p>
            )}

            {/* Large where it is the whole screen, small where the rest of the day is still under
                it. On a bare day it stands in for the ordinary empty state rather than sitting
                above it — two explanations for one empty screen is worse than either, and "no
                routines run today" would be the wrong half of the truth. */}
            {period && (
                <PeriodBanner
                    banner={period}
                    surface='routines'
                    size={isDayBare ? 'lg' : 'sm'}
                />
            )}

            {isDayBare && !period && (
                <EmptyState
                    icon='repeat'
                    title={t.empty}
                    description={t.emptyDescription}
                    size='lg'
                />
            )}

            {!isDayBare && (
                <div className='flex flex-col gap-5'>
                    {/*
                     * Once the whole day is done it is said once, here, and each card stops saying
                     * it for itself. Two acknowledgements for one event is how a screen starts
                     * cheering, and cheering teaches that the tap was the achievement.
                     */}
                    {isDayFinished && (
                        <EmptyState
                            icon='check-circle'
                            title={t.dayFinished}
                            tone='celebrate'
                        />
                    )}

                    {routines.map((routine) => (
                        <RoutineCardView
                            key={routine.id}
                            routine={routine}
                            kiosk={kiosk}
                            dayIsFinished={isDayFinished}
                            planIsOpen={openPlans.includes(routine.id)}
                            onComplete={onComplete}
                            onUndo={onUndo}
                            onTogglePlan={onTogglePlan}
                            onRehearse={onRehearse}
                            rehearsing={rehearsing}
                            onSetAside={onSetAside}
                            settingAside={settingAside}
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
    /** Called when the plan has just been walked through out loud. */
    onRehearse: (routine: RoutineCard) => void;
    /** The routine whose `Rehearse` is in flight, or nothing. */
    rehearsing?: string;
    /** Closes this routine for the rest of today. */
    onSetAside: (routine: RoutineCard) => void;
    /** The routine whose free exit is in flight. */
    settingAside?: string;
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
    onRehearse,
    rehearsing,
    onSetAside,
    settingAside,
}: RoutineCardViewProps) => {
    const t = strings.routines.today;
    const r = strings.routines.rehearsal;
    const key = anchorKey(routine.anchor);
    const undoTarget = undoTargetOf(routine);
    const next = routine.next;

    /* Any control a child touches is `child` at the smallest, `kiosk` at arm's length. */
    const controlSize = kiosk ? 'kiosk' : 'child';
    const anyStepBusy =
        routine.steps.some((step) => step.busy) || settingAside === routine.id;

    /*
     * The tick and the undo are built here and placed differently on the two surfaces — the phone
     * stacks them, the wall tablet sets them side by side. See the row below for why.
     *
     * `block` is what makes a stacked button fill its column, and it is exactly what must NOT be
     * set once the two share a row, so the two props move together: `block` on the phone, `flex-1`
     * on the kiosk. Neither changes `size`, so no tap target is smaller on either surface.
     */
    const tick = !routine.isFinished && next && (
        <Button
            variant='primary'
            size={controlSize}
            iconLeft='check'
            block={!kiosk}
            className={cn(kiosk && 'flex-1')}
            loading={next.busy}
            disabled={anyStepBusy}
            onClick={() => onComplete(routine, next)}
        >
            {t.stepDone}
        </Button>
    );

    /*
     * Undo is a first-class visible control, at the same target size as the tick and with a label
     * rather than an icon alone. It leaves no trace afterwards — no "was undone" mark, no
     * correction row, nothing — because a trace is a record of a mistake and this app does not keep
     * those about children.
     */
    const putBack = undoTarget && (
        <Button
            variant='secondary'
            size={controlSize}
            iconLeft='undo'
            block={!kiosk}
            className={cn(kiosk && 'flex-1')}
            loading={undoTarget.busy}
            disabled={anyStepBusy}
            onClick={() => onUndo(routine, undoTarget)}
        >
            {t.undo}
        </Button>
    );

    return (
        <Card padding={kiosk ? 'lg' : 'md'} className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center gap-3'>
                <h2
                    className={cn(
                        'font-bold text-home-text-primary',
                        kiosk ? 'text-home-title-l' : 'text-home-title-m',
                    )}
                >
                    {routine.title}
                </h2>
                {key && (
                    <Chip tone='neutral' icon='anchor'>
                        {strings.routines.anchor[key].name}
                    </Chip>
                )}
            </div>

            {routine.isEmpty ? (
                <p className='text-home-body-l text-home-text-secondary'>{t.noSteps}</p>
            ) : (
                <>
                    <PlanProgress routine={routine} />

                    {routine.isFinished
                        ? !dayIsFinished && (
                              <EmptyState
                                  icon='check-circle'
                                  title={t.finished}
                                  tone='celebrate'
                                  size='sm'
                              />
                          )
                        : next && (
                              <div className='flex flex-col gap-3'>
                                  <span className='text-home-body-s font-semibold tracking-wide text-home-text-tertiary uppercase'>
                                      {t.next}
                                  </span>
                                  {/*
                                   * The whole if-then sentence, exactly as `StepRevelation.PlanFor`
                                   * joined it. Never re-joined here: a surface that renders the *så*
                                   * alone has turned an implementation intention back into the bare
                                   * imperative the evidence is not about.
                                   *
                                   * ── Why the wall tablet is `display-l` and NOT `hero` ───────────
                                   *
                                   * `hero` was tried and it cut this sentence in half. It is a
                                   * numeral token — `tokens.css` scopes it by name to *"kiosk level
                                   * number, kiosk clock"* — and it carries `line-height: 1` with
                                   * `-0.03em` tracking, which is right for one glyph run and wrong
                                   * for anything that wraps: each line's ink box came to 106 px
                                   * inside a 90 px line box, so consecutive lines physically
                                   * overlapped. That is a property of the token, not of the column,
                                   * and it has not changed.
                                   *
                                   * What has changed is the column. This sat at `display` because
                                   * the household shell handed the wall tablet the phone's 38 rem —
                                   * 760 px, leaving 688 px inside this card, which is 7.6 em per line
                                   * at 90 px and four lines of sentence. `houseShellVariantFor` maps
                                   * the kiosk surface to `'wall'` now and `PageShell` gives that
                                   * 100 %, so the measure is 1180 px less the gutters. This comment
                                   * named its own release condition — *"if the kiosk surface ever
                                   * gets a content width of its own, this can go back up the
                                   * scale"* — and this is it.
                                   *
                                   * `display-l` is 75 px at the kiosk root with `line-height: 1.2`,
                                   * and `tokens.css` describes it in as many words as *"any sentence
                                   * a wall tablet has to carry across the room"*. Measured at
                                   * 1280x800 it is the same two lines the 60 px version took, 48 px
                                   * taller in total, and a quarter larger to a child standing at the
                                   * other end of the kitchen. The phone is untouched.
                                   */}
                                  <p
                                      className={cn(
                                          'font-semibold text-home-text-primary',
                                          kiosk
                                              ? 'text-home-display-l'
                                              : 'text-home-title-l',
                                      )}
                                  >
                                      {next.plan}
                                  </p>
                                  {/* On the phone the tick stays here, tight under the sentence. */}
                                  {!kiosk && tick}
                              </div>
                          )}

                    {/*
                     * ── One row on the wall tablet, a stack on the phone ────────────────────────
                     *
                     * The phone keeps the shape this screen was designed with: undo directly under
                     * the tick, both full width. The kiosk cannot afford it. Two stacked 110 px
                     * targets plus their gap is 240 px of a board that has roughly 445 px left
                     * under the household nav, and undo — the control that makes tapping safe —
                     * was the thing that fell off the bottom.
                     *
                     * Side by side it is `Button`'s own rule that density is bought with layout and
                     * never with target size: each button still carries `size='kiosk'`, so the
                     * 110 px minimum is untouched, and the narrower of the two is 256 px wide. The
                     * kiosk has 688 px of width the phone does not, and this is what it is for.
                     */}
                    {kiosk
                        ? (tick || putBack) && (
                              <div className='flex flex-row gap-4'>
                                  {tick}
                                  {putBack}
                              </div>
                          )
                        : putBack}

                    {mayFinishForNow(routine) && (
                        <Button
                            variant='secondary'
                            size={controlSize}
                            iconLeft='check-circle'
                            block={!kiosk}
                            loading={settingAside === routine.id}
                            disabled={anyStepBusy}
                            onClick={() => onSetAside(routine)}
                        >
                            {t.finishForNow}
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
                     * Named, because this is the one list on the screen whose LENGTH is the
                     * information — how many steps are left in the plan. `PlainList` restores the
                     * list semantics that removing the marker takes away in WebKit.
                     */}
                    {planIsOpen && (
                        <PlainList
                            className='flex flex-col gap-2'
                            ariaLabel={t.wholePlanLabel}
                        >
                            {routine.steps.map((step) => (
                                <li key={step.id}>
                                    {/*
                                     * `wrap`, because a step is a når/så sentence and half of one
                                     * is a different instruction rather than a shorter one. It is
                                     * the primitive's own prop now; this used to be a
                                     * `whitespace-normal` span wrapped around the label, which
                                     * could not reach the `overflow-hidden` that `truncate` also
                                     * sets.
                                     */}
                                    <TickRow
                                        size='child'
                                        wrap
                                        ticked={step.isDone}
                                        disabled={anyStepBusy}
                                        ariaLabel={`${step.plan} ${stepStateOf(step)}`}
                                        label={step.plan}
                                        onToggle={(ticked) =>
                                            ticked
                                                ? onComplete(routine, step)
                                                : onUndo(routine, step)
                                        }
                                    />
                                </li>
                            ))}
                        </PlainList>
                    )}

                    {/*
                     * Walking the plan through out loud, offered where the plan is.
                     *
                     * ⚠ **Inside the disclosure on purpose.** Rehearsing means reading the whole
                     * chain aloud once, so the control belongs at the end of the whole chain — the
                     * order is open it, say it, then record it. Drawn on the collapsed card it would
                     * be a fourth control on a child's densest screen, offering an act she cannot
                     * perform from what is in front of her.
                     *
                     * ⚠ **Offered once and then gone, never a nag.** `Routine.HasBeenRehearsed` is a
                     * threshold rather than a counter — `Rehearsal.cs` says a count *"invites a
                     * screen that asks for more"* — so once it is true this stops asking and says so
                     * quietly instead. An unrehearsed plan is not drawn as broken, missing or late:
                     * the wording states what has not happened yet and stops, which is the whole
                     * register `ROUTINES.md` §2 sets for this fact.
                     *
                     * Not offered on an empty plan, because `RehearseValidator` refuses one and there
                     * is nothing to read aloud. That is the server's rule; this only declines to
                     * offer a button whose single outcome is a refusal.
                     */}
                    {planIsOpen &&
                        !routine.isEmpty &&
                        (routine.hasBeenRehearsed ? (
                            <p className='text-home-body-s text-home-text-tertiary'>
                                {r.done}
                            </p>
                        ) : (
                            <div className='flex flex-col gap-1'>
                                <Button
                                    variant='secondary'
                                    size={controlSize}
                                    iconLeft='repeat'
                                    loading={rehearsing === routine.id}
                                    onClick={() => onRehearse(routine)}
                                >
                                    {r.action}
                                </Button>
                                <p className='text-home-body-s text-home-text-tertiary'>
                                    {r.why}
                                </p>
                            </div>
                        ))}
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
            <ProgressDots
                dots={routine.steps.map((step) => ({
                    key: step.id,
                    done: step.isDone,
                    next: step.isNext,
                }))}
            />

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
