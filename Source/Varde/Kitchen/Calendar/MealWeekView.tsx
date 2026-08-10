import type { ReactNode } from 'react';

import { Button, Card, Chip, EmptyState, PageHeader, cardSurface, cn, pressable } from 'Components';
import strings, { format } from 'Strings';

import { DishTagChips } from '../DishTagChips';
import { formatDayAndMonth, formatWeekday, type DateParts } from '../kitchenDates';
import type { BalanceStrip, MealDay, MealEntry, ObservationLine } from './mealWeekState';
import { affordancesFor } from './mealWeekState';

import type { Locale } from 'Strings';

/** Props for {@link MealWeekView}. */
export interface MealWeekViewProps {
    /** The seven columns, already built by `mealWeekDays`. */
    days: readonly MealDay[];
    /** What the strip under the grid says. */
    strip: BalanceStrip;
    /** The Monday and Sunday, for the heading. */
    from: DateParts | undefined;
    /** The Sunday. */
    to: DateParts | undefined;
    /** The language being rendered, for `Intl` date formatting. */
    locale: Locale;
    /** The week is still on its way. */
    loading: boolean;
    /**
     * Draw the authoring controls.
     *
     * A rendering hint and nothing else — every command behind these controls carries its own
     * `Roles` on the server, so a child who reached one anyway would be refused there. Hiding them
     * is a kindness, not a boundary.
     */
    canAuthor: boolean;
    /** Called when the week before is wanted. */
    onPreviousWeek: () => void;
    /** Called when the week after is wanted. */
    onNextWeek: () => void;
    /** Called when the household wants to come back to the week it is actually in. */
    onThisWeek: () => void;
    /** The week being shown is not the current one, so the way back is worth offering. */
    showBackToThisWeek: boolean;
    /** Called when a parent opens a planned entry, to move or clear it. */
    onOpenPlan: (day: MealDay, entry: MealEntry) => void;
    /** Called when a parent wants to put something on a day. */
    onPlanOn: (day: MealDay) => void;
    /** Called when a parent wants to write up what was made on a day. */
    onWriteUpOn: (day: MealDay) => void;
    /** A command that came back refused, in the server's words. */
    error?: string;
    /** What goes under the strip — the memory lists, which share this screen rather than a route. */
    footer?: ReactNode;
}

const observationText = (line: ObservationLine): string => {
    const balance = strings.kitchen.balance;

    const fact =
        line.fact === 'plentyOfLately'
            ? format(balance.fact.plentyOfLately, { count: line.count })
            : line.fact === 'notForAWhile'
              ? format(balance.fact.notForAWhile, { weeks: line.weeks })
              : balance.fact.noneYetThisWeek;

    return format(balance.line, { subject: balance.subject[line.subject], fact });
};

/** One dish in a day column, with its chips under it. */
const EntryRow = ({
    entry,
    onOpen,
}: {
    entry: MealEntry;
    onOpen?: () => void;
}) => {
    const body = (
        <>
            <span className='block text-home-body-s font-semibold text-home-text-primary'>
                {entry.name}
            </span>
            <DishTagChips tags={entry.tags} className='mt-1 flex flex-wrap gap-1' />
        </>
    );

    if (!onOpen) {
        return <li className='rounded-home-md bg-home-subtle px-3 py-2'>{body}</li>;
    }

    return (
        <li>
            <button
                type='button'
                onClick={onOpen}
                aria-label={format(strings.kitchen.plan.entryTitle, { name: entry.name })}
                className={cn(
                    'w-full min-h-tap rounded-home-md bg-home-subtle px-3 py-2 text-left',
                    'home-focus-ring border border-transparent hover:border-home-border-default',
                    pressable
                )}
            >
                {body}
            </button>
        </li>
    );
};

