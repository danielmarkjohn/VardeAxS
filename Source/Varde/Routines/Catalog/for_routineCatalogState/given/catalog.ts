import type { MemberLike, RoutineLike, RoutineStepLike } from '../../routineCatalogState';

/*
 * Builders for the routine catalogue's specs.
 *
 * Plain object literals rather than constructed `Routine` / `RoutineStep` instances: the read models
 * are data-only, so a literal satisfies them structurally, and a spec can name a routine without a
 * `Guid` or an Arc runtime in the process.
 */

/** The unset sentinel a `completesChore` carries when a step ticks nothing on the board. */
export const noChore = '00000000-0000-0000-0000-000000000000';

/** A stable step id. */
export const stepId = (ordinal: number): string =>
    `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A stable routine id. */
export const routineId = (ordinal: number): string =>
    `00000000-0000-0000-0001-${ordinal.toString().padStart(12, '0')}`;

/** A stable member id. */
export const memberId = (ordinal: number): string =>
    `00000000-0000-0000-0002-${ordinal.toString().padStart(12, '0')}`;

/** One member of the household. */
export const aMember = (ordinal: number, name: string): MemberLike => ({
    id: memberId(ordinal),
    name,
    avatar: 'fox',
});

/** One step of a plan, at the position it was handed over at. */
export const aStep = (ordinal: number, position: number): RoutineStepLike => ({
    stepId: stepId(ordinal),
    when: `når nummer ${ordinal}`,
    then: `så nummer ${ordinal}`,
    completesChore: noChore,
    position,
});

/** One routine, with everything filled in so a spec states only the field it is about. */
export const aRoutine = (overrides: Partial<RoutineLike> = {}): RoutineLike => ({
    id: routineId(1),
    title: 'Morgenen',
    anchor: 2,
    belongsTo: memberId(1),
    days: 0b0001_1111,
    steps: [],
    hasBeenRehearsed: false,
    isRetired: false,
    ...overrides,
});

/** Today, for a catalogue that only uses the date to answer "is this one in today's day". */
export const aTuesday = new Date(2026, 7, 11);
