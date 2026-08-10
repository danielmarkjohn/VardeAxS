import type { RoutineStepLike, RoutineTodayLike } from '../../routineTodayState';

/*
 * Builders for the routine runner's specs.
 *
 * Plain object literals rather than constructed `RoutineToday` / `RoutineStepToday` instances: the
 * read models are data-only, so a literal satisfies them structurally, and building one by hand
 * keeps these specs free of the decorator metadata the deserializer needs and nothing else does.
 *
 * The step sentences are Norwegian on purpose — they are what is written on the actual board, and a
 * plan reads as a plan only in the words the child rehearsed.
 */

/** A stable step id, so a spec can name the same step twice. */
export const stepId = (ordinal: number): string =>
    `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A stable routine id. */
export const routineId = (ordinal: number): string =>
    `00000000-0000-0000-0001-${ordinal.toString().padStart(12, '0')}`;

/** One step, with everything filled in, so a spec states only the field it is about. */
export const aStep = (ordinal: number, overrides: Partial<RoutineStepLike> = {}): RoutineStepLike => ({
    stepId: stepId(ordinal),
    when: 'jeg er ferdig med frokost',
    then: 'setter jeg tallerkenen i oppvaskmaskinen',
    plan: 'Når jeg er ferdig med frokost, så setter jeg tallerkenen i oppvaskmaskinen.',
    isDone: false,
    position: ordinal - 1,
    ...overrides,
});

/** A step this member has already ticked today. */
export const aTickedStep = (ordinal: number): RoutineStepLike => aStep(ordinal, { isDone: true });

/** A routine with the steps it was handed, in the order the server sent them. */
export const aRoutine = (
    steps: readonly RoutineStepLike[],
    overrides: Partial<RoutineTodayLike> = {}
): RoutineTodayLike => ({
    routineId: routineId(1),
    title: 'Morgenen',
    anchor: 2,
    hasBeenRehearsed: true,
    steps,
    ...overrides,
});