/** One column of the week. */
const DayColumn = ({
    day,
    locale,
    canAuthor,
    onOpenPlan,
    onPlanOn,
    onWriteUpOn,
}: {
    day: MealDay;
    locale: Locale;
    canAuthor: boolean;
    onOpenPlan: (day: MealDay, entry: MealEntry) => void;
    onPlanOn: (day: MealDay) => void;
    onWriteUpOn: (day: MealDay) => void;
}) => {
    const week = strings.kitchen.week;
    const offers = affordancesFor(day);

    return (
        <Card
            padding='sm'
            tone={day.isToday ? 'primary' : 'surface'}
            className={cn('flex flex-col gap-3', day.isPast && 'opacity-80')}
        >
            <div className='flex items-baseline justify-between gap-2'>
                <h3 className='text-home-body font-bold text-home-text-primary'>
                    {formatWeekday(day.date, locale)}
                </h3>
                <span className='text-home-caption text-home-text-tertiary'>
                    {formatDayAndMonth(day.date, locale)}
                </span>
            </div>

            {day.isToday && (
                <div>
                    <Chip size='sm' tone='primary'>
                        {week.today}
                    </Chip>
                </div>
            )}

            {/* Planned and made are two lists, never one. They answer different questions, and the
                app never compares them: there is no plan-adherence anything in this module. */}
            <section className='flex flex-col gap-1.5'>
                <h4 className='text-home-caption font-bold uppercase tracking-[0.06em] text-home-text-tertiary'>
                    {week.planned}
                </h4>
                {day.planned.length === 0 ? (
                    <p className='text-home-body-s text-home-text-tertiary'>{week.nothingPlanned}</p>
                ) : (
                    <ul className='flex list-none flex-col gap-1.5 p-0'>
                        {day.planned.map(entry => (
                            <EntryRow
                                key={entry.key}
                                entry={entry}
                                onOpen={
                                    canAuthor && entry.planId
                                        ? () => onOpenPlan(day, entry)
                                        : undefined
                                }
                            />
                        ))}
                    </ul>
                )}
            </section>

            <section className='flex flex-col gap-1.5'>
                <h4 className='text-home-caption font-bold uppercase tracking-[0.06em] text-home-text-tertiary'>
                    {week.made}
                </h4>
                {day.made.length === 0 ? (
                    <p className='text-home-body-s text-home-text-tertiary'>{week.nothingMade}</p>
                ) : (
                    <ul className='flex list-none flex-col gap-1.5 p-0'>
                        {day.made.map(entry => (
                            <EntryRow key={entry.key} entry={entry} />
                        ))}
                    </ul>
                )}
            </section>

            {canAuthor && (offers.canPlan || offers.canWriteUp) && (
                <div className='mt-auto flex flex-wrap gap-2'>
                    {offers.canPlan && (
                        <Button variant='ghost' size='sm' iconLeft='plus' onClick={() => onPlanOn(day)}>
                            {strings.kitchen.plan.add}
                        </Button>
                    )}
                    {offers.canWriteUp && (
                        <Button
                            variant='ghost'
                            size='sm'
                            iconLeft='pencil'
                            onClick={() => onWriteUpOn(day)}
                        >
                            {strings.kitchen.make.writeUp}
                        </Button>
                    )}
                </div>
            )}
        </Card>
    );
};

/**
 * The household's week of meals.
 *
 * Presentational and total: everything it draws is a function of its props. The queries and the four
 * commands live in `MealWeekPage`; every decision about what a day *is* lives in `mealWeekState`.
 *
 * Seven columns on a wide screen and seven stacked cards on a phone, **all seven always drawn**
 * including the empty ones — the gap on Thursday is the single most useful thing this view renders,
 * and a list that skipped it would be unable to show one.
 */
export const MealWeekView = ({
    days,
    strip,
    from,
    to,
    locale,
    loading,
    canAuthor,
    onPreviousWeek,
    onNextWeek,
    onThisWeek,
    showBackToThisWeek,
    onOpenPlan,
    onPlanOn,
    onWriteUpOn,
    error,
    footer,
}: MealWeekViewProps) => {
    const week = strings.kitchen.week;
    const balance = strings.kitchen.balance;

    const range =
        from && to
            ? format(week.range, { from: formatDayAndMonth(from, locale), to: formatDayAndMonth(to, locale) })
            : undefined;

    return (
        <div className='flex flex-col gap-5'>
            <PageHeader
                title={week.title}
                subtitle={range}
                actions={
                    <>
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
                    </>
                }
            />

            {error && (
                <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                    {error}
                </p>
            )}

            {days.length === 0 ? (
                <EmptyState
                    icon={loading ? 'clock' : 'utensils'}
                    title={loading ? week.loading : week.noWeekYet}
                />
            ) : (
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7'>
                    {days.map(day => (
                        <DayColumn
                            key={day.key}
                            day={day}
                            locale={locale}
                            canAuthor={canAuthor}
                            onOpenPlan={onOpenPlan}
                            onPlanOn={onPlanOn}
                            onWriteUpOn={onWriteUpOn}
                        />
                    ))}
                </div>
            )}

            {/* The observations. Never a badge, never a colour with a judgement in it, never sorted
                by how bad something is — the engine returns structure and this prints it. */}
            <section className={cn(cardSurface, 'flex flex-col gap-2 p-5')}>
                <h2 className='text-home-title-s font-bold text-home-text-primary'>
                    {balance.heading}
                </h2>

                {strip.state === 'not-started' && (
                    <p className='text-home-body text-home-text-secondary'>
                        {format(balance.notStartedYet, { count: strip.describedDinners })}
                    </p>
                )}

                {strip.state === 'silent' && (
                    <p className='text-home-body text-home-text-secondary'>
                        {balance.nothingToNotice}
                    </p>
                )}

                {strip.state === 'noticed' && (
                    <ul className='flex list-none flex-col gap-1.5 p-0'>
                        {strip.lines.map(line => (
                            <li key={line.key} className='text-home-body text-home-text-secondary'>
                                {observationText(line)}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {footer}
        </div>
    );
};
