import { useEffect, useState } from 'react';

import { Button, Sheet, fieldLabel } from 'Components';
import strings from 'Strings';

import { DishTagChips } from '../DishTagChips';
import { mainIngredientMaskOf, occasionMaskOf } from '../kitchenTags';
import { DishTagFields } from './DishTagFields';
import {
    attentionValueOf,
    dietValueOf,
    effortValueOf,
    type DishTagSelection,
} from './dishTagsState';
import type { RegistryRow } from './mealPlannerState';

/** Everything a `Tag` command needs, assembled by the sheet and executed by the page. */
export interface DishRetagging {
    /** The dish being re-tagged. */
    readonly dishId: string;
    /** The protein mask. */
    readonly mainIngredients: ReturnType<typeof mainIngredientMaskOf>;
    /** What it leaves out. */
    readonly diet: ReturnType<typeof dietValueOf>;
    /** How much work it is. */
    readonly effort: ReturnType<typeof effortValueOf>;
    /** Whether it needs tending. */
    readonly attention: ReturnType<typeof attentionValueOf>;
    /** The occasion mask. */
    readonly occasions: ReturnType<typeof occasionMaskOf>;
}

/** Props for {@link DishSheet}. */
export interface DishSheetProps {
    /** Whether the sheet is up. */
    open: boolean;
    /** Called when it is dismissed. */
    onClose: () => void;
    /** The dish being looked at. */
    dish: RegistryRow | undefined;
    /** The command is in flight. */
    busy: boolean;
    /** What the server said when it refused, in its own words. */
    error?: string;
    /** Called with everything `Tag` needs. */
    onRetag: (retagging: DishRetagging) => void;
}

/** One immutable fact about a dish, printed rather than offered as a field. */
const Fact = ({ label, value }: { label: string; value: string }) => (
    <div className='flex flex-col gap-1'>
        <span className={fieldLabel}>{label}</span>
        <span className='text-home-body text-home-text-primary'>{value}</span>
    </div>
);

/**
 * One dish out of the kitchen book, and the one thing about it that can still change.
 *
 * ⚠ **Name, kind and ingredient note are printed, not edited, and there is no delete and no retire.**
 * That is the design, not a gap:
 *
 * • The **name** is the identity `UniqueDishNameConstraint` guards, and it is the word the household
 *   says out loud. A rename has to answer whether every past making follows the name or stays with
 *   the entry — a question worth deciding deliberately, not one to answer by adding a text field.
 * • The **kind** decides whether a dish reaches the balance engine at all. Changing `Baking` to
 *   `Dinner` silently rewrites months of what the engine has been saying, with no event recording
 *   that anything changed.
 * • The **ingredient note** is only ever an input to tag suggestion and a note to the cook, and an
 *   edit command for it is the exact seam a full recipe editor grows out of.
 *
 * ⚠ **`Tag` replaces all five dimensions at once, never a delta.** The form therefore loads the
 * dish's current tags and posts the complete set — starting from a blank selection would silently
 * strip everything the parent did not happen to re-enter.
 */
export const DishSheet = ({ open, onClose, dish, busy, error, onRetag }: DishSheetProps) => {
    const planner = strings.kitchen.planner;
    const register = strings.kitchen.register;
    const strings_dish = strings.kitchen.dish;

    const [editing, setEditing] = useState(false);
    const [tags, setTags] = useState<DishTagSelection>({
        mainIngredients: [],
        diet: undefined,
        effort: undefined,
        attention: undefined,
        occasions: [],
    });

    useEffect(() => {
        if (!open || !dish) {
            setEditing(false);
            return;
        }
        setEditing(false);
        setTags(dish.tags);
    }, [open, dish]);

    if (!dish) return undefined;

    const kindLabel = dish.kind ? strings_dish.kind[dish.kind] : strings_dish.notSaid;

    return (
        <Sheet
            open={open}
            onClose={onClose}
            title={dish.name}
            side='right'
            footer={
                <div className='flex flex-wrap justify-end gap-3'>
                    <Button variant='ghost' size='md' onClick={onClose}>
                        {planner.close}
                    </Button>
                    {editing ? (
                        <Button
                            variant='primary'
                            size='md'
                            loading={busy}
                            disabled={busy}
                            onClick={() =>
                                onRetag({
                                    dishId: dish.id,
                                    mainIngredients: mainIngredientMaskOf(tags.mainIngredients),
                                    diet: dietValueOf(tags.diet),
                                    effort: effortValueOf(tags.effort),
                                    attention: attentionValueOf(tags.attention),
                                    occasions: occasionMaskOf(tags.occasions),
                                })
                            }
                        >
                            {register.saveTags}
                        </Button>
                    ) : (
                        <Button
                            variant='secondary'
                            size='md'
                            iconLeft='pencil'
                            onClick={() => setEditing(true)}
                        >
                            {planner.retag}
                        </Button>
                    )}
                </div>
            }
        >
            <div className='flex flex-col gap-5'>
                {error && (
                    <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                        {error}
                    </p>
                )}

                <section className='flex flex-col gap-4'>
                    <span className={fieldLabel}>{planner.fixed}</span>
                    <Fact label={strings_dish.name} value={dish.name} />
                    <Fact label={strings_dish.kindLabel} value={kindLabel} />
                    <Fact
                        label={strings_dish.ingredients}
                        value={dish.ingredients.trim() || strings_dish.noIngredients}
                    />
                </section>

                {editing ? (
                    <DishTagFields selection={tags} onChange={setTags} />
                ) : (
                    <DishTagChips tags={dish.tags} size='md' withOccasions />
                )}
            </div>
        </Sheet>
    );
};
