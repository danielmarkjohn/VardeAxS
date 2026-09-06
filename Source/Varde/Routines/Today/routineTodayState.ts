/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning a member's routines for today into the one step in front of her.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, so the rules that decide what a seven-year-old is looking at can be specified without a
 * server, a DOM or a clock. `RoutineTodayPage` owns the query and the two commands; `RoutineTodayView`
 * owns the markup; every decision about *which step is next* and *when a plan is finished* lives here.
 *
 * The inputs are declared STRUCTURALLY rather than as the generated `RoutineToday` /
 * `RoutineStepToday` classes, exactly as `payoutQueueState.ts` does: the read models satisfy these
 * shapes, so the page passes them straight through, while a spec can build a plain object literal
 * without instantiating a `Guid` or pulling the Arc runtime into a test process.
 *
 * ── Why "which step is next" is computed here at all ─────────────────────────────────────────────
 *
 * `StepRevelation` on the server already answers it, and hands the answer over as `isNext`,
 * `nextStepId` and the pre-joined `nextPlan`. This module answers it again for one reason, and it is
 * not a preference: `ForMember` is a SNAPSHOT query, so between the tap and the refetch the server's
 * answer is stale by exactly one step. A screen that leaves the step she just ticked sitting in front
 * of her invites a second tap on a step that is already done — the worst thing this particular screen
 * can do.
 *
 * So the derivation is applied uniformly, over the server's `isDone` with the screen's own ticks laid
 * on top, and there is exactly ONE answer on the client rather than two that disagree during the
 * window that matters. It agrees with `StepRevelation` by construction — the first step not ticked, in
 * the order the steps arrive — and the order is never recomputed here. `Anchor`'s numbering is the
 * sort order for routines and `position` is the sort order for steps; both arrive sorted, and
 * re-sorting client-side is how the two orders drift apart.
 *
 * ── What is deliberately NOT here ────────────────────────────────────────────────────────────────
 *
 * Nothing counts what was not done. There is no missed count, no adherence rate, no streak and no
 * broken-chain flag, and `MemberRoutineLog` records ticks and only ticks, so there is nothing to build
 * one from. `stepsRemaining` is phrased as what is left, never as what is behind.
 */

/** Anything a `Guid`-typed field can arrive as. Only its string form is ever used here. */
export interface Identifiable {
    /** The id in its canonical string form. */
    toString(): string;
}

/** One step of a routine, as this screen reads it. */
export interface RoutineStepLike {
    /** The step. */
    readonly stepId: Identifiable;
    /** The situation that fires it. */
    readonly when: string;
    /** The one thing that gets done. */
    readonly then: string;
    /**
     * The whole if-then sentence, ready to render.
     *
     * Joined server-side, in `StepRevelation.PlanFor`, and never re-joined here. The sentence is the
     * mechanic — a surface that renders `then` alone has quietly turned an implementation intention
     * back into the bare imperative the evidence is not about.
     */
    readonly plan: string;
    /** Whether this member ticked it today. */
    readonly isDone: boolean;
    /** Where it sits in the routine, counted from zero. */
    readonly position: number;
}

/** One routine on a member's day, as this screen reads it. */
export interface RoutineTodayLike {
    /** The routine. */
    readonly routineId: Identifiable;
    /** What it is called. */
    readonly title: string;
    /** The event in the day that starts it, as the `Anchor` enum numbers it. */
    readonly anchor: number;
    /** Whether the plan has ever been walked through out loud. */
    readonly hasBeenRehearsed: boolean;
    /**
     * Every step, in the plan's own order.
     *
     * Optional because a projection that has not caught up is a real state and must look like
     * "nothing yet" rather than a crash.
     */
    readonly steps?: readonly RoutineStepLike[];
}

/** What the screen knows that the server does not yet. All optional; all keyed on the step id. */
export interface RoutineSignals {
    /** Ticked here since the query last ran. */
    readonly ticked?: readonly string[];
    /** Put back here since the query last ran. */
    readonly unticked?: readonly string[];
    /** The step whose `CompleteStep` or `UndoStep` is in flight. */
    readonly busy?: string;
}

