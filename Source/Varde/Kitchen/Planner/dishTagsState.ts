/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * The five tag dimensions while a parent is editing them.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * Pure — no React, no Arc. The same selection drives `Register` (a new dish) and `Tag` (an existing
 * one), because they carry the same five fields and differ only in what else travels with them.
 *
 * ── Two things this module makes structurally impossible ─────────────────────────────────────────
 *
 * 1. **"Vegan and beef" cannot be selected.** `DietStyle` is a claim about ABSENCE, and absence
 *    cannot sit beside the things it denies. Choosing a diet clears the proteins and choosing a
 *    protein clears the diet, so the state has no way to hold both. The server enforces the same
 *    invariant at `Register` and at `Tag` and answers in the household's language when it is
 *    violated — this is the input affordance in front of that rule, not a second copy of it. The
 *    design brief asks for exactly this: the combination must be *unpickable*, not merely rejected.
 *
 * 2. **A proposal is never applied.** `TagSuggester` has no command and no event; the only paths a
 *    tag can reach a dish by are `Register` and `Tag`, both carrying what a parent submitted.
 *    {@link selectionFromProposal} produces a selection a parent then edits, and every proposed tick
 *    goes through the same toggles as a hand-made one, so unticking one is not a special case.
 */

import { Attention } from '../Attention';
import { DietStyle } from '../DietStyle';
import { DishKind } from '../DishKind';
import { Effort } from '../Effort';
import type {
    AttentionName,
    DietName,
    DishKindName,
    EffortName,
    MainIngredientName,
    OccasionName,
    TaggedLike,
} from '../kitchenTags';
import {
    attentionNameOf,
    dietNameOf,
    effortNameOf,
    mainIngredientsIn,
    occasionsIn,
} from '../kitchenTags';

/** The five tag dimensions, as a form holds them. */
export interface DishTagSelection {
    /** The animal proteins ticked. Always empty while {@link diet} is set. */
    readonly mainIngredients: readonly MainIngredientName[];
    /** What the dish leaves out, or `undefined`. Always `undefined` while proteins are ticked. */
    readonly diet: DietName | undefined;
    /** How much work it is, or `undefined`. */
    readonly effort: EffortName | undefined;
    /** Whether it needs tending, or `undefined`. */
    readonly attention: AttentionName | undefined;
    /** The occasions it suits. */
    readonly occasions: readonly OccasionName[];
}

/** Nothing ticked. What a blank registration form starts from. */
export const noTags: DishTagSelection = {
    mainIngredients: [],
    diet: undefined,
    effort: undefined,
    attention: undefined,
    occasions: [],
};

/**
 * The selection a dish's current tags amount to.
 *
 * ⚠ `Tag` **replaces all five dimensions at once, never a delta**, so a re-tag form that started
 * from nothing would silently strip every tag the parent did not re-enter. This is what makes the
 * re-tag form load the current state first.
 *
 * @param tagged The dish, as the registry sends it.
 * @returns The selection.
 */
export const selectionFrom = (tagged: TaggedLike): DishTagSelection => ({
    mainIngredients: mainIngredientsIn(tagged.mainIngredients),
    diet: dietNameOf(tagged.diet),
    effort: effortNameOf(tagged.effort),
    attention: attentionNameOf(tagged.attention),
    occasions: occasionsIn(tagged.occasions),
});

/**
 * The selection a tag proposal amounts to, for a parent to confirm or undo.
 *
 * The proposal carries no occasions dimension worth trusting on its own and no `kind`; it is exactly
 * the same shape as a dish for these five fields, so it goes through the same reader.
 *
 * @param proposal The proposal, straight off `Suggestions.For`.
 * @returns The selection to pre-tick.
 */
export const selectionFromProposal = (proposal: TaggedLike | undefined): DishTagSelection =>
    proposal ? selectionFrom(proposal) : noTags;

/**
 * Ticks or unticks one protein.
 *
 * Ticking one clears any diet claim, because a dish built on beef is not a dish that leaves meat
 * out. See the note at the top of this module.
 *
 * @param selection The selection now.
 * @param name The protein tapped.
 * @returns The selection after the tap.
 */
export const toggleMainIngredient = (
    selection: DishTagSelection,
    name: MainIngredientName
): DishTagSelection => {
    const present = selection.mainIngredients.includes(name);
    const mainIngredients = present
        ? selection.mainIngredients.filter(candidate => candidate !== name)
        : [...selection.mainIngredients, name];

    return {
        ...selection,
        mainIngredients,
        diet: mainIngredients.length > 0 ? undefined : selection.diet,
    };
};

/**
 * Sets or clears the diet claim.
 *
 * Setting one clears every protein, for the same reason as above. Tapping the claim that is already
 * set clears it, so a mis-tap is one tap to undo rather than a state with no way out.
 *
 * @param selection The selection now.
 * @param name The claim tapped, or `undefined` to clear it.
 * @returns The selection after the tap.
 */
