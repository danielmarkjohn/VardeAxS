/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning the household's routine catalogue into the list a parent edits.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, with structural inputs, for the same reasons `routineTodayState` is: the read models satisfy
 * these shapes, so the page passes them straight through, and a spec can build a plain object without
 * a `Guid` or an Arc runtime.
 *
 * Three decisions live here and nowhere else, and each one is a place a view would get it wrong:
 *
 *   • **Ordering.** Grouped by member, then by the `Anchor` enum's own numbering, then by title. That
 *     is exactly what `StepRevelation.ForDay` does on the server, so the catalogue reads in the order
 *     the day actually happens rather than in whatever order Mongo handed the documents over.
 *   • **Step order.** `Routine.steps` carries no promise about order — the read model's own summary
 *     says so — so `position` is applied here, mirroring `Routine.OrderedSteps()`. A view that
 *     rendered `routine.steps` straight would show a plan whose sentences are in the wrong sequence,
 *     which is the one thing a plan cannot survive.
 *   • **The weekday mask.** `Routine.days` arrives as a NUMBER, not the `Weekdays` enum — see
 *     `anchorState` for why — and the bit test belongs here rather than in a component.
 */

import { runsOnDate } from '../anchorState';

/** Anything a `Guid`-typed field can arrive as. Only its string form is used here. */
export interface Identifiable {
    /** The id in its canonical string form. */
    toString(): string;
}

/** One step of a routine, as the catalogue reads it. */
export interface RoutineStepLike {
    /** Identifies the step within the routine. */
    readonly stepId: Identifiable;
    /** The situation that fires the step. */
    readonly when: string;
    /** The one thing that gets done. */
    readonly then: string;
    /** The chore this step also completes, or the unset sentinel. */
    readonly completesChore: Identifiable;
    /** Where the step sits in the routine, counted from zero. */
    readonly position: number;
}

/** One routine the household has written, as the catalogue reads it. */
export interface RoutineLike {
    /** The routine's id. */
    readonly id: Identifiable;
    /** What the routine is called. */
    readonly title: string;
    /** The event in the day that starts it, as the `Anchor` enum numbers it. */
    readonly anchor: number;
    /** The member whose routine it is. */
    readonly belongsTo: Identifiable;
    /** The days it runs on, as a weekday bit mask. */
    readonly days: number;
    /** The steps it holds, in no guaranteed order. */
    readonly steps?: readonly RoutineStepLike[];
    /** Whether the plan has ever been walked through out loud. */
    readonly hasBeenRehearsed: boolean;
    /** Whether the routine has been taken out of the day. */
    readonly isRetired: boolean;
}

/** One member of the household, as the catalogue reads them. */
export interface MemberLike {
    /** The member's id. */
    readonly id: Identifiable;
    /** What the member is shown as. */
    readonly name: string;
    /** The picture the member signs in by. */
    readonly avatar?: string;
}

/** One step of a routine, resolved for the editor. */
export interface RoutinePlanStep {
    /** The step id as a string — the React key and what `ReorderSteps` is built from. */
    readonly id: string;
    /** The situation that fires it. */
    readonly when: string;
    /** The one thing that gets done. */
    readonly then: string;
    /** The chore it also ticks, as a string, or the unset sentinel's string form. */
    readonly completesChore: string;
    /** Where it sits in the plan, counted from zero. */
    readonly position: number;
}

/** One routine, resolved for the catalogue. */
export interface RoutinePlan {
    /** The routine id as a string — the React key and what every command is keyed on. */
    readonly id: string;
    /** What it is called. */
    readonly title: string;
    /** The event in the day that starts it. */
    readonly anchor: number;
    /** The member it belongs to, as a string. */
    readonly belongsTo: string;
    /** The days it runs on, as the weekday bit mask. */
    readonly days: number;
    /** The steps, in the plan's order. */
    readonly steps: readonly RoutinePlanStep[];
    /** Whether the plan has ever been walked through out loud. */
    readonly hasBeenRehearsed: boolean;
    /** Whether it has been taken out of the day. */
    readonly isRetired: boolean;
    /** Whether its day mask includes the day being looked at. A fact, never a status. */
    readonly runsToday: boolean;
}

