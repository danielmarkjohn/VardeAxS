/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Reading the kitchen's tags: two bit masks and three plain enums, turned into names a screen prints.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure, and shared by every Kitchen screen — the week, the planner, the registry and the memory
 * lists all draw the same chips off the same two numbers.
 *
 * ⚠ **`occasions` and `mainIngredients` arrive as `number`, not as their enums.** `DishOccasions`
 * and `DishProteins` carry the masks as `int` concepts because `Cratis.Json.EnumConverter` tests
 * every value it reads with `Enum.IsDefined`, which is the wrong question about a flags enum: a
 * lapskaus with both pork and beef is `48`, which nobody declared, and it wrote to the log fine and
 * then threw on the way back out. So the read models say `number` and the enums stay the right shape
 * on a `[Command]`, where a parent is ticking boxes.
 *
 * That leaves the bit tests to somebody, and it is this module rather than a view — a view that
 * decides what a mask means is a view that cannot be specified without a DOM.
 *
 * ── The composite trap ───────────────────────────────────────────────────────────────────────────
 *
 * Neither enum is a flat list of bits. Both carry NAMED COMBINATIONS beside the single ones:
 *
 *   MainIngredient.fish     = 3   = whiteFish | oilyFish
 *   MainIngredient.seafood  = 7   = whiteFish | oilyFish | shellfish
 *   MainIngredient.meat     = 248 = chicken | beef | pork | lamb | game
 *   Occasion.holidays       = 56  = christmas | easter | seventeenthOfMay
 *
 * They exist so the balance rules can ask one question ("was this meat?") instead of five. They are
 * NOT things a household tags a dish with, and they must never come out of a decomposition: a dish
 * the family has at Christmas, Easter and 17. mai has a mask of 56, and a decomposition that walked
 * every declared member would print those three occasions *and* "Holidays", saying the same fact
 * twice. Same for a beef-and-pork lapskaus, which would gain a "Meat" chip it was never given.
 *
 * Hence {@link occasionBits} and {@link mainIngredientBits}: explicit lists of the single bits, and
 * the only thing either decomposition iterates.
 */

import { Attention } from './Attention';
import { DietStyle } from './DietStyle';
import { DishKind } from './DishKind';
import { Effort } from './Effort';
import { MainIngredient } from './MainIngredient';
import { Occasion } from './Occasion';

/** One occasion a dish can be tagged for, named as the locale keys it. */
export type OccasionName =
    | 'everyday'
    | 'weekend'
    | 'guests'
    | 'christmas'
    | 'easter'
    | 'seventeenthOfMay'
    | 'birthday';

/** One animal protein a dish can be built on, named as the locale keys it. */
export type MainIngredientName =
    | 'whiteFish'
    | 'oilyFish'
    | 'shellfish'
    | 'chicken'
    | 'beef'
    | 'pork'
    | 'lamb'
    | 'game';

/** What a dish leaves out, or `undefined` when nobody has said. */
export type DietName = 'vegetarian' | 'vegan';

/** How much work a dish is, or `undefined` when nobody has said. */
export type EffortName = 'quickFix' | 'ordinary' | 'aheadOfTime' | 'project';

/** Whether a dish needs tending, or `undefined` when nobody has said. */
export type AttentionName = 'handsOn' | 'makesItself';

/** What sort of thing a registry entry is, or `undefined` when nobody has said. */
export type DishKindName = 'dinner' | 'baking' | 'drink' | 'procedure';

/**
 * The seven single occasion bits, in the order a picker draws them.
 *
 * `Occasion.holidays` is deliberately not here — see the composite trap above.
 */
export const occasionBits: readonly (readonly [OccasionName, Occasion])[] = [
    ['everyday', Occasion.everyday],
    ['weekend', Occasion.weekend],
    ['guests', Occasion.guests],
    ['christmas', Occasion.christmas],
    ['easter', Occasion.easter],
    ['seventeenthOfMay', Occasion.seventeenthOfMay],
    ['birthday', Occasion.birthday],
];

/**
 * The eight single protein bits, in the order a picker draws them.
 *
 * `MainIngredient.fish`, `.seafood` and `.meat` are deliberately not here — see the composite trap.
 */
export const mainIngredientBits: readonly (readonly [MainIngredientName, MainIngredient])[] = [
    ['whiteFish', MainIngredient.whiteFish],
    ['oilyFish', MainIngredient.oilyFish],
    ['shellfish', MainIngredient.shellfish],
    ['chicken', MainIngredient.chicken],
    ['beef', MainIngredient.beef],
    ['pork', MainIngredient.pork],
    ['lamb', MainIngredient.lamb],
    ['game', MainIngredient.game],
];

/** Every occasion name, for a picker that draws all of them. */
export const allOccasionNames: readonly OccasionName[] = occasionBits.map(([name]) => name);

/** Every protein name, for a picker that draws all of them. */
export const allMainIngredientNames: readonly MainIngredientName[] = mainIngredientBits.map(
    ([name]) => name
);

/** Whether a mask is a usable number at all. A field that never projected arrives as `undefined`. */
const maskOf = (value: number | undefined): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;

/**
 * The occasions a dish suits, read off its mask.
 *
 * @param mask The `occasions` field, as the read model carries it.
 * @returns The single occasions present, in picker order. Never a named combination.
 */
export const occasionsIn = (mask: number | undefined): readonly OccasionName[] => {
    const bits = maskOf(mask);
    return occasionBits.filter(([, bit]) => (bits & bit) === bit).map(([name]) => name);
};

/**
 * The animal proteins a dish is built on, read off its mask.
 *
 * @param mask The `mainIngredients` field, as the read model carries it.
 * @returns The single proteins present, in picker order. Never a named combination.
 */