/** One step, resolved into everything the screen needs to draw it. */
export interface RoutineStepCard {
    /** The step id as a string — the React key, and the handle every local signal is keyed on. */
    readonly id: string;
    /** The situation that fires it. */
    readonly when: string;
    /** The one thing that gets done. */
    readonly then: string;
    /** The whole if-then sentence, exactly as the server joined it. */
    readonly plan: string;
    /** Ticked today: the server's answer with anything this screen has done since laid over it. */
    readonly isDone: boolean;
    /** The one step to put in front of her right now. */
    readonly isNext: boolean;
    /** A command for this step is in flight. */
    readonly busy: boolean;
    /** Where it sits in the plan, counted from zero. */
    readonly position: number;
}

/** One routine on the day, resolved into everything the screen needs to draw it. */
export interface RoutineCard {
    /** The routine id as a string — the React key. */
    readonly id: string;
    /** What it is called. */
    readonly title: string;
    /** The event in the day that starts it, as the `Anchor` enum numbers it. */
    readonly anchor: number;
    /** Whether the plan has ever been walked through out loud. */
    readonly hasBeenRehearsed: boolean;
    /** Every step, in the plan's own order. */
    readonly steps: readonly RoutineStepCard[];
    /** The one step to put in front of her, or `undefined` when there is none left to do. */
    readonly next: RoutineStepCard | undefined;
    /** How many steps the plan holds. */
    readonly stepCount: number;
    /** How many are ticked today. */
    readonly stepsDone: number;
    /** How many are still ahead of her. Never negative. */
    readonly stepsRemaining: number;
    /** Whether the whole chain is ticked — worth saying once, at the end. */
    readonly isFinished: boolean;
    /** Whether nothing has been written into the plan yet. */
    readonly isEmpty: boolean;
}

/** A member's whole day of routines. */
export interface RoutineDay {
    /** The routines that run today, in the order the day happens. */
    readonly routines: readonly RoutineCard[];
    /** Every routine that runs today is finished. */
    readonly isDayFinished: boolean;
    /** Nothing runs today at all. */
    readonly isDayBare: boolean;
}

/** The step id as the string every local signal is keyed on. */
export const stepIdOf = (step: RoutineStepLike): string => step.stepId.toString();

/** The routine id as the string the screen keys a card on. */
export const routineIdOf = (routine: RoutineTodayLike): string =>
    routine.routineId.toString();

/**
 * Whether a step counts as ticked right now.
 *
 * The server's `isDone` is the fact; the two signal lists are what this screen has done to it since.
 * `unticked` wins over `ticked` so that a tap and an immediate undo lands on "not done" rather than
 * on whichever list happened to be consulted first — an undo must always be the last word, because
 * that is the only thing that makes it safe to tap.
 *
 * @param step The step as the server sent it.
 * @param signals What has happened on this screen since the query last ran.
 * @returns True when the screen should draw it as ticked.
 */
export const isStepDone = (
    step: RoutineStepLike,
    signals: RoutineSignals = {},
): boolean => {
    const id = stepIdOf(step);
    if (signals.unticked?.includes(id)) return false;
    if (signals.ticked?.includes(id)) return true;
    return step.isDone;
};

/**
 * The step to put in front of her: the first one not ticked, in the plan's own order.
 *
 * Out-of-order ticking is allowed and changes nothing about this answer. The plan is a guide, not a
 * gate — an app that refused an out-of-order tap would be correcting a child for doing the right
 * things in the wrong order, and nothing here gates a later step behind an earlier one.
 *
 * @param steps The steps, in the order the server sent them. Never re-sorted.
 * @param signals What has happened on this screen since the query last ran.
 * @returns The first unticked step, or `undefined` when every step is ticked or there are none.
 */
export const nextStepOf = (
    steps: readonly RoutineStepLike[],
    signals: RoutineSignals = {},
): RoutineStepLike | undefined => steps.find((step) => !isStepDone(step, signals));

/**
 * Whether the whole chain is done.
 *
 * **An empty routine is not finished.** Telling a child she completed a plan with nothing in it is
 * the app lying to her, and a plan with no steps is a plan somebody has not written yet — which is a
 * thing to say plainly rather than to celebrate.
 *
 * @param stepCount How many steps the plan holds.
 * @param stepsDone How many are ticked.
 * @returns True only when there was something to do and all of it is done.
 */
