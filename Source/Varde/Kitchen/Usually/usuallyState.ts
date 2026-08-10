/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Turning a memory list into cards, and refusing to print the sentinels.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc, no clock.
 *
 * ⚠ **The one rule this module exists for: read `timesMade` first.** `RememberedDish` says so in the
 * C# param doc, and it is not a nicety. At zero, `lastMadeOn` is `DateOnly.MinValue` and
 * `weeksSinceLastMade` is `0` — a sentinel and a placeholder, not facts. A card that printed them
 * would tell the household it last had julekake in the year 1, and that it had it nought weeks ago,
 * both at once. {@link rememberedCard} resolves the question once, into `everMade`, so no view can
 * reach a number it must not show.
 *
 * The lists are read to be REMINDED, not browsed. `HowManyToRemember = 10` on the server and
 * {@link howManyToRemember} here; there is no "show more", because a list long enough to scroll turns
 * remembering into searching.
 */

import type { DishKindName, DishTagNames } from '../kitchenTags';
import { dishKindNameOf, tagNamesOf } from '../kitchenTags';

/** A dish with its history, as `Usually` sends it. */
export interface RememberedDishLike {
    /** The dish. */
    readonly dish: { toString(): string } | string;
    /** What the household calls it. */
    readonly name: string;
    /** Whether it is a dinner, baking, a drink or a procedure. */
    readonly kind?: number;
    /** The occasion mask. */
    readonly occasions?: number;
    /** The protein mask. */
    readonly mainIngredients?: number;
    /** How much work it is. */
    readonly effort?: number;
    /** Whether it needs tending. */
    readonly attention?: number;
    /** How many times it has ever been written up. Read this first. */
    readonly timesMade?: number;
    /** Whole weeks since it was last made. Meaningless at zero makings. */
    readonly weeksSinceLastMade?: number;
}

/** One dish on a memory list, resolved into everything the card may print. */
export interface RememberedCard {
    /** The React key. */
    readonly key: string;
    /** What the household calls it. */
    readonly name: string;
    /** What sort of thing it is, or `undefined` when nobody has said. */
    readonly kind: DishKindName | undefined;
    /** Its tags, occasions included — this is one of the two places occasions earn their space. */
    readonly tags: DishTagNames;
    /**
     * Whether it has ever actually been made.
     *
     * False for a dish that is only *tagged* for the season — `AtThisTimeOfYear` unions the tagged
     * with the actually-made on purpose, so a julekake written down last winter and never yet made
     * belongs on the list and has no history to print beside it.
     */
    readonly everMade: boolean;
    /** How many times, or `undefined` when it never has been. */
    readonly timesMade: number | undefined;
    /** How many whole weeks since, or `undefined` when it never has been. */
    readonly weeksSinceLastMade: number | undefined;
}

/** How many dishes a memory list shows. Mirrors `RememberedDish.HowManyToRemember`. */
export const howManyToRemember = 10;

/**
 * One dish, resolved into a card.
 *
 * @param dish The dish as the query sent it.
 * @returns The card, with the sentinel fields resolved to `undefined` rather than to their numbers.
 */
export const rememberedCard = (dish: RememberedDishLike): RememberedCard => {
    const times = dish.timesMade ?? 0;
    const everMade = times > 0;

    return {
        key: String(dish.dish),
        name: dish.name,
        kind: dishKindNameOf(dish.kind),
        tags: tagNamesOf(dish),
        everMade,
        timesMade: everMade ? times : undefined,
        weeksSinceLastMade: everMade ? (dish.weeksSinceLastMade ?? 0) : undefined,
    };
};

/**
 * A whole memory list.
 *
 * Capped at ten here as well as on the server. Not distrust: the server takes ten out of the query it
 * ran, and this is the guarantee the *screen* makes — "no scroll" is a layout promise, and a layout
 * promise that depends on a remote `Take` is one broken query away from a list that runs off a wall
 * tablet.
 *
 * @param dishes The list, straight off `AtThisTimeOfYear`, `NotForALongTime` or `MostOften`.
 * @returns The cards, in the order the server ranked them.
 */
export const rememberedCards = (
    dishes: readonly RememberedDishLike[] | undefined
): readonly RememberedCard[] => (dishes ?? []).slice(0, howManyToRemember).map(rememberedCard);
