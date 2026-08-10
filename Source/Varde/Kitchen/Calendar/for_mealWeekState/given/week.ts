import { BalanceSubject } from '../../../BalanceSubject';
import { DishKind } from '../../../DishKind';
import { ObservationKind } from '../../../ObservationKind';
import { ObservationTone } from '../../../ObservationTone';
import { addDays, type DateParts } from '../../../kitchenDates';
import type {
    BalanceObservationLike,
    CalendarEntryLike,
    KitchenDayLike,
    KitchenWeekLike,
} from '../../mealWeekState';

/*
 * Builders for the week specs. Plain object literals rather than constructed read models: the shapes
 * in `mealWeekState` are declared structurally for exactly this reason, so a spec never has to boot
 * Arc or mint a `Guid` to say what a Tuesday looks like.
 *
 * The dish names are Norwegian because they are what the household actually eats.
 */

/** The Monday every builder here hangs off. 3 August 2026 is a Monday. */
export const monday: DateParts = { year: 2026, month: 8, day: 3 };

/** A day of that week, by offset from the Monday. */
export const dayOf = (offset: number): DateParts => addDays(monday, offset);

/** The unset `Guid` the backend sends on a made entry, which has no plan behind it. */
export const noPlan = '00000000-0000-0000-0000-000000000000';

/** A dish id that is stable enough for a spec to name the same dish twice. */
export const dishId = (ordinal: number): string =>
    `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A plan id. */
export const planId = (ordinal: number): string =>
    `11111111-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A calendar entry with everything filled in, so a spec states only the field it is about. */
export const anEntry = (overrides: Partial<CalendarEntryLike> = {}): CalendarEntryLike => ({
    dish: dishId(1),
    name: 'Fårikål',
    kind: DishKind.dinner,
    mainIngredients: 0,
    diet: 0,
    effort: 0,
    attention: 0,
    plan: noPlan,
    ...overrides,
});

/** A dish somebody intends to make. */
export const aPlannedEntry = (name: string, ordinal: number): CalendarEntryLike =>
    anEntry({ name, dish: dishId(ordinal), plan: planId(ordinal) });

/** A dish that was actually made. It carries the unset plan sentinel. */
export const aMadeEntry = (name: string, ordinal: number): CalendarEntryLike =>
    anEntry({ name, dish: dishId(ordinal), plan: noPlan });

/** One day of the week. */
export const aDay = (
    offset: number,
    planned: readonly CalendarEntryLike[] = [],
    made: readonly CalendarEntryLike[] = []
): KitchenDayLike => ({ date: dayOf(offset), planned, made });

/** A whole week, from however many days the caller wants to state. */
export const aWeek = (days: readonly KitchenDayLike[]): KitchenWeekLike => ({
    from: monday,
    to: dayOf(6),
    days,
});

/** A week with all seven days present and nothing on any of them. */
export const anEmptyWeek = (): KitchenWeekLike =>
    aWeek(Array.from({ length: 7 }, (_, offset) => aDay(offset)));

/** One thing the balance engine noticed. */
export const anObservation = (
    overrides: Partial<BalanceObservationLike> = {}
): BalanceObservationLike => ({
    kind: ObservationKind.notForAWhile,
    tone: ObservationTone.suggestion,
    subject: BalanceSubject.whiteFish,
    count: 0,
    weeks: 4,
    ...overrides,
});
