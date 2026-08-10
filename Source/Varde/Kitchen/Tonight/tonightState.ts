/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning tonight's shortlist into rows, and telling the two empty answers apart.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc, no clock. `TonightPanel` owns the query and the one command,
 * `TonightView` owns the markup, and every decision about *what a row says* lives here.
 *
 * Inputs are declared STRUCTURALLY rather than as the generated `DinnerTonight` class, the same way
 * `mealWeekState` declares its week: the read model satisfies these shapes, so the panel passes it
 * straight through while a spec builds a plain object without booting Arc or minting a `Guid`.
 *
 * ── Two things this module refuses to do ─────────────────────────────────────────────────────────
 *
 * 1. **It never re-orders the shortlist.** `Unattended` decides which dinner comes first and why,
 *    server-side, where it is specified without a browser. A second ordering here would be a second
 *    answer to the one question the feature exists to answer, and the two would drift.
 *
 * 2. **It never turns "never made" into a number.** `LastHad.never` is a band, not a zero-week gap:
 *    a row that printed "last time 0 weeks ago" under a dish nobody has ever cooked would be saying
 *    something false about the household's own history. {@link tonightRow} resolves the question
 *    once, into a locale key, so no view can reach a number it must not show.
 */

import { guidKey, type GuidLike } from '../../guids';

import { LastHad } from '../LastHad';
import type { DateOnlyLike } from '../kitchenDates';
import { toDateParts } from '../kitchenDates';
import type { DishTagNames } from '../kitchenTags';
import { tagNamesOf } from '../kitchenTags';

/** One dish on the shortlist, as the query sends it. */
export interface DinnerOptionLike {
    /** The dish. */
    readonly dish: GuidLike;
    /** What the household calls it. */
    readonly name: string;
    /** The protein mask. */
    readonly mainIngredients?: number;
    /** What it leaves out. */
    readonly diet?: number;
    /** How much work it is. */
    readonly effort?: number;
    /** Which band it falls in. Read before `weeksSinceLastMade`. */
    readonly lastHad?: number;
    /** Whole weeks since it was last made. Meaningless at `LastHad.never`. */
    readonly weeksSinceLastMade?: number;
}

/** Tonight's shortlist, as the read model sends it. */
export interface DinnerTonightLike {
    /** The day it was worked out for. Absent until the query answers. */
    readonly on?: DateOnlyLike;
    /** How many dinners the kitchen book holds at all, tagged or not. */
    readonly dinnersInTheBook?: number;
    /** The shortlist, or nothing at all. */
    readonly options?: readonly DinnerOptionLike[];
}

/** Which locale key states how long it has been since a dish was on the table. */
export type SinceKey = 'never' | 'plentyOfLately' | 'oneWeek' | 'weeks';

/** One dish on the shortlist, resolved into everything a row may print. */
export interface TonightRow {
    /** The React key. */
    readonly key: string;
    /** The dish's id, as the string the `Plan` command turns back into a `Guid`. */
    readonly dishId: string;
    /** What the household calls it. */
    readonly name: string;
    /** Its tags, already decomposed out of the mask. Occasions are not among them — see the view. */
    readonly tags: DishTagNames;
    /**
     * How long it has been, as the locale keys it, or `undefined` when the band did not arrive.
     *
     * Absent rather than guessed. A row whose band the frontend cannot name still names the dish,
     * which is the part the reader came for; inventing a gap for it would be the one failure this
     * screen cannot afford, because the gap is the reason the dish is where it is in the list.
     */
    readonly since: SinceKey | undefined;
    /** How many whole weeks. Only meaningful when {@link since} is `'weeks'`. */
    readonly weeks: number;
}

/** What the panel is saying. */
export type TonightState =
    /** The query has not answered yet. */
    | 'loading'
    /** Nothing at all is written down. The answer is to start the kitchen book. */
    | 'book-empty'
    /** There are dinners in the book and none of them carries the tag. */
    | 'nothing-tagged'
    /** One to five dinners that make themselves. */
    | 'offered';

/** The whole panel. */
export interface TonightShortlist {
    /** What it is saying. */
    readonly state: TonightState;
    /** The rows, empty in all three of the other states. */
    readonly rows: readonly TonightRow[];
}

/** How many dinners the panel shows. Mirrors `Unattended.HowManyToOffer`. */
export const howManyToOffer = 5;

const sinceOf = (option: DinnerOptionLike): SinceKey | undefined => {
    switch (option.lastHad) {
        case LastHad.never:
            return 'never';
        case LastHad.plentyOfLately:
            return 'plentyOfLately';
        case LastHad.notForAWhile:
            // Eight days is one week and reads as one; the singular is a locale key rather than a
            // sentence assembled here. Nothing in the band can be nought weeks old — the recent
            // window ends at seven days — but a defensive `<= 1` is cheaper than a row on a kitchen
            // wall reading "last time 0 weeks ago".
            return (option.weeksSinceLastMade ?? 0) <= 1 ? 'oneWeek' : 'weeks';
        default:
            return undefined;
    }
};

/**
 * One dish, resolved into a row.
 *
 * @param option The dish as the query sent it.
 * @returns The row, with the band resolved to a locale key rather than left as a number.
 */
export const tonightRow = (option: DinnerOptionLike): TonightRow => ({
    key: guidKey(option.dish),
    dishId: String(option.dish),
    name: option.name,
    tags: tagNamesOf(option),
    since: sinceOf(option),
    weeks: option.weeksSinceLastMade ?? 0,
});

/**
 * What the panel says, and the rows to say it with.
 *
 * ⚠ **The two empty answers are different sentences and `dinnersInTheBook` is what tells them
 * apart.** An empty shortlist means either that nothing is written down at all or that the dinners
 * are there and nobody has tagged one yet — and the second is the state every household is in on the
 * day it starts, because the registry is filled in as the household learns. Collapsing them into one
 * "nothing to suggest" would answer a brand-new household with a sentence about its cooking instead
 * of one about its kitchen book.
 *
 * @param tonight The shortlist, straight off `WhatMakesItself`.
 * @returns What to draw.
 */
export const tonightShortlistOf = (tonight: DinnerTonightLike | undefined): TonightShortlist => {
    // The server's own day is the arrival marker, the way `hasWeek` reads the week's Monday. Before
    // the query answers, the generated default value is an empty object, and every count on it reads
    // as nought — which is indistinguishable from an empty kitchen book.
    if (toDateParts(tonight?.on) === undefined) {
        return { state: 'loading', rows: [] };
    }

    // Capped here as well as on the server. Not distrust: the server takes five out of the query it
    // ran, and this is the guarantee the *panel* makes — "no scrolling for the answer" is a layout
    // promise, and one that depends on a remote `Take` is a query away from a list that runs off a
    // wall tablet.
    const rows = (tonight?.options ?? []).slice(0, howManyToOffer).map(tonightRow);

    if (rows.length > 0) {
        return { state: 'offered', rows };
    }

    return {
        state: (tonight?.dinnersInTheBook ?? 0) === 0 ? 'book-empty' : 'nothing-tagged',
        rows: [],
    };
};
