/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning a kitchen week and today's observations into the seven columns the meal week draws.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc, no clock. `MealWeekPage` owns the queries and the commands, `MealWeekView`
 * owns the markup, and every decision about *what a day is* lives here.
 *
 * Inputs are declared STRUCTURALLY rather than as the generated `KitchenWeek` / `MealBalance`
 * classes: the read models satisfy these shapes, so the page passes them straight through, while a
 * spec builds a plain object without instantiating a `Guid` or booting Arc.
 *
 * ── Three things this module refuses to do ───────────────────────────────────────────────────────
 *
 * 1. **It never merges `planned` and `made`.** `KitchenDay` keeps them apart because they answer
 *    different questions at different times of day — before dinner "what are we having", after it
 *    "what did we have" — and a merged list makes the frontend re-derive that split on every render.
 *
 * 2. **It never compares them.** There is no "planned but not made", no followed-through tick, no
 *    percentage. `DishMade` deliberately carries no link back to the plan it fulfilled, because the
 *    only thing that link supports is a number grading the household against its own intentions.
 *    Two lists side by side is the whole design; a third derived from both is the thing the model
 *    was shaped to make impossible.
 *
 * 3. **It never turns an observation into a verdict.** `ObservationKind` stops at `plentyOfLately`
 *    and `notForAWhile`, `ObservationTone` stops at `suggestion`, and nothing here maps either onto
 *    a severity, a colour with a judgement in it, or an ordering by how bad something is.
 */

import { isUnsetGuid, type GuidLike } from '../../guids';

import { ObservationKind } from '../ObservationKind';
import { BalanceSubject } from '../BalanceSubject';
import type { DishKindName, DishTagNames } from '../kitchenTags';
import { dishKindNameOf, tagNamesOf } from '../kitchenTags';
import type { DateOnlyLike, DateParts } from '../kitchenDates';
import { addDays, compareDays, daysInWeek, isSameDay, toDateParts } from '../kitchenDates';

export type { GuidLike } from '../../guids';

/**
 * Whether an id field is the unset sentinel.
 *
 * On this screen it means one specific thing: a dish that was made with no plan behind it. That is
 * a fact about the diary and never a verdict — `KITCHEN.md` is firm that nothing here scores the
 * household against its own intentions, and `DishMade` deliberately carries no link back to the
 * plan it fulfilled.
 *
 * @param id The id.
 * @returns True when nothing is there.
 */
export const isUnsetId = (id: GuidLike): boolean => isUnsetGuid(id);

/** One dish on one day, as the calendar sends it. */
export interface CalendarEntryLike {
    /** The dish. */
    readonly dish: GuidLike;
    /** What the household calls it. */
    readonly name: string;
    /** Whether it is a dinner, baking, a drink or a procedure. */
    readonly kind?: number;
    /** The protein mask. */
    readonly mainIngredients?: number;
    /** What it leaves out. */
    readonly diet?: number;
    /** How much work it is. */
    readonly effort?: number;
    /** Whether it needs tending. */
    readonly attention?: number;
    /** The plan behind it, or the unset sentinel when it is something already made. */
    readonly plan?: GuidLike;
}

/** One day of the calendar, as the read model sends it. */
export interface KitchenDayLike {
    /** The day. */
    readonly date: DateOnlyLike;
    /** What is still only intended. */
    readonly planned?: readonly CalendarEntryLike[];
    /** What was actually made. */
    readonly made?: readonly CalendarEntryLike[];
}

/** A week of the calendar, as the read model sends it. */
export interface KitchenWeekLike {
    /** The Monday it starts on. */
    readonly from?: DateOnlyLike;
    /** The Sunday it ends on. */
    readonly to?: DateOnlyLike;
    /** All seven days, in order. */
    readonly days?: readonly KitchenDayLike[];
}

/** One observation, as the balance engine sends it. */
export interface BalanceObservationLike {
    /** What was noticed. */
    readonly kind?: number;
    /** How firmly it is meant. */
    readonly tone?: number;
    /** What it is about. */
    readonly subject?: number;
    /** How many dinners the rule counted. Zero where the rule is about a gap. */
    readonly count?: number;
    /** Whole weeks since the subject was last on the table. Zero where the rule is about a run. */
    readonly weeks?: number;
}

/** What the app has noticed, as the read model sends it. */
export interface MealBalanceLike {
    /** The day it was worked out for. */
    readonly on?: DateOnlyLike;
    /** How many tagged dinners the engine had to work with. */
    readonly describedDinners?: number;
    /** What was noticed, or nothing at all. */
    readonly observations?: readonly BalanceObservationLike[];
}

/** One dish on one day, resolved into everything a card needs to draw itself. */
export interface MealEntry {
    /** The React key. Unique within its day and list. */
    readonly key: string;
    /** The dish's id, as the string a command turns back into a `Guid`. */
    readonly dishId: string;
    /** What the household calls it. */
    readonly name: string;
    /** What sort of thing it is, or `undefined` when nobody has said. */
    readonly kind: DishKindName | undefined;
    /** Its tags, already decomposed out of the two masks. */
    readonly tags: DishTagNames;
    /**
     * The plan behind it, or `undefined`.
     *
     * Set exactly on a `planned` entry, and it is what makes moving and clearing possible: a made
     * entry carries the unset sentinel because there is nothing left to decide about it.
     */
    readonly planId: string | undefined;
}

