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
 *
 * It also decides which occasion the fourth list opens on — {@link occasionInFocus} — which is a
 * question about the calendar rather than about a dish, and therefore the one thing on this screen
 * that has to be pinned to a date a spec can supply.
 */

import { Occasion } from '../Occasion';
import type { DateParts } from '../kitchenDates';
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

/**
 * The stretch of the year each seasonal occasion occupies, as `month * 100 + day` bounds.
 *
 * ⚠ **A second copy of `OccasionExtensions._seasons`, and there is nothing keeping the two in
 * step.** The windows are not on the wire — nothing Arc generates carries them — so the only way to
 * avoid the copy is a fifth query whose whole answer is "it is December", and that is a read model
 * and a route minted to relieve the browser of an `if`. The windows are deliberately generous
 * approximations on both sides, so a day of drift between them costs nothing; a whole window moving
 * would not, and the specs under `for_usuallyState/when_choosing_which_occasion_to_open_on/` pin all
 * six boundaries from both sides, so a change made on the C# side and not here has somewhere to go
 * red.
 *
 * Easter is the honest weakness, on this side as on the other: it moves between 22 March and 25
 * April, and the window covers the span rather than computing the date.
 */
const seasons: readonly (readonly [Occasion, number, number])[] = [
    [Occasion.christmas, 1201, 1231],
    [Occasion.easter, 320, 425],
    [Occasion.seventeenthOfMay, 510, 518],
];

/**
 * The seasonal occasions a day falls inside.
 *
 * A port of `OccasionExtensions.SeasonOn`, and year-agnostic in the same way: it compares month and
 * day only, which is what makes a date three Decembers ago a Christmas date today.
 *
 * Only three of the seven occasions have a season at all. `everyday`, `weekend`, `guests` and
 * `birthday` describe a situation rather than a time of year, and a birthday's date belongs to a
 * member rather than to the calendar — so they are never in season and never come out of here.
 *
 * @param today The day to place in the year.
 * @returns The occasions in season, or `Occasion.none` for most of the year.
 */
export const seasonOn = (today: DateParts): Occasion => {
    const value = today.month * 100 + today.day;
    let season = Occasion.none;

    for (const [occasion, from, to] of seasons) {
        // A window that wraps the new year reads as two spans. None of the current three wrap, but
        // the next one added almost certainly will — nyttårsaften and the first of January are one
        // occasion to a household and two years to a calendar.
        const within = from <= to ? value >= from && value <= to : value >= from || value <= to;
        if (within) season |= occasion;
    }

    return season;
};

/**
 * Which occasion the fourth list opens on, before anybody has chosen one.
 *
 * ⚠ **Not `seasonOn` on its own, and the difference is the whole point.** "In season" is
 * containment in three fixed windows — 1–31 December, 20 March–25 April, 10–18 May — which is
 * eighty-four days of three hundred and sixty-five. For the other two hundred and eighty-one the
 * answer is `Occasion.none`, and a list whose default is nothing is a list that greets four
 * openings in five with an empty card.
 *
 * The two hundred and eighty-one include the whole of November, which is precisely when the
 * question gets asked: a parent works out what to shop for at Christmas in the weeks *before*
 * Christmas, not during it. So the season wins when there is one — December opens on jul without
 * anybody touching it, and the days around 17. mai open on 17. mai — and Christmas is the fallback
 * the rest of the year, because it is the question this whole module was built to answer.
 *
 * Christmas in June is the cost of that, and it is the right cost: it is one tap away, and it is
 * honest about which question the screen is for.
 *
 * @param today The day the household is looking at the screen on.
 * @returns A mask with at least one occasion in it, always.
 */
export const occasionInFocus = (today: DateParts): Occasion => {
    const season = seasonOn(today);
    return season === Occasion.none ? Occasion.christmas : season;
};
