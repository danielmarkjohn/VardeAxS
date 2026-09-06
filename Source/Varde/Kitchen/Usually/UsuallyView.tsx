import { Button, Card, EmptyState, PageHeader, PlainList } from 'Components';
import strings, { format } from 'Strings';

import { DishTagChips } from '../DishTagChips';
import type { OccasionName } from '../kitchenTags';
import type { RememberedCard } from './usuallyState';

/** One of the three lists that need no input, with the heading it is drawn under. */
export interface MemoryList {
    /** The React key, and what the list is called in the locale tree. */
    readonly key: 'atThisTimeOfYear' | 'notForALongTime' | 'mostOften';
    /** The dishes on it, already capped at ten. */
    readonly dishes: readonly RememberedCard[];
    /** The query has not answered yet, within its deadline. */
    readonly loading: boolean;
    /** The query passed its deadline without answering. */
    readonly unreachable: boolean;
}

/** The fourth list — the one that answers a question the household asked. */
export interface OccasionMemory {
    /**
     * The occasions being asked about, already decomposed off the mask.
     *
     * Several at once is an ordinary answer rather than an exotic one: `ForOccasion` takes a mask so
     * that "jul eller bursdag" is one call. Never a named combination — `occasionsIn` sees to that.
     */
    readonly occasions: readonly OccasionName[];
    /** The dishes that occasion has a history of, already capped at ten. */
    readonly dishes: readonly RememberedCard[];
    /** The query has not answered yet, within its deadline. */
    readonly loading: boolean;
    /** The query passed its deadline without answering. */
    readonly unreachable: boolean;
    /** Opens the occasion picker. */
    readonly onChoose: () => void;
}

/** Props for {@link UsuallyView}. */
export interface UsuallyViewProps {
    /** The headline list, and the occasion it is answering about. */
    occasion: OccasionMemory;
    /** The lists that need no input, in the order they are read. */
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
        return (
            <span className='text-home-caption text-home-text-tertiary'>
                {usually.neverMade}
            </span>
        );
    }

    const times =
        dish.timesMade === 1
            ? usually.onceMade
            : format(usually.timesMade, { count: dish.timesMade ?? 0 });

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

/** One dish on any of the four lists. */
const DishLine = ({ dish }: { dish: RememberedCard }) => (
    <li className='rounded-home-md bg-home-subtle px-3 py-2'>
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
);

/** What a list says when it is empty or still waiting; an unreachable list makes no claim. */
const NothingOnIt = ({
    loading,
    unreachable,
}: {
    loading: boolean;
    unreachable: boolean;
}) => {
    if (unreachable) return null;

    return (
        <EmptyState
            size='sm'
            icon={loading ? 'clock' : 'utensils'}
            title={
                loading
                    ? strings.kitchen.planner.loading
                    : strings.kitchen.usually.nothingYet
            }
        />
    );
};

/** One of the three lists that need no input. */
const MemoryColumn = ({ list }: { list: MemoryList }) => (
    <Card padding='sm' className='flex flex-col gap-3'>
        {/* An `h2`, not an `h3`. The `PageHeader` below draws the route's `h1` and nothing else
            on this screen is a heading, so an `h3` here skipped a level. */}
        <h2 className='text-home-body-l font-bold text-home-text-primary'>
            {strings.kitchen.usually[list.key]}
        </h2>

        {list.dishes.length === 0 ? (
            <NothingOnIt loading={list.loading} unreachable={list.unreachable} />
        ) : (
            <PlainList
                ariaLabel={strings.kitchen.usually[list.key]}
                className='flex flex-col gap-2'
            >
                {list.dishes.map((dish) => (
                    <DishLine key={dish.key} dish={dish} />
                ))}
            </PlainList>
        )}
    </Card>
);

/**
 * The fourth list, and the one control it costs.
 *
 * Full width and above the other three, because it is the question the module exists to answer and
 * the only one on the screen that anybody had to ask. The heading names the occasion, so the card
 * reads as a sentence — *Det vi pleier å ha — Jul* — rather than as a filter applied to something.
 *
 * ⚠ The control beside it opens a picker; it is not a select, and the reasoning for that lives in
 * {@link OccasionPickerSheet} where a later editor will be standing when they reach for one.
 */
const OccasionColumn = ({ occasion }: { occasion: OccasionMemory }) => {
    const usually = strings.kitchen.usually;
    const asked = occasion.occasions
        .map((name) => strings.kitchen.dish.occasion[name])
        .join(', ');

    return (
        <Card padding='sm' className='flex flex-col gap-3'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
                <h2 className='text-home-body-l font-bold text-home-text-primary'>
                    {format(usually.forOccasion, { occasion: asked })}
                </h2>

                <Button
                    variant='secondary'
                    size='child'
                    pill
                    iconLeft='calendar'
                    aria-label={format(usually.chooseOccasionLabel, { occasion: asked })}
                    onClick={occasion.onChoose}
                >
                    {usually.chooseOccasion}
                </Button>
            </div>

            {occasion.dishes.length === 0 ? (
                <NothingOnIt
                    loading={occasion.loading}
                    unreachable={occasion.unreachable}
                />
            ) : (
                <PlainList
                    ariaLabel={format(usually.forOccasion, { occasion: asked })}
                    className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'
                >
                    {occasion.dishes.map((dish) => (
                        <DishLine key={dish.key} dish={dish} />
                    ))}
                </PlainList>
            )}
        </Card>
    );
};

/**
 * The institutional-memory screen: what the household usually has.
 *
 * Four lists of at most ten. The occasion list runs the full width at the top; the other three sit
 * side by side on a wide screen and stack on a phone. Ten fits and gets read; the eleventh never
 * does.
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
 * ⚠ **The occasion list is the headline one, and it goes first for that reason.** "What do we
 * usually have at Christmas" is the sentence the whole module was built around, and `ForOccasion` is
 * the query that answers it — in one call, because its argument is a mask. It was undrawable for a
 * while: the generator dropped the enum parameter, leaving an empty `parameterDescriptors` and a
 * `use(sorting?)` with nowhere to put a value, so every call came back `MissingArgumentForQuery`.
 * That is fixed — the argument is a `DishOccasions`, and `ForOccasionParameters { occasion: number }`
 * exists — and the list is drawn here. How the household picks the occasion, and why it is not a
 * dropdown, is written in {@link OccasionPickerSheet}.
 */
export const UsuallyView = ({ occasion, lists }: UsuallyViewProps) => (
    <div className='flex flex-col gap-4'>
        <PageHeader title={strings.kitchen.usually.heading} />

        <OccasionColumn occasion={occasion} />

        <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
            {lists.map((list) => (
                <MemoryColumn key={list.key} list={list} />
            ))}
        </div>
    </div>
);
