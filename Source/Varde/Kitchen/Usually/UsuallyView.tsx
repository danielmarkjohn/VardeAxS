import {
    Card,
    EmptyState,
    PageHeader,
    PlainList,
} from 'Components';
import strings, { format } from 'Strings';

import { DishTagChips } from '../DishTagChips';
import type { RememberedCard } from './usuallyState';

/** One of the three lists, with the heading it is drawn under. */
export interface MemoryList {
    /** The React key, and what the list is called in the locale tree. */
    readonly key: 'atThisTimeOfYear' | 'notForALongTime' | 'mostOften';
    /** The dishes on it, already capped at ten. */
    readonly dishes: readonly RememberedCard[];
    /** The query has not answered yet. */
    readonly loading: boolean;
}

/** Props for {@link UsuallyView}. */
export interface UsuallyViewProps {
    /** The lists to draw, in the order they are read. */
    lists: readonly MemoryList[];
}

/**
 * What the household's own history says about a dish, in one line under its name.
 *
 * ⚠ Never printed for a dish that has never been made. `everMade` is the whole guard: at zero
 * makings `weeksSinceLastMade` is a placeholder and `lastMadeOn` is the year 1.
 */
const HistoryLine = ({ dish }: { dish: RememberedCard }) => {
    const usually = strings.kitchen.usually;

    if (!dish.everMade) {
        return <span className='text-home-caption text-home-text-tertiary'>{usually.neverMade}</span>;
    }

    const times =
        dish.timesMade === 1 ? usually.onceMade : format(usually.timesMade, { count: dish.timesMade ?? 0 });

    const since =
        (dish.weeksSinceLastMade ?? 0) < 1
            ? usually.lastMadeThisWeek
            : format(usually.lastMade, { weeks: dish.weeksSinceLastMade ?? 0 });

    return (
        <span className='text-home-caption text-home-text-tertiary'>
            {times}
            <span aria-hidden='true'>{' — '}</span>
            {since}
        </span>
    );
};

/** One of the three lists. */
const MemoryColumn = ({ list }: { list: MemoryList }) => {
    const usually = strings.kitchen.usually;

    return (
        <Card padding='sm' className='flex flex-col gap-3'>
            <h3 className='text-home-body-l font-bold text-home-text-primary'>{usually[list.key]}</h3>

            {list.dishes.length === 0 ? (
                <EmptyState
                    size='sm'
                    icon={list.loading ? 'clock' : 'utensils'}
                    title={list.loading ? strings.kitchen.planner.loading : usually.nothingYet}
                />
            ) : (
                <PlainList className='flex flex-col gap-2'>
                    {list.dishes.map(dish => (
                        <li key={dish.key} className='rounded-home-md bg-home-subtle px-3 py-2'>
                            <span className='block text-home-body-s font-semibold text-home-text-primary'>
                                {dish.name}
                            </span>
                            <HistoryLine dish={dish} />
                            <DishTagChips
                                tags={dish.tags}
                                withOccasions
                                className='mt-1.5 flex flex-wrap gap-1'
                            />
                        </li>
                    ))}
                </PlainList>
            )}
        </Card>
    );
};

/**
 * The institutional-memory screen: what the household usually has.
 *
 * Three lists of at most ten, side by side on a wide screen and stacked on a phone. Ten fits and gets
 * read; the eleventh never does.
 *
 * It leads with a `PageHeader` because it is a route — `/house/usually` — rather than the panel it
 * started as. That is not cosmetic: every other screen in the shell opens with the `h1` `PageHeader`
 * draws, and a route whose first heading is an `h2` puts a hole in the document outline of the one
 * app in the house that a child navigates by listening to.
 *
 * Nothing here is a recommendation and nothing is ranked against anything but itself — "not for a
 * long time" is a fact about the diary, not a suggestion that the household has been neglecting
 * something. The phrasing carries that: `{count} times`, `last time {weeks} weeks ago`, and no verb
 * addressed to anybody.
 *
 * ⚠ **The fourth list is still missing, and it is the headline one** — but it is no longer blocked.
 * "What do we usually have at Christmas" is `ForOccasion`, and when this panel was built the
 * generated proxy had dropped its enum parameter entirely: no `ForOccasionParameters`, an empty
 * `parameterDescriptors`, and a `use(sorting?)` with nowhere to put the value. Every call was
 * answered `MissingArgumentForQuery`, so the screen shipped three lists rather than four broken ones.
 *
 * That is fixed. `ForOccasion` now takes the `DishOccasions` mask the read model already carries,
 * which the generator does emit, and `ForOccasionParameters { occasion: number }` exists. A mask is
 * also the better question: "jul eller bursdag" is one call rather than two.
 *
 * What remains is to draw it — a fourth section, and a way for the household to choose the occasion.
 */
export const UsuallyView = ({ lists }: UsuallyViewProps) => (
    <div className='flex flex-col gap-4'>
        <PageHeader title={strings.kitchen.usually.heading} />

        <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
            {lists.map(list => (
                <MemoryColumn key={list.key} list={list} />
            ))}
        </div>
    </div>
);