/** One column of the week. */
export interface MealDay {
    /** The React key, and a stable handle for the day a sheet was opened on. */
    readonly key: string;
    /** The day itself. */
    readonly date: DateParts;
    /** What is still only intended, in the order the server sent it. */
    readonly planned: readonly MealEntry[];
    /** What was actually made, in the order the server sent it. */
    readonly made: readonly MealEntry[];
    /** This is today. Drawn differently so a glance finds it without counting columns. */
    readonly isToday: boolean;
    /** This day has been and gone. */
    readonly isPast: boolean;
}

/** What the strip under the grid is saying. */
export type BalanceState =
    /**
     * The balance never arrived, so the strip says nothing at all.
     *
     * ⚠ This is not a fourth thing to draw — it is the absence of the other three, and it exists
     * because `not-started` was standing in for it. `Balancing.Today`'s generated `defaultValue` is
     * `{}`, so a query that failed at the transport reached this function as a balance with no
     * `describedDinners`, `?? 0` turned that into a nought, and the strip announced **«Ti beskrevne
     * middager skal til før noe merkes. Så langt: 0.»** to a household with two hundred of them. A
     * confident, ordinary, wrong sentence beside a grid that was honestly saying «Henter uka».
     */
    | 'unanswered'
    /** Fewer than ten described dinners on record: the engine has not started, and says so. */
    | 'not-started'
    /** Ten or more, and nothing stood out. Silence is the normal week. */
    | 'silent'
    /** Ten or more, and one to three things are worth noticing. */
    | 'noticed';

/** One line of the observations strip, resolved into locale keys and their two numbers. */
export interface ObservationLine {
    /** The React key. */
    readonly key: string;
    /** Which subject the line is about, as the locale keys it. */
    readonly subject: 'whiteFish' | 'oilyFish' | 'meat' | 'vegetarian';
    /** Which fact is being stated, as the locale keys it. */
    readonly fact: 'plentyOfLately' | 'noneYetThisWeek' | 'notForAWhile';
    /** How many dinners the rule counted. */
    readonly count: number;
    /** How many whole weeks the gap is. */
    readonly weeks: number;
}

/** The whole observations strip. */
export interface BalanceStrip {
    /** What the strip is saying. */
    readonly state: BalanceState;
    /** How many described dinners the engine had. Only printed in the `not-started` state. */
    readonly describedDinners: number;
    /** The lines, empty in both of the other two states. */
    readonly lines: readonly ObservationLine[];
}

/** What a parent may do on one day, given where the day sits relative to today. */
export interface DayAffordances {
    /** A plan may be put on this day. */
    readonly canPlan: boolean;
    /** Something may be written up as having been made on this day. */
    readonly canWriteUp: boolean;
}

const nameOfSubject = (subject: number | undefined): ObservationLine['subject'] | undefined => {
    switch (subject) {
        case BalanceSubject.whiteFish:
            return 'whiteFish';
        case BalanceSubject.oilyFish:
            return 'oilyFish';
        case BalanceSubject.meat:
            return 'meat';
        case BalanceSubject.vegetarian:
            return 'vegetarian';
        default:
            return undefined;
    }
};

const nameOfKind = (kind: number | undefined): ObservationLine['fact'] | undefined => {
    switch (kind) {
        case ObservationKind.plentyOfLately:
            return 'plentyOfLately';
        case ObservationKind.noneYetThisWeek:
            return 'noneYetThisWeek';
        case ObservationKind.notForAWhile:
            return 'notForAWhile';
        default:
            return undefined;
    }
};

/** How many described dinners the engine needs before it says anything. Mirrors `Balance.cs`. */
export const dinnersBeforeNoticing = 10;

