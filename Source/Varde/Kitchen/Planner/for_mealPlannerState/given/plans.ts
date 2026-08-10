import { DishKind } from '../../../DishKind';
import { addDays, type DateParts } from '../../../kitchenDates';
import type { DishLike, PlannedMealLike } from '../../mealPlannerState';

/*
 * Builders for the planner specs. Plain objects, for the same reason as everywhere else in this
 * module: the state module declares its inputs structurally, so nothing here needs Arc.
 */

/** The Monday the planner specs hang off. 3 August 2026 is a Monday. */
export const monday: DateParts = { year: 2026, month: 8, day: 3 };

/** A day of that week, by offset from the Monday. */
export const dayOf = (offset: number): DateParts => addDays(monday, offset);

/** A stable dish id. */
export const dishId = (ordinal: number): string =>
    `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A stable plan id. */
export const planId = (ordinal: number): string =>
    `11111111-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A dish in the kitchen book. */
export const aDish = (ordinal: number, name: string, overrides: Partial<DishLike> = {}): DishLike => ({
    id: dishId(ordinal),
    name,
    kind: DishKind.dinner,
    ingredients: '',
    mainIngredients: 0,
    diet: 0,
    effort: 0,
    attention: 0,
    occasions: 0,
    ...overrides,
});

/** A plan standing on the calendar. */
export const aPlan = (
    ordinal: number,
    dishOrdinal: number,
    on: DateParts,
    overrides: Partial<PlannedMealLike> = {}
): PlannedMealLike => ({
    id: planId(ordinal),
    dish: dishId(dishOrdinal),
    on,
    isCleared: false,
    ...overrides,
});
