import { Chip } from 'Components';
import strings from 'Strings';

import type { DishTagNames } from './kitchenTags';
import { isUntagged } from './kitchenTags';

/** Props for {@link DishTagChips}. */
export interface DishTagChipsProps {
    /** The tags to draw, already decomposed out of the masks by `kitchenTags`. */
    tags: DishTagNames;
    /** Chip size. `sm` in a calendar column, `md` in a sheet. Defaults to `'sm'`. */
    size?: 'sm' | 'md';
    /**
     * Draw the occasions too. Defaults to `false`.
     *
     * A calendar entry does not carry an occasion mask at all, and on the registry rows the
     * occasions are the least useful thing about a Tuesday dinner — they earn their space in the
     * dish sheet and the memory lists, which is where this is turned on.
     */
    withOccasions?: boolean;
    className?: string;
}

/**
 * A dish's tags, as a row of chips.
 *
 * Reads only from {@link DishTagNames}, so every bit test has already happened in `kitchenTags` and
 * nothing here decides anything — which is what lets the decomposition be specified without a DOM.
 *
 * Every chip is `neutral`. The tone scale exists for status (`due`, `done`, `overdue`), and a tag is
 * not a status: colouring "meat" differently from "meat-free" would put a verdict on a description,
 * which is the one thing this module is built not to do.
 *
 * An untagged dish draws nothing rather than a row of "unspecified" chips. The registry is filled in
 * as the household learns — a dish is typically made five times before anyone gets round to tagging
 * it — so blank is the ordinary state, not a fault to report.
 */
export const DishTagChips = ({
    tags,
    size = 'sm',
    withOccasions = false,
    className,
}: DishTagChipsProps) => {
    if (isUntagged(tags)) return undefined;

    const dish = strings.kitchen.dish;

    return (
        <div className={className ?? 'flex flex-wrap gap-1.5'}>
            {tags.mainIngredients.map(name => (
                <Chip key={name} size={size}>
                    {dish.mainIngredient[name]}
                </Chip>
            ))}
            {tags.diet && <Chip size={size}>{dish.diet[tags.diet]}</Chip>}
            {tags.effort && <Chip size={size}>{dish.effort[tags.effort]}</Chip>}
            {tags.attention && <Chip size={size}>{dish.attention[tags.attention]}</Chip>}
            {withOccasions &&
                tags.occasions.map(name => (
                    <Chip key={name} size={size}>
                        {dish.occasion[name]}
                    </Chip>
                ))}
        </div>
    );
};