/** A day as the stable string a React key and a sheet handle are built from. */
export const dayKeyOf = (date: DateParts): string =>
    `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;

const entryFor = (entry: CalendarEntryLike, dayKey: string, band: string, ordinal: number): MealEntry => {
    const planId = isUnsetId(entry.plan) ? undefined : String(entry.plan);

    return {
        // The dish id alone is not unique within a day: a dish may legitimately be planned twice on
        // one day, because a plan is an intention and not a dish. The ordinal is what keeps the two
        // rows apart when React reconciles them.
        key: `${dayKey}-${band}-${ordinal}-${String(entry.dish)}`,
        dishId: String(entry.dish),
        name: entry.name,
        kind: dishKindNameOf(entry.kind),
        tags: tagNamesOf(entry),
        planId,
    };
};

/**
 * The seven columns of a week.
 *
 * All seven are always returned, empty ones included — a week view that omits the days nothing is
 * planned for is a list, and a list cannot show a household the gap on Thursday, which is the single
 * most useful thing a meal planner renders. The server already builds seven; the padding here is for
 * the honest failure case where the composed query has not arrived yet and `days` is missing or
 * short, which is what `KitchenWeek`'s `{}` default value produces on the very first render.
 *
 * @param week The week, straight off `ThisWeek` or `ForWeekOf`.
 * @param today Today, in the household's day. Supplied by the caller; this module owns no clock.
 * @returns Seven days, Monday first, or nothing at all when there is no week to anchor on.
 */
export const mealWeekDays = (
    week: KitchenWeekLike | undefined,
    today: DateParts
): readonly MealDay[] => {
    const monday = toDateParts(week?.from);
    if (!monday) return [];

    const supplied = week?.days ?? [];

    const days: MealDay[] = [];
    for (let offset = 0; offset < daysInWeek; offset++) {
        const date = addDays(monday, offset);
        const key = dayKeyOf(date);

        // Matched on the date rather than taken by index: a short or reordered `days` must not slide
        // Wednesday's dinner into Tuesday's column, which is the one failure nobody would notice.
        const day = supplied.find(candidate => {
            const parts = toDateParts(candidate.date);
            return parts !== undefined && isSameDay(parts, date);
        });

        days.push({
            key,
            date,
            planned: (day?.planned ?? []).map((entry, ordinal) =>
                entryFor(entry, key, 'planned', ordinal)
            ),
            made: (day?.made ?? []).map((entry, ordinal) => entryFor(entry, key, 'made', ordinal)),
            isToday: isSameDay(date, today),
            isPast: compareDays(date, today) < 0,
        });
    }

    return days;
};

/**
 * Whether a week arrived at all.
 * @param week The week.
 * @returns True when there is something to draw.
 */
export const hasWeek = (week: KitchenWeekLike | undefined): boolean =>
    toDateParts(week?.from) !== undefined;

/**
 * What the strip under the grid says.
 *
 * The states are a read of `describedDinners`, which exists on the read model for exactly this
 * distinction: it is what tells an empty observation list apart from a silent one. Without it a
 * household's first week would look identical to a balanced one, and the app would be implying a
 * verdict it has no evidence for.
 *
 * ⚠ **`describedDinners` answers a second question the same way, and that one was being missed.**
 * The field is *absent* on the query's `{}` default and a *number* on every real answer, including a
 * genuine nought — so it separates "no answer" from "answered with nothing" without a second flag,
 * which is the same reason `hasWeek` reads `from` and `tonightShortlistOf` reads `on` rather than
 * counting rows. `?? 0` collapsed those two cases into one and picked the wrong one.
 *
 * @param balance Today's balance, straight off `Balancing.Today`.
 * @returns What to say, and the lines to say it with.
 */
export const balanceStripOf = (balance: MealBalanceLike | undefined): BalanceStrip => {
    if (balance?.describedDinners === undefined) {
        return { state: 'unanswered', describedDinners: 0, lines: [] };
    }

    const described = balance.describedDinners;

    if (described < dinnersBeforeNoticing) {
        return { state: 'not-started', describedDinners: described, lines: [] };
    }

    const lines: ObservationLine[] = [];
    for (const [ordinal, observation] of (balance.observations ?? []).entries()) {
        const subject = nameOfSubject(observation.subject);
        const fact = nameOfKind(observation.kind);

        // An observation the frontend cannot name is dropped rather than drawn half-rendered. A line
        // reading "undefined: undefined" on a kitchen wall is worse than a line that is not there.
        if (!subject || !fact) continue;

        lines.push({
            key: `${ordinal}-${subject}-${fact}`,
            subject,
            fact,
            count: observation.count ?? 0,
            weeks: observation.weeks ?? 0,
        });
    }

    return {
        state: lines.length > 0 ? 'noticed' : 'silent',
        describedDinners: described,
        lines,
    };
};

/**
 * What a parent may do on one day.
 *
 * ⚠ **An affordance, not a rule.** `PlanValidator` rejects a day already past and `MakeValidator`
 * rejects a day that has not happened, both in the household's language, and those are the only
 * copies of those rules. This exists so the UI does not offer a control whose only outcome is a
 * refusal — and every refusal that does happen is still rendered exactly as the server worded it.
 *
 * @param day The day.
 * @returns What to draw on it.
 */
export const affordancesFor = (day: MealDay): DayAffordances => ({
    canPlan: !day.isPast,
    canWriteUp: day.isPast || day.isToday,
});

/**
 * The day a week's "previous" and "next" controls navigate to.
 * @param week The week currently drawn.
 * @param direction `-1` for the week before, `1` for the week after.
 * @returns A day inside the target week — any day will do, since `ForWeekOf` takes any of the seven.
 */
export const weekAway = (
    week: KitchenWeekLike | undefined,
    direction: -1 | 1
): DateParts | undefined => {
    const monday = toDateParts(week?.from);
    return monday ? addDays(monday, direction * daysInWeek) : undefined;
};