export const mainIngredientsIn = (mask: number | undefined): readonly MainIngredientName[] => {
    const bits = maskOf(mask);
    return mainIngredientBits.filter(([, bit]) => (bits & bit) === bit).map(([name]) => name);
};

/**
 * Whether any animal protein is recorded at all.
 *
 * Not the same question as "is it vegetarian": `MainIngredient.none` is ambiguous between
 * *plant-based* and *nobody has said*, which is exactly why `DietStyle` exists as a second concept.
 *
 * @param mask The `mainIngredients` field.
 * @returns True when at least one protein bit is set.
 */
export const hasAnyProtein = (mask: number | undefined): boolean => maskOf(mask) !== 0;

/**
 * Builds the mask a command carries from the names a parent ticked.
 *
 * @param names The occasions ticked.
 * @returns The mask, as the `Occasion` the command's property is typed with.
 */
export const occasionMaskOf = (names: readonly OccasionName[]): Occasion => {
    let mask = Occasion.none;
    for (const [name, bit] of occasionBits) {
        if (names.includes(name)) mask |= bit;
    }
    return mask;
};

/**
 * Builds the mask a command carries from the names a parent ticked.
 *
 * @param names The proteins ticked.
 * @returns The mask, as the `MainIngredient` the command's property is typed with.
 */
export const mainIngredientMaskOf = (names: readonly MainIngredientName[]): MainIngredient => {
    let mask = MainIngredient.none;
    for (const [name, bit] of mainIngredientBits) {
        if (names.includes(name)) mask |= bit;
    }
    return mask;
};

/**
 * What a dish leaves out.
 * @param diet The `diet` field.
 * @returns The locale key, or `undefined` when nobody has said.
 */
export const dietNameOf = (diet: DietStyle | undefined): DietName | undefined => {
    switch (diet) {
        case DietStyle.vegetarian:
            return 'vegetarian';
        case DietStyle.vegan:
            return 'vegan';
        default:
            return undefined;
    }
};

/**
 * How much work a dish is.
 * @param effort The `effort` field.
 * @returns The locale key, or `undefined` when nobody has said.
 */
export const effortNameOf = (effort: Effort | undefined): EffortName | undefined => {
    switch (effort) {
        case Effort.quickFix:
            return 'quickFix';
        case Effort.ordinary:
            return 'ordinary';
        case Effort.aheadOfTime:
            return 'aheadOfTime';
        case Effort.project:
            return 'project';
        default:
            return undefined;
    }
};

/**
 * Whether a dish needs tending while it cooks.
 * @param attention The `attention` field.
 * @returns The locale key, or `undefined` when nobody has said.
 */
export const attentionNameOf = (attention: Attention | undefined): AttentionName | undefined => {
    switch (attention) {
        case Attention.handsOn:
            return 'handsOn';
        case Attention.makesItself:
            return 'makesItself';
        default:
            return undefined;
    }
};

/**
 * What sort of thing a registry entry is.
 * @param kind The `kind` field.
 * @returns The locale key, or `undefined` when nobody has said.
 */
export const dishKindNameOf = (kind: DishKind | undefined): DishKindName | undefined => {
    switch (kind) {
        case DishKind.dinner:
            return 'dinner';
        case DishKind.baking:
            return 'baking';
        case DishKind.drink:
            return 'drink';
        case DishKind.procedure:
            return 'procedure';
        default:
            return undefined;
    }
};

/** Everything one dish is tagged with, resolved into locale keys and ready to draw as chips. */
export interface DishTagNames {
    /** The proteins it is built on. Empty when nobody has said. */
    readonly mainIngredients: readonly MainIngredientName[];
    /** What it leaves out, or `undefined`. Never set at the same time as a protein. */
    readonly diet: DietName | undefined;
    /** How much work it is, or `undefined`. */
    readonly effort: EffortName | undefined;
    /** Whether it needs tending, or `undefined`. */
    readonly attention: AttentionName | undefined;
    /** The occasions it suits. Empty when nobody has said. */
    readonly occasions: readonly OccasionName[];
}

/** Anything carrying the four tag dimensions a calendar entry shows. */
export interface TaggedLike {
    /** The protein mask. */
    readonly mainIngredients?: number;
    /** What it leaves out. */
    readonly diet?: DietStyle;
    /** How much work it is. */
    readonly effort?: Effort;
    /** Whether it needs tending. */
    readonly attention?: Attention;
    /** The occasion mask. Absent on a calendar entry, which does not carry one. */
    readonly occasions?: number;
}

/**
 * Everything a dish is tagged with, in one pass.
 *
 * @param tagged The dish, calendar entry, remembered dish or tag proposal.
 * @returns The tag names, with the unset dimensions left out rather than named as "unspecified".
 */
export const tagNamesOf = (tagged: TaggedLike): DishTagNames => ({
    mainIngredients: mainIngredientsIn(tagged.mainIngredients),
    diet: dietNameOf(tagged.diet),
    effort: effortNameOf(tagged.effort),
    attention: attentionNameOf(tagged.attention),
    occasions: occasionsIn(tagged.occasions),
});

/**
 * Whether a dish carries no description at all.
 *
 * Worth its own name because it is the honest empty state for a chip row: a dish nobody has tagged
 * shows nothing, rather than a row of "unspecified" chips saying the registry failed.
 *
 * @param tags The resolved tag names.
 * @returns True when not one dimension has been filled in.
 */
export const isUntagged = (tags: DishTagNames): boolean =>
    tags.mainIngredients.length === 0 &&
    tags.occasions.length === 0 &&
    tags.diet === undefined &&
    tags.effort === undefined &&
    tags.attention === undefined;