export const isRoutineFinished = (stepCount: number, stepsDone: number): boolean =>
    stepCount > 0 && stepsDone === stepCount;

/**
 * Whether the free exit belongs on a routine card.
 *
 * It appears only after the plan is underway and before it is finished. Offering an exit on an
 * untouched morning suggests failure before anything happened; offering it after completion repeats
 * the quiet acknowledgement already on screen.
 *
 * @param routine The card whose progress is known.
 * @returns True only for a partly completed routine.
 */
export const mayFinishForNow = (
    routine: Pick<RoutineCard, 'stepsDone' | 'isFinished'>,
): boolean => routine.stepsDone > 0 && !routine.isFinished;

/**
 * Resolves one routine into the card the screen draws.
 *
 * @param routine The routine exactly as `RoutineToday.ForMember` sent it.
 * @param signals What has happened on this screen since the query last ran.
 * @returns The card, with its steps, its next step and its counts.
 */
export const buildRoutine = (
    routine: RoutineTodayLike,
    signals: RoutineSignals = {},
): RoutineCard => {
    const steps = routine.steps ?? [];
    const next = nextStepOf(steps, signals);
    const nextId = next ? stepIdOf(next) : undefined;

    const cards: RoutineStepCard[] = steps.map((step) => {
        const id = stepIdOf(step);
        return {
            id,
            when: step.when,
            then: step.then,
            plan: step.plan,
            isDone: isStepDone(step, signals),
            isNext: id === nextId,
            busy: signals.busy === id,
            position: step.position,
        };
    });

    const stepCount = cards.length;
    const stepsDone = cards.filter((step) => step.isDone).length;

    return {
        id: routineIdOf(routine),
        title: routine.title,
        anchor: routine.anchor,
        hasBeenRehearsed: routine.hasBeenRehearsed,
        steps: cards,
        next: cards.find((step) => step.isNext),
        stepCount,
        stepsDone,
        stepsRemaining: Math.max(0, stepCount - stepsDone),
        isFinished: isRoutineFinished(stepCount, stepsDone),
        isEmpty: stepCount === 0,
    };
};

/**
 * Resolves a member's whole day.
 *
 * The routines arrive in the order the day happens — anchor first, then title — and that order is
 * kept exactly as it came. Re-sorting here would put the client's idea of when the day happens
 * against the server's, and the two would drift the first time an anchor was added.
 *
 * @param routines Today's routines, straight off `RoutineToday.ForMember`.
 * @param signals What has happened on this screen since the query last ran.
 * @returns Every routine as a card, plus what the day as a whole amounts to.
 */
export const buildDay = (
    routines: readonly RoutineTodayLike[],
    signals: RoutineSignals = {},
): RoutineDay => {
    const cards = routines.map((routine) => buildRoutine(routine, signals));

    return {
        routines: cards,
        isDayFinished: cards.length > 0 && cards.every((card) => card.isFinished),
        isDayBare: cards.length === 0,
    };
};

/**
 * The step a single visible undo control puts back, or `undefined` when there is no obvious one.
 *
 * Undo has to cost nothing and say nothing, which means it has to be one tap and it has to be
 * unambiguous about *what* it takes back. That is only true of the step immediately before the next
 * one: since "next" is the first step not ticked, everything before it is ticked, and the one
 * directly in front of it is the step she has just come off.
 *
 * Two cases deliberately answer `undefined` rather than guessing:
 *
 *   • **Nothing done yet** — the next step is the first step, so there is nothing behind it.
 *   • **Ticked out of order** — step three done while step one is still open leaves the next step at
 *     one, with nothing ticked in front of it. Undoing "the last thing" would then mean step three,
 *     which is not the step the control is sitting under, and a control that takes back something
 *     other than what it appears to is worse than no control. The whole plan is one tap away and
 *     every ticked row in it can be put back individually, so nothing is unreachable.
 *
 * A finished routine has no next step at all, and there the answer is the last step in the plan.
 *
 * @param card The routine as `buildRoutine` resolved it.
 * @returns The step to put back, or `undefined`.
 */
