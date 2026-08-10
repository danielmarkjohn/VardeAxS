/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The parent's planner: plans joined to the kitchen book, laid out over one week.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc, no clock.
 *
 * The planner reads `AllPlans` and `AllDishes` rather than the composed `KitchenWeek` that
 * `MealWeekPage` uses, and the difference is deliberate: both of those are **observable** queries, so
 * the authoring screen re-draws itself the moment a plan lands instead of waiting for somebody to
 * remember to re-read. The price is that the join the server does for the week view has to happen
 * here, which is what this module is.
 *
 * ── What the join drops, and why ─────────────────────────────────────────────────────────────────
 *
 * • **Cleared plans.** A cleared plan stays in the log — it is retired, not deleted — and `AllPlans`
 *   is documented as "every plan the household has ever made, cleared ones included". The calendar
 *   is what it currently intends, so `isCleared` comes off here.
 * • **Plans whose dish is no longer in the registry.** The server's own `Compose` does exactly the
 *   same thing, for the same reason: an entry with no name is a row a parent cannot act on.
 *
 * What it does **not** do is compare plans to makings. There is no adherence number in this module
 * and no place for one; see the note in `Calendar/mealWeekState.ts`.
 */

import type { DishKindName, DishTagNames } from '../kitchenTags';
import { dishKindNameOf, tagNamesOf } from '../kitchenTags';
import type { DateOnlyLike, DateParts } from '../kitchenDates';
import { addDays, compareDays, daysInWeek, isSameDay, toDateParts } from '../kitchenDates';

/** One plan, as `AllPlans` sends it. */
export interface PlannedMealLike {
    /** The plan's id. */
    readonly id: { toString(): string } | string;
    /** The dish planned. */
    readonly dish: { toString(): string } | string;
    /** The household-local day it is planned for. */
    readonly on: DateOnlyLike;
    /** Whether it has been taken off the calendar. */
    readonly isCleared?: boolean;
}

/** One dish, as `AllDishes` sends it. */
export interface DishLike {
    /** The dish's id. */
    readonly id: { toString(): string } | string;
    /** What the household calls it. */
    readonly name: string;
    /** Whether it is a dinner, baking, a drink or a procedure. */
    readonly kind?: number;
    /** What goes in it, as the household wrote it down. */
    readonly ingredients?: string;
    /** The protein mask. */
    readonly mainIngredients?: number;
    /** What it leaves out. */
    readonly diet?: number;
    /** How much work it is. */
    readonly effort?: number;
    /** Whether it needs tending. */
    readonly attention?: number;
    /** The occasion mask. */
    readonly occasions?: number;
}

/** One dish in the kitchen book, resolved for a registry row or the dish sheet. */
export interface RegistryRow {
    /** The React key, and the id a `Tag` command carries. */
    readonly id: string;
    /** What the household calls it. */
    readonly name: string;
    /** What sort of thing it is, or `undefined` when nobody has said. */
    readonly kind: DishKindName | undefined;
    /** What goes in it. Empty when nobody wrote it down. */
    readonly ingredients: string;
    /** Its tags, occasions included. */
    readonly tags: DishTagNames;
}

/** One plan on one day of the planner. */
export interface PlannerEntry {
    /** The React key. */
    readonly key: string;
    /** The plan's id, which `Move` and `Clear` carry. */
    readonly planId: string;
    /** The dish's id. */
    readonly dishId: string;
    /** What the household calls it. */
    readonly name: string;
    /** Its tags. */
    readonly tags: DishTagNames;
}

/** One day of the planner. */
export interface PlannerDay {
    /** The React key. */
    readonly key: string;
    /** The day. */
    readonly date: DateParts;
    /** What is planned for it, in the order the server ranked the plans. */
    readonly planned: readonly PlannerEntry[];
    /** This day has been and gone, so nothing new may be planned on it. */
    readonly isPast: boolean;
}

const keyOf = (date: DateParts): string =>
    `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;

/**
 * The kitchen book, sorted the way it is read.
 *
 * By name, and by name only. Not by how often a dish is made, not by when it was last made, and not
 * by kind — the registry is a book somebody looks a dish up in, and a book that reorders itself
 * according to the household's behaviour is one nobody can find anything in twice.
 *
 * Collated under the reader's language, unlike the day columns in {@link plannerWeek}: this is the
 * list somebody scans for a name, and a Norwegian reader looks for Ådalsgryte at the end.
 *
 * @param dishes Everything in the registry.
 * @param locale The language, so the collation puts æ, ø and å where a Norwegian reader expects.
 * @returns The rows, alphabetically.
 */
export const registryRows = (
    dishes: readonly DishLike[] | undefined,
    locale: string
): readonly RegistryRow[] =>
    [...(dishes ?? [])]
        .map(dish => ({
            id: String(dish.id),
            name: dish.name,
            kind: dishKindNameOf(dish.kind),
            ingredients: dish.ingredients ?? '',
            tags: tagNamesOf(dish),
        }))
        .sort((left, right) => left.name.localeCompare(right.name, locale));

/**
 * The seven days of a week, with the plans that currently stand on them.
 *
 * All seven, always — the same reason the week view keeps its empty columns: the gap is the useful
 * part.
 *
 * @param plans Every plan, cleared ones included, straight off `AllPlans`.
 * @param dishes Everything in the registry, straight off `AllDishes`.
 * @param monday The Monday the week starts on.
 * @param today Today, so a day that has gone can be drawn as one. Supplied by the caller.
 * @returns Seven days, Monday first.
 */
export const plannerWeek = (
    plans: readonly PlannedMealLike[] | undefined,
    dishes: readonly DishLike[] | undefined,
    monday: DateParts,
    today: DateParts
): readonly PlannerDay[] => {
    const registry = new Map<string, DishLike>((dishes ?? []).map(dish => [String(dish.id), dish]));

    const standing = (plans ?? []).filter(plan => plan.isCleared !== true);

    const days: PlannerDay[] = [];
    for (let offset = 0; offset < daysInWeek; offset++) {
        const date = addDays(monday, offset);
        const key = keyOf(date);

        const planned: PlannerEntry[] = [];
        for (const plan of standing) {
            const on = toDateParts(plan.on);
            if (!on || !isSameDay(on, date)) continue;

            const dish = registry.get(String(plan.dish));
            if (!dish) continue;

            planned.push({
                // The plan id alone would do, but the day is kept in the key so a plan moved inside
                // the same week remounts its row rather than sliding between two columns.
                key: `${key}-${String(plan.id)}`,
                planId: String(plan.id),
                dishId: String(dish.id),
                name: dish.name,
                tags: tagNamesOf(dish),
            });
        }

        // Ordinal, case-insensitive — the same comparison `KitchenWeek.Compose` uses on the server,
        // and deliberately NOT the locale-aware collation the registry list below is sorted with. A
        // dish has to sit in the same position in a day's column on both screens; a planner that
        // ordered Tuesday differently from the week view would look like two different Tuesdays.
        planned.sort((left, right) => {
            const a = left.name.toUpperCase();
            const b = right.name.toUpperCase();
            return a < b ? -1 : a > b ? 1 : 0;
        });

        days.push({ key, date, planned, isPast: compareDays(date, today) < 0 });
    }

    return days;
};

/**
 * One dish out of the registry, by id.
 * @param rows The registry rows.
 * @param id The dish wanted.
 * @returns The row, or `undefined` when it is not there.
 */
export const registryRowById = (
    rows: readonly RegistryRow[],
    id: string | undefined
): RegistryRow | undefined => (id ? rows.find(row => row.id === id) : undefined);
