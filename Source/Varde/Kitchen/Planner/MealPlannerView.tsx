import {
    Button,
    Card,
    cn,
    EmptyState,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    pressable,
} from 'Components';
import strings, { format } from 'Strings';

import { DishTagChips } from '../DishTagChips';
import { formatDayAndMonth, formatWeekday, type DateParts } from '../kitchenDates';
import type { PlannerDay, PlannerEntry, RegistryRow } from './mealPlannerState';

import type { Locale } from 'Strings';

/** Props for {@link MealPlannerView}. */
export interface MealPlannerViewProps {
    /** The seven days, already joined by `plannerWeek`. */
    days: readonly PlannerDay[];
    /** The kitchen book, alphabetically. */
    registry: readonly RegistryRow[];
    /** The Monday the week starts on, for the heading. */
    monday: DateParts;
    /** The language being rendered, for `Intl` date formatting. */
    locale: Locale;
    /** The registry query has not answered yet. */
    loadingRegistry: boolean;
    /**
     * The plans have come back at least once, so an empty day really is an empty day.
     *
     * ⚠ Without this the grid is the most confident wrong answer in the application. `AllPlans`
     * defaults to `[]`, so a week nobody could fetch and a week nobody planned are the same array —
     * and unlike every other screen in this family, the columns had **no loading state at all** to
     * fall into. They drew seven ordinary days, each reading «Ingenting planlagt», each with a
     * working *Legg til* on it. The kitchen book below them showed «Henter kjøkkenboka» honestly,
     * which made it worse rather than better: a visible spinner on one panel certifies the panel
     * beside it as loaded.
     */
    plansHaveArrived: boolean;
    /** Neither the plans nor the book are coming. */
    hasNoAnswer: boolean;
    /** Asks the house for both again. */
    onTryAgain: () => void;
    /** Called when the week before is wanted. */
    onPreviousWeek: () => void;
    /** Called when the week after is wanted. */
    onNextWeek: () => void;
    /** Called when the household wants to come back to the week it is actually in. */
    onThisWeek: () => void;
    /** The week being shown is not the current one. */
    showBackToThisWeek: boolean;
    /** Called when a plan is tapped, to move or clear it. */
    onOpenPlan: (entry: PlannerEntry) => void;
    /** Called when something should be planned on a day. */
    onPlanOn: (day: PlannerDay) => void;
    /** Called when a dish row is tapped. */
    onOpenDish: (dish: RegistryRow) => void;
    /** Called when a new dish should be written into the book. */
    onRegisterDish: () => void;
    /** A command that came back refused, in the server's words. */
    error?: string;
}

/** One column of the planner's week. */
const PlannerColumn = ({
    day,
    locale,
    plansHaveArrived,
    onOpenPlan,
    onPlanOn,
}: {
    day: PlannerDay;
    locale: Locale;
    plansHaveArrived: boolean;
    onOpenPlan: (entry: PlannerEntry) => void;
    onPlanOn: (day: PlannerDay) => void;
}) => (
    <Card padding='sm' className={cn('flex flex-col gap-2', day.isPast && 'opacity-70')}>
        <div className='flex items-baseline justify-between gap-2'>
            <h3 className='text-home-body-s font-bold text-home-text-primary'>
                {formatWeekday(day.date, locale)}
            </h3>
            <span className='text-home-caption text-home-text-tertiary'>
                {formatDayAndMonth(day.date, locale)}
            </span>
        </div>

        {day.planned.length === 0 ? (
            /* Nothing at all until the plans have landed — never «Ingenting planlagt», which is a
               statement about the household's week and not about this screen's luck with the
               network. The same refusal `ShowcasePage` makes about a balance: an unanswered query
               is drawn as no figure, not as a nought. */
            plansHaveArrived && (
                <p className='text-home-caption text-home-text-tertiary'>
                    {strings.kitchen.week.nothingPlanned}
                </p>
            )
        ) : (
            <PlainList className='flex flex-col gap-1.5'>
                {day.planned.map(entry => (
                    <li key={entry.key}>
                        <button
                            type='button'
                            onClick={() => onOpenPlan(entry)}
                            aria-label={format(strings.kitchen.plan.entryTitle, { name: entry.name })}
                            className={cn(
                                'w-full min-h-tap rounded-home-md bg-home-subtle px-3 py-2 text-left',
                                'home-focus-ring border border-transparent hover:border-home-border-default',
                                pressable
                            )}
                        >
                            <span className='block text-home-body-s font-semibold text-home-text-primary'>
                                {entry.name}
                            </span>
                            <DishTagChips tags={entry.tags} className='mt-1 flex flex-wrap gap-1' />
                        </button>
                    </li>
                ))}
            </PlainList>
        )}

        {!day.isPast && (
            <Button
                variant='ghost'
                size='sm'
                iconLeft='plus'
                className='mt-auto'
                onClick={() => onPlanOn(day)}
            >
                {strings.kitchen.plan.add}
            </Button>
        )}
    </Card>
);

