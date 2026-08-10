import { cn, pressable, transitionFast } from 'Components';
import strings from 'Strings';

import {
    allMainIngredientNames,
    allOccasionNames,
    type AttentionName,
    type DietName,
    type EffortName,
} from '../kitchenTags';
import {
    setAttention,
    setDiet,
    setEffort,
    toggleMainIngredient,
    toggleOccasion,
    type DishTagSelection,
} from './dishTagsState';

/** One option in a toggle group. */
interface TagOption {
    /** The value the group reports back. */
    readonly value: string;
    /** What it is called. */
    readonly label: string;
    /** Whether it is currently chosen. */
    readonly selected: boolean;
}

/**
 * A row of tappable tags.
 *
 * Buttons rather than checkboxes because every one of these is at least a 44 px target and a native
 * checkbox is nowhere near that on a tablet. `aria-pressed` carries the state, which is the right
 * role for a toggle whose group is not a single-answer question — and for the two dimensions that
 * *are* single-answer, tapping the chosen one clears it, so a mis-tap is one tap to undo.
 */
const TagToggles = ({
    label,
    options,
    onToggle,
}: {
    label: string;
    options: readonly TagOption[];
    onToggle: (value: string) => void;
}) => (
    <div className='flex flex-col gap-2'>
        <span className='text-home-caption font-bold uppercase tracking-[0.07em] text-home-text-tertiary'>
            {label}
        </span>
        <div role='group' aria-label={label} className='flex flex-wrap gap-2'>
            {options.map(option => (
                <button
                    key={option.value}
                    type='button'
                    aria-pressed={option.selected}
                    onClick={() => onToggle(option.value)}
                    className={cn(
                        'inline-flex min-h-tap items-center rounded-home-pill border-2 px-4',
                        'text-home-body-s font-semibold',
                        transitionFast,
                        pressable,
                        'home-focus-ring',
                        option.selected
                            ? 'border-home-primary-500 bg-home-primary-500 text-home-primary-on'
                            : 'border-home-border-default bg-home-surface text-home-text-secondary hover:bg-home-subtle'
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    </div>
);

/** Props for {@link DishTagFields}. */
export interface DishTagFieldsProps {
    /** The five dimensions as they currently stand. */
    selection: DishTagSelection;
    /** Called with the selection after every tap. */
    onChange: (selection: DishTagSelection) => void;
}

/**
 * The five tag dimensions, as a parent ticks them.
 *
 * ⚠ **"Vegan and beef" is unpickable, not merely rejected.** Ticking a protein clears the diet claim
 * and choosing a diet clears the proteins — the transition, not the render, is what enforces it, so
 * the rule lives in `dishTagsState` where it can be specified without a DOM.
 *
 * `Effort` is drawn as an ordered row, quickest first, because it is a scale rather than a bag:
 * `QuickFix → Ordinary → AheadOfTime → Project`. `Attention` sits beside it as its own question and
 * not as a fifth step, because fårikål is three hours long and ten minutes of work, and collapsing
 * the two axes would file the easiest dinner of the week under "long".
 */
export const DishTagFields = ({ selection, onChange }: DishTagFieldsProps) => {
    const dish = strings.kitchen.dish;

    const effortOrder: readonly EffortName[] = ['quickFix', 'ordinary', 'aheadOfTime', 'project'];
    const attentionOrder: readonly AttentionName[] = ['handsOn', 'makesItself'];
    const dietOrder: readonly DietName[] = ['vegetarian', 'vegan'];

    return (
        <div className='flex flex-col gap-5'>
            <TagToggles
                label={dish.mainIngredientLabel}
                options={allMainIngredientNames.map(name => ({
                    value: name,
                    label: dish.mainIngredient[name],
                    selected: selection.mainIngredients.includes(name),
                }))}
                onToggle={value =>
                    onChange(
                        toggleMainIngredient(
                            selection,
                            value as (typeof allMainIngredientNames)[number]
                        )
                    )
                }
            />

            <TagToggles
                label={dish.dietLabel}
                options={dietOrder.map(name => ({
                    value: name,
                    label: dish.diet[name],
                    selected: selection.diet === name,
                }))}
                onToggle={value => onChange(setDiet(selection, value as DietName))}
            />

            <TagToggles
                label={dish.effortLabel}
                options={effortOrder.map(name => ({
                    value: name,
                    label: dish.effort[name],
                    selected: selection.effort === name,
                }))}
                onToggle={value => onChange(setEffort(selection, value as EffortName))}
            />

            <TagToggles
                label={dish.attentionLabel}
                options={attentionOrder.map(name => ({
                    value: name,
                    label: dish.attention[name],
                    selected: selection.attention === name,
                }))}
                onToggle={value => onChange(setAttention(selection, value as AttentionName))}
            />

            <TagToggles
                label={dish.occasionLabel}
                options={allOccasionNames.map(name => ({
                    value: name,
                    label: dish.occasion[name],
                    selected: selection.occasions.includes(name),
                }))}
                onToggle={value =>
                    onChange(toggleOccasion(selection, value as (typeof allOccasionNames)[number]))
                }
            />
        </div>
    );
};