export const setDiet = (
    selection: DishTagSelection,
    name: DietName | undefined
): DishTagSelection => {
    const diet = selection.diet === name ? undefined : name;
    return {
        ...selection,
        diet,
        mainIngredients: diet ? [] : selection.mainIngredients,
    };
};

/**
 * Sets or clears how much work the dish is.
 * @param selection The selection now.
 * @param name The step tapped, or `undefined` to clear it.
 * @returns The selection after the tap.
 */
export const setEffort = (
    selection: DishTagSelection,
    name: EffortName | undefined
): DishTagSelection => ({ ...selection, effort: selection.effort === name ? undefined : name });

/**
 * Sets or clears whether the dish needs tending.
 * @param selection The selection now.
 * @param name The option tapped, or `undefined` to clear it.
 * @returns The selection after the tap.
 */
export const setAttention = (
    selection: DishTagSelection,
    name: AttentionName | undefined
): DishTagSelection => ({
    ...selection,
    attention: selection.attention === name ? undefined : name,
});

/**
 * Ticks or unticks one occasion.
 * @param selection The selection now.
 * @param name The occasion tapped.
 * @returns The selection after the tap.
 */
export const toggleOccasion = (
    selection: DishTagSelection,
    name: OccasionName
): DishTagSelection => ({
    ...selection,
    occasions: selection.occasions.includes(name)
        ? selection.occasions.filter(candidate => candidate !== name)
        : [...selection.occasions, name],
});

/**
 * The diet claim as the value a command carries.
 * @param name The claim, or `undefined`.
 * @returns The enum member, `notStated` when nothing was claimed.
 */
export const dietValueOf = (name: DietName | undefined): DietStyle => {
    switch (name) {
        case 'vegetarian':
            return DietStyle.vegetarian;
        case 'vegan':
            return DietStyle.vegan;
        default:
            return DietStyle.notStated;
    }
};

/**
 * The effort as the value a command carries.
 * @param name The step, or `undefined`.
 * @returns The enum member, `unspecified` when nothing was chosen.
 */
export const effortValueOf = (name: EffortName | undefined): Effort => {
    switch (name) {
        case 'quickFix':
            return Effort.quickFix;
        case 'ordinary':
            return Effort.ordinary;
        case 'aheadOfTime':
            return Effort.aheadOfTime;
        case 'project':
            return Effort.project;
        default:
            return Effort.unspecified;
    }
};

/**
 * The attention as the value a command carries.
 * @param name The option, or `undefined`.
 * @returns The enum member, `unspecified` when nothing was chosen.
 */
export const attentionValueOf = (name: AttentionName | undefined): Attention => {
    switch (name) {
        case 'handsOn':
            return Attention.handsOn;
        case 'makesItself':
            return Attention.makesItself;
        default:
            return Attention.unspecified;
    }
};

/**
 * The dish kind as the value a command carries.
 * @param name The kind, or `undefined`.
 * @returns The enum member, `none` when nothing was chosen — which the server refuses, and says so.
 */
export const dishKindValueOf = (name: DishKindName | undefined): DishKind => {
    switch (name) {
        case 'dinner':
            return DishKind.dinner;
        case 'baking':
            return DishKind.baking;
        case 'drink':
            return DishKind.drink;
        case 'procedure':
            return DishKind.procedure;
        default:
            return DishKind.none;
    }
};

/**
 * Whether the registration form has enough in it to submit.
 *
 * ⚠ **An input affordance, not the validation rule.** `RegisterValidator` ships a *client-side*
 * `notEmpty` on `name` whose message is hard-coded English inside `@cratis/arc` — a Norwegian
 * household submitting a blank name would read `'name' must not be empty.` and never reach the
 * localized server message at all. Keeping the submit control disabled while the field is blank is
 * what stops that rule ever firing; the rules that matter — the unique-name constraint, the
 * meat-free-beside-a-protein refusal — still come back from the server, localized, and are rendered
 * exactly as worded.
 *
 * @param name What is currently typed in the name field.
 * @param kind The kind chosen, if any.
 * @returns True when the form can be sent.
 */
export const canRegister = (name: string, kind: DishKindName | undefined): boolean =>
    name.trim().length > 0 && kind !== undefined;

/**
 * Whether the tag-suggestion query may run.
 *
 * `ForValidator` is a `QueryValidator` with `name` **notEmpty** on it, so calling `Suggestions.For`
 * with a blank name fails client-side before the request leaves. Gate the query with this through
 * `For.when(...)` rather than letting it fail.
 *
 * @param name What is currently typed in the name field.
 * @returns True when a suggestion can be asked for.
 */
export const canSuggest = (name: string): boolean => name.trim().length > 0;

/** The longest a dish name may be, from `RegisterValidator`. The input's `maxLength` attribute. */
export const maximumNameLength = 60;

/** The longest an ingredient note may be, from `RegisterValidator`. The textarea's `maxLength`. */
export const maximumIngredientsLength = 2000;