/**
 * The parent's planner: the same week, denser, with the kitchen book beside it.
 *
 * The authoring controls are first-class here rather than inline, which is the whole reason this
 * screen is separate from `/house/meals` — that one is read by everybody standing at the tablet and
 * must stay readable; this one may look like admin software.
 *
 * It draws **plans only**. What was actually made belongs to the week view, and putting the two side
 * by side on a screen whose job is authoring would invite exactly the comparison this module refuses
 * to support.
 */
export const MealPlannerView = ({
    days,
    registry,
    monday,
    locale,
    loadingRegistry,
    plansHaveArrived,
    hasNoAnswer,
    onTryAgain,
    onPreviousWeek,
    onNextWeek,
    onThisWeek,
    showBackToThisWeek,
    onOpenPlan,
    onPlanOn,
    onOpenDish,
    onRegisterDish,
    error,
}: MealPlannerViewProps) => {
    const planner = strings.kitchen.planner;
    const week = strings.kitchen.week;

    return (
        <div className='flex flex-col gap-6'>
            <PageHeader
                title={planner.title}
                subtitle={planner.subtitle}
                actions={
                    <Button variant='primary' size='md' iconLeft='plus' onClick={onRegisterDish}>
                        {strings.kitchen.register.open}
                    </Button>
                }
            />

            {error && (
                <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                    {error}
                </p>
            )}

            {/* The adult sentence here, not the child one: this screen is `/parent/meals` and the
                person reading it has an address bar and knows what a server is. */}
            {hasNoAnswer && <NoAnswerNotice stale={false} onTryAgain={onTryAgain} />}

            <section className='flex flex-col gap-3'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <h2 className='text-home-title-s font-bold text-home-text-primary'>
                        {planner.weekHeading}
                    </h2>
                    <div className='flex flex-wrap items-center gap-2'>
                        <span className='text-home-body-s text-home-text-secondary'>
                            {formatDayAndMonth(monday, locale)}
                        </span>
                        <Button
                            variant='secondary'
                            size='sm'
                            iconLeft='chevron-left'
                            onClick={onPreviousWeek}
                        >
                            {week.previous}
                        </Button>
                        {showBackToThisWeek && (
                            <Button variant='ghost' size='sm' onClick={onThisWeek}>
                                {week.thisWeek}
                            </Button>
                        )}
                        <Button
                            variant='secondary'
                            size='sm'
                            iconRight='chevron-right'
                            onClick={onNextWeek}
                        >
                            {week.next}
                        </Button>
                    </div>
                </div>

                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7'>
                    {days.map(day => (
                        <PlannerColumn
                            key={day.key}
                            plansHaveArrived={plansHaveArrived}
                            day={day}
                            locale={locale}
                            onOpenPlan={onOpenPlan}
                            onPlanOn={onPlanOn}
                        />
                    ))}
                </div>
            </section>

            <section className='flex flex-col gap-3'>
                <h2 className='text-home-title-s font-bold text-home-text-primary'>
                    {planner.registryHeading}
                </h2>

                {registry.length === 0 ? (
                    <EmptyState
                        icon={loadingRegistry ? 'clock' : 'basket'}
                        title={loadingRegistry ? planner.loading : planner.registryEmpty}
                    />
                ) : (
                    <PlainList className='grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3'>
                        {registry.map(dish => (
                            <li key={dish.id}>
                                <button
                                    type='button'
                                    onClick={() => onOpenDish(dish)}
                                    aria-label={format(planner.openDish, { name: dish.name })}
                                    className={cn(
                                        'w-full min-h-tap rounded-home-lg border border-home-border-subtle',
                                        'bg-home-surface px-4 py-3 text-left home-focus-ring',
                                        'hover:bg-home-subtle',
                                        pressable
                                    )}
                                >
                                    <span className='block text-home-body font-semibold text-home-text-primary'>
                                        {dish.name}
                                    </span>
                                    <DishTagChips
                                        tags={dish.tags}
                                        withOccasions
                                        className='mt-1.5 flex flex-wrap gap-1'
                                    />
                                </button>
                            </li>
                        ))}
                    </PlainList>
                )}
            </section>
        </div>
    );
};