export const undoTargetOf = (card: RoutineCard): RoutineStepCard | undefined => {
    if (card.steps.length === 0) return undefined;

    const nextIndex = card.steps.findIndex((step) => step.isNext);
    if (nextIndex === -1) {
        const last = card.steps[card.steps.length - 1];
        return last.isDone ? last : undefined;
    }

    if (nextIndex === 0) return undefined;

    const previous = card.steps[nextIndex - 1];
    return previous.isDone ? previous : undefined;
};

/** What the routine screen draws instead of the day, when it cannot draw the day yet. */
export type RoutineDayGate =
    /** Her day is in hand, or enough of it to be worth standing in front of. */
    | 'day'
    /** Nothing has arrived yet, and recently enough to be worth waiting for. */
    | 'waiting'
    /** Nothing is coming, and there is nothing on screen to keep. Say so, and offer the way back. */
    | 'noAnswer';

/** What the routine page knows at the moment it decides. */
export interface RoutineDayGateSignals {
    /** Whether the day query has ever come back for this member. */
    readonly hasAnswered: boolean;
    /** Whether anything is drawn at all — a previous answer the screen is still holding. */
    readonly hasRoutines: boolean;
    /** Whether what the screen is short of is still plausibly on its way. */
    readonly unreachable: boolean;
}

/**
 * Whether to draw the day, keep waiting, or say the house is not answering.
 *
 * The routine runner's `boardGate`, and it is the same ruling from `Chores/Board/boardState`: *a
 * screen that is briefly wrong is recoverable; a screen that never arrives is not.* What differs is
 * that this page has only one query, so the interesting distinction is not which answer is missing
 * but whether anything is on screen to keep.
 *
 * ⚠ **A failed refresh keeps the day.** Arc leaves `isPerforming` stuck true on a transport failure
 * (`queryReachState.ts`), and its `perform` closure keeps the previous rows while it does — so a
 * refetch that dies after a tick leaves a real, if stale, plan in front of her. Blanking a hallway
 * she is standing in, to tell her about a network, is the wrong trade: the plan is still the best
 * guide the house has, and `NoAnswerNotice` says the rest above it.
 *
 * ⚠ **`'waiting'` must never be reachable for ever.** That is the whole defect being closed here, and
 * the only thing between it and a permanent spinner is that `unreachable` eventually goes true on its
 * own. Any condition added to this function has to be one a deadline can end.
 *
 * @param signals What the page knows.
 * @returns Which of the three screens to draw.
 */
export const routineDayGate = (signals: RoutineDayGateSignals): RoutineDayGate => {
    if (signals.hasAnswered || signals.hasRoutines) return 'day';

    return signals.unreachable ? 'noAnswer' : 'waiting';
};

/**
 * Whether the screen is allowed to say that nothing runs today.
 *
 * ⚠ **An unanswered query and a genuinely quiet day are the same empty array**, which is the defect
 * the chore board was caught making in a browser: `RoutineToday.ForMember`'s generated default value
 * is `[]`, so a query in flight, a query that failed at the transport, and a Sunday with no routines
 * hand this screen exactly the same thing. Left alone it reads that silence as a fact and tells a
 * seven-year-old standing in a hallway that she has nothing to do this morning — not a spinner she
 * can see is wrong, but a plain sentence she has no way to doubt.
 *
 * `hasAnswered` is the whole guard, and `isPerforming` having gone false at least once is the only
 * evidence anywhere that a real answer arrived. It is `mayClaimNothingToday`'s rule for this screen,
 * which is `weeklyCeilingState`'s refusal to report an unanswered query as a zero, one more time.
 *
 * @param isDayBare Whether `buildDay` found no routines.
 * @param hasAnswered Whether the query has come back for this member at least once.
 * @returns Whether to draw the "nothing runs today" state.
 */
export const mayClaimDayIsBare = (isDayBare: boolean, hasAnswered: boolean): boolean =>
    isDayBare && hasAnswered;

/** Adds a step id to one of the signal lists without duplicating it. */
export const including = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).includes(id) ? [...(ids ?? [])] : [...(ids ?? []), id];

/** Removes a step id from one of the signal lists. */
export const excluding = (ids: readonly string[] | undefined, id: string): string[] =>
    (ids ?? []).filter((candidate) => candidate !== id);