/** One member and the routines written for them. */
export interface MemberRoutines {
    /** The member id as a string, or the empty string for routines belonging to nobody known. */
    readonly memberId: string;
    /** What the member is shown as, or `undefined` when nobody in the household matches. */
    readonly name: string | undefined;
    /** The picture the member signs in by, when there is one. */
    readonly avatar: string | undefined;
    /** Their routines, live ones first, each group in the order the day happens. */
    readonly routines: readonly RoutinePlan[];
}

/** What the catalogue is being asked for. */
export interface CatalogOptions {
    /** The day the `runsToday` flag is answered against. */
    readonly today: Date;
    /** Whether routines taken out of the day are listed at all. */
    readonly includeRetired: boolean;
}

/**
 * The most steps a routine may hold.
 *
 * Mirrors `AddStepValidator.MaximumSteps`, and only so the editor can stop offering another step and
 * say why. The server still owns the rule and still refuses an eighth in the household's language —
 * this is an affordance, not a second copy of the rule.
 */
export const maximumSteps = 7;

/** The routine id as the string every command and React key uses. */
export const routineIdOf = (routine: RoutineLike): string => routine.id.toString();

/**
 * A routine's steps, in the plan's own order.
 *
 * `Routine.steps` is a projected children collection and carries no promise about order, which is
 * why `Routine.OrderedSteps()` exists on the server and why this exists here. Sorting by `position`
 * on a copy, never in place: the read model belongs to the query result and is re-read on every
 * render.
 *
 * @param steps The steps as they arrived.
 * @returns The same steps, ascending by position.
 */
export const orderedSteps = (steps: readonly RoutineStepLike[]): RoutinePlanStep[] =>
    [...steps]
        .sort((first, second) => first.position - second.position)
        .map(step => ({
            id: step.stepId.toString(),
            when: step.when,
            then: step.then,
            completesChore: step.completesChore.toString(),
            position: step.position,
        }));

/**
 * Resolves one routine for the catalogue.
 *
 * @param routine The routine as `Routine.AllRoutines` sent it.
 * @param today The day the `runsToday` flag is answered against.
 * @returns The routine with its steps in order and its day mask read.
 */
export const buildPlan = (routine: RoutineLike, today: Date): RoutinePlan => ({
    id: routineIdOf(routine),
    title: routine.title,
    anchor: routine.anchor,
    belongsTo: routine.belongsTo.toString(),
    days: routine.days,
    steps: orderedSteps(routine.steps ?? []),
    hasBeenRehearsed: routine.hasBeenRehearsed,
    isRetired: routine.isRetired,
    runsToday: !routine.isRetired && runsOnDate(routine.days, today),
});

/**
 * Orders one member's routines: live ones first, then by anchor, then by title.
 *
 * Anchor before title because the anchor's numbering *is* the order the day happens, and title only
 * breaks a tie so two routines on one anchor sit in a stable order rather than a shuffled one. A
 * retired routine sinks to the bottom rather than disappearing — the plan and everything ticked
 * against it stay valid, it is simply not part of the day any more.
 */
const inDayOrder = (first: RoutinePlan, second: RoutinePlan): number => {
    if (first.isRetired !== second.isRetired) return first.isRetired ? 1 : -1;
    if (first.anchor !== second.anchor) return first.anchor - second.anchor;
    return first.title.localeCompare(second.title, undefined, { sensitivity: 'base' });
};

/**
 * Groups the household's routines by the member they were written for.
 *
 * Every member gets a group, including one with no routines at all: this is the surface where a
 * routine is written, and a member who has none is a member somebody has not sat down with yet. That
 * is a fact about the catalogue, not a count of anything anybody failed to do.
 *
 * Routines belonging to nobody the household still knows about are collected into one last group
 * with no name, rather than dropped — a plan nobody can see is a plan nobody can retire.
 *
 * @param routines Every routine the household has written, retired ones included.
 * @param members The household, in the order the members query returned them.
 * @param options The day to answer `runsToday` against, and whether retired routines are listed.
 * @returns One group per member, in the members' own order, plus the orphans when there are any.
 */
