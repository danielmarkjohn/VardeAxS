import { DietStyle } from '../../../DietStyle';
import { Effort } from '../../../Effort';
import { LastHad } from '../../../LastHad';
import { MainIngredient } from '../../../MainIngredient';
import type { DinnerOptionLike, DinnerTonightLike } from '../../tonightState';

/*
 * Builders for the shortlist specs. Plain object literals rather than constructed read models: the
 * shapes in `tonightState` are declared structurally for exactly this reason, so a spec never has to
 * boot Arc or mint a `Guid` to say what a soup looks like.
 *
 * The dish names are Norwegian because they are what the household actually eats.
 */

/** The day the server answered for. 10 March 2026, a Tuesday — a weeknight, which is the point. */
export const today = { year: 2026, month: 3, day: 10 };

/** A dish id stable enough for a spec to name the same dish twice. */
export const dishId = (ordinal: number): string =>
    `00000000-0000-0000-0000-${ordinal.toString().padStart(12, '0')}`;

/** A dinner that makes itself, with everything filled in, so a spec states only what it is about. */
export const anOption = (overrides: Partial<DinnerOptionLike> = {}): DinnerOptionLike => ({
    dish: dishId(1),
    name: 'Fårikål',
    mainIngredients: MainIngredient.lamb,
    diet: DietStyle.notStated,
    effort: Effort.aheadOfTime,
    lastHad: LastHad.notForAWhile,
    weeksSinceLastMade: 9,
    ...overrides,
});

/** A whole answer, arrived. */
export const aShortlist = (overrides: Partial<DinnerTonightLike> = {}): DinnerTonightLike => ({
    on: today,
    dinnersInTheBook: 12,
    options: [anOption()],
    ...overrides,
});