export const buildCatalog = (
    routines: readonly RoutineLike[],
    members: readonly MemberLike[],
    options: CatalogOptions
): MemberRoutines[] => {
    const plans = routines
        .map(routine => buildPlan(routine, options.today))
        .filter(plan => options.includeRetired || !plan.isRetired);

    const known = new Set(members.map(member => member.id.toString()));

    const groups: MemberRoutines[] = members.map(member => {
        const memberId = member.id.toString();
        return {
            memberId,
            name: member.name,
            avatar: member.avatar,
            routines: plans.filter(plan => plan.belongsTo === memberId).sort(inDayOrder),
        };
    });

    const orphans = plans.filter(plan => !known.has(plan.belongsTo)).sort(inDayOrder);
    if (orphans.length > 0) {
        groups.push({ memberId: '', name: undefined, avatar: undefined, routines: orphans });
    }

    return groups;
};

/** Whether the catalogue holds nothing worth drawing. */
export const isCatalogBare = (groups: readonly MemberRoutines[]): boolean =>
    groups.every(group => group.routines.length === 0);

/** What {@link catalogGate} tells the screen to draw. */
export type RoutineCatalogGate = 'catalogue' | 'waiting' | 'noAnswer';

/** What {@link catalogGate} needs to decide. */
export interface RoutineCatalogGateSignals {
    /** Whether every query behind the catalogue has come back at least once. */
    hasAnswered: boolean;
    /** Whether anything at all was grouped — a member row counts, even an empty one. */
    hasGroups: boolean;
    /** Whether the wait has gone on long enough to stop expecting an answer. */
    unreachable: boolean;
}

/**
 * Whether the catalogue may be drawn at all, and what stands in for it when it may not.
 *
 * ⚠ **`buildCatalog` returns `[]` from an unanswered query and from a household with nobody in it,
 * and the screen drew the same sentence for both.** Measured in a browser on `/parent/routineplans`
 * with the query transport blocked: the whole screen collapsed to «Ingen rutiner ennå.» over a
 * household holding Emily's *Morgenrutine* (6 steg) and *Leggerutine* (5 steg), with the three
 * member sections gone entirely. Nothing rendered a wrong number — the screen rendered *fewer true
 * things* and then explained the absence as a fact about the household.
 *
 * This is `routineDayGate`'s rule for the authoring half of the module. The split is deliberate:
 * {@link isCatalogBare} stays a pure statement about the groups it was handed and is right to know
 * nothing about transports, so the refusal lives here where the screen's own knowledge of whether
 * anything answered is available.
 *
 * @param signals What the screen knows.
 * @returns Whether to draw the catalogue, a wait, or the house-is-not-answering screen.
 */
export const catalogGate = (signals: RoutineCatalogGateSignals): RoutineCatalogGate => {
    if (signals.hasAnswered || signals.hasGroups) return 'catalogue';

    return signals.unreachable ? 'noAnswer' : 'waiting';
};

/** Whether another step may still be written into a plan. */
export const canAddStep = (steps: readonly RoutinePlanStep[]): boolean =>
    steps.length < maximumSteps;

/**
 * What the next step's *når* is most likely to be: the previous step's *så*.
 *
 * A suggestion, offered on a control, and never written into the field on its own. The sentence has
 * to be one the child recognises as hers, and it is written at the table — a plan the app composed
 * is a plan nobody rehearsed.
 *
 * @param steps The steps already in the plan, in order.
 * @returns The previous step's *så*, or `undefined` when there is no previous step.
 */
export const suggestedWhen = (steps: readonly RoutinePlanStep[]): string | undefined => {
    const previous = steps[steps.length - 1];
    if (!previous) return undefined;
    const suggestion = previous.then.trim();
    return suggestion.length > 0 ? suggestion : undefined;
};

/**
 * The complete permutation `ReorderSteps` wants after moving one step.
 *
 * The command is refused unless the new order lists every step exactly once, so the UI never sends a
 * single-move delta — it sends the whole plan in its new sequence. Moving past either end is a no-op
 * rather than an error: a control at the top of the list that answers a tap with a refusal has taught
 * nothing except that the list is fragile.
 *
 * @param steps The steps in their current order.
 * @param stepId The step being moved.
 * @param offset How far to move it: `-1` earlier, `1` later.
 * @returns Every step id in the new order.
 */
export const reordered = (
    steps: readonly RoutinePlanStep[],
    stepId: string,
    offset: number
): string[] => {
    const ids = steps.map(step => step.id);
    const from = ids.indexOf(stepId);
    const to = from + offset;

    if (from === -1 || to < 0 || to >= ids.length) return ids;

    const moved = [...ids];
    moved.splice(from, 1);
    moved.splice(to, 0, stepId);
    return moved;
};
