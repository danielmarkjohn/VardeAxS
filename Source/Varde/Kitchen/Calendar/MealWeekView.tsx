import type { ReactNode } from 'react';

import {
    Button,
    Card,
    cardSurface,
    Chip,
    cn,
    EmptyState,
    NoAnswerNotice,
    PageHeader,
    PlainList,
    pressable,
    transitionFast,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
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
    /**
     * The `Kitchen/Tonight` shortlist, drawn immediately under the page header.
     *
     * A slot rather than an import, so the week view keeps knowing only its own props and the
     * shortlist stays entirely inside the slice that owns it. It sits *above* the grid because it is
     * the answer to the question the grid has just failed to answer — today's column reading
     * "nothing planned" at half past five is precisely when it is wanted.
     */
    tonight?: ReactNode;
    /** The Monday and Sunday, for the heading. */
    from: DateParts | undefined;
    /** The Sunday. */
    to: DateParts | undefined;
    /** The language being rendered, for `Intl` date formatting. */
    locale: Locale;
    /** Which surface is being drawn. */
    surface: SurfaceMode;
    /**
     * The one day the kiosk opens at full width, already decided by `focusedDayOf`.
     *
     * Only read on the kiosk; phone and desktop draw every day in full and have no use for it.
     */
    focusedDay: MealDay | undefined;
    /** The household tapped a day in the kiosk strip. */
    onFocusDay: (key: string) => void;
    /** The week is still on its way. */
    loading: boolean;
    /**
     * The week stopped answering, so nothing is coming.
     *
     * ⚠ Distinct from `error`, which carries what the SERVER said about a command. This is the case
     * where it said nothing at all — see `queryReachState.ts`. It also decides which of the two
     * empty-state words is honest: `week.noWeekYet` is a claim about the household, and «Henter uka»
     * is a claim that an answer is still coming. Past the deadline both are false.
     */
    hasNoAnswer: boolean;
    /** Asks the house for the week again. */
    onTryAgain: () => void;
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
                    <PlainList className='flex flex-col gap-1.5'>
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
                    </PlainList>
                )}
            </section>

            <section className='flex flex-col gap-1.5'>
                <h4 className='text-home-caption font-bold uppercase tracking-[0.06em] text-home-text-tertiary'>
                    {week.made}
                </h4>
                {day.made.length === 0 ? (
                    <p className='text-home-body-s text-home-text-tertiary'>{week.nothingMade}</p>
                ) : (
                    <PlainList className='flex flex-col gap-1.5'>
                        {day.made.map(entry => (
                            <EntryRow key={entry.key} entry={entry} />
                        ))}
                    </PlainList>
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

/** "man. 3. aug." — the way every sheet in this slice already names a day. */
const dayNameOf = (day: MealDay, locale: Locale): string =>
    `${formatWeekday(day.date, locale)} ${formatDayAndMonth(day.date, locale)}`;

/**
 * The seven days as tappable tiles, one of them open.
 *
 * ⚠ **All seven are here, empty ones included.** That is what lets the week become a strip without
 * becoming a list: a tile with no count on it is the gap on Thursday, stated from across the room in
 * a fraction of the width a column needed. Filtering the strip to the days with something on them
 * would break the same rule `mealWeekState` pads the week out to protect.
 *
 * Worded and shaped exactly like the family calendar's strip, because `KitchenWeek` and
 * `CalendarWeek` are deliberate siblings and the two screens sit one pill apart.
 */
const WeekStrip = ({
    days,
    locale,
    focusedKey,
    onFocusDay,
}: {
    days: readonly MealDay[];
    locale: Locale;
    focusedKey: string | undefined;
    onFocusDay: (key: string) => void;
}) => {
    const strip = strings.kitchen.week.strip;

    return (
        <div role='group' aria-label={strip.label} className='flex gap-2'>
            {days.map(day => {
                const count = day.planned.length + day.made.length;
                const selected = day.key === focusedKey;

                return (
                    <button
                        key={day.key}
                        type='button'
                        aria-pressed={selected}
                        aria-label={format(count > 0 ? strip.day : strip.dayFree, {
                            weekday: dayNameOf(day, locale),
                        })}
                        onClick={() => onFocusDay(day.key)}
                        className={cn(
                            'flex min-h-tap-child flex-1 basis-0 flex-col items-center',
                            'home-focus-ring justify-center gap-1 rounded-home-lg border-2 px-1 py-2',
                            transitionFast,
                            pressable,
                            selected
                                ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
                                : 'border-home-border-default bg-home-surface text-home-text-secondary'
                        )}
                    >
                        <span className='text-home-body-s font-bold'>
                            {formatWeekday(day.date, locale)}
                        </span>
                        <span className='home-tnum text-home-body-s'>{day.date.day}</span>
                        {/* A fixed slot, so a free day's tile is not shorter than the rest. */}
                        <span className='flex h-7 items-center'>
                            {count > 0 && (
                                <span className='home-tnum flex size-7 items-center justify-center rounded-home-pill bg-home-primary-500 text-home-body-s font-bold text-home-primary-on'>
                                    {count}
                                </span>
                            )}
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

/**
 * The household's week of meals.
 *
 * Presentational and total: everything it draws is a function of its props. The queries and the four
 * commands live in `MealWeekPage`; every decision about what a day *is* lives in `mealWeekState`.
 *
 * **All seven days are always drawn**, on every surface — the gap on Thursday is the single most
 * useful thing this view renders, and a list that skipped it would be unable to show one.
 *
 * ── Three layouts, and why the kiosk does not get a grid ─────────────────────────────────────────
 *
 * **Phone and desktop keep the responsive grid** — one column, then two, four and seven as the
 * viewport allows. Both read well and neither is touched by anything below.
 *
 * **The kiosk gets a strip of seven tiles and one day open underneath.** It is tempting to
 * "simplify" this back to the `xl:grid-cols-7` the other surfaces use, so here is what happens when
 * you do — **re-measured on the current shell, because the original reason has expired.**
 *
 * The original reason was the column: `HouseShell` handed every `/house/*` screen the phone
 * `PageShell` and its 38 rem, which is 760 px at the 20px kiosk root, so seven columns came to
 * ~100px each. That is no longer true. `houseShellVariantFor` maps the kiosk surface to `'wall'` and
 * `PageShell` gives `'wall'` 100 %, so the column is 1178 px at 1280x800 and a seventh of it is
 * 155 px.
 *
 * ⚠ **155 px is still not a column, and the failure is visible rather than theoretical.** Rendering
 * this grid on the kiosk surface at 1280x800 puts *"Tomatsuppe med makaroni"*, *"Fiskegrateng"* and
 * the `Needs watching` chips outside their tiles and over the neighbouring day — the tile clips
 * nothing and the text simply overhangs, so the week reads as one smeared column rather than seven.
 * Desktop survives the same `xl:grid-cols-7` because its column is `72rem` at a 16px root — 1152px
 * of *unscaled* type, which is the difference. It is not a narrow-viewport problem and a breakpoint
 * will not fix it: the type scale is what grew.
 *
 * Stacking all seven the way the phone does was the other candidate and it loses here: it would put
 * Thursday well below the fold of a wall-mounted screen nobody thinks to scroll. Horizontal
 * scrolling was rejected outright, for the same reason.
 */
export const MealWeekView = ({
    days,
    strip,
    tonight,
    from,
    to,
    locale,
    surface,
    focusedDay,
    onFocusDay,
    loading,
    hasNoAnswer,
    onTryAgain,
    canAuthor,
    onPreviousWeek,
    onNextWeek,
    onThisWeek,
    showBackToThisWeek,
    onOpenPlan,
    onPlanOn,
    onWriteUpOn,
    error,
}: MealWeekViewProps) => {
    const week = strings.kitchen.week;
    const balance = strings.kitchen.balance;
    const kiosk = surface === 'kiosk';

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

            {tonight}

            {error && (
                <p role='alert' className='text-home-body-s font-medium text-home-overdue-ink'>
                    {error}
                </p>
            )}

            {hasNoAnswer && (
                <NoAnswerNotice
                    message={strings.common.noAnswer.child.line}
                    stale={days.length > 0}
                    onTryAgain={onTryAgain}
                    size='child'
                />
            )}

            {days.length === 0 ? (
                /* Nothing at all once the house has stopped answering: the notice above has said the
                   only true thing there is to say, and both of the words below it would contradict
                   it — one by claiming an answer is still on its way, the other by claiming the
                   household has no week. */
                !hasNoAnswer && (
                    <EmptyState
                        icon={loading ? 'clock' : 'utensils'}
                        title={loading ? week.loading : week.noWeekYet}
                    />
                )
            ) : kiosk ? (
                <div className='flex flex-col gap-3'>
                    <WeekStrip
                        days={days}
                        locale={locale}
                        focusedKey={focusedDay?.key}
                        onFocusDay={onFocusDay}
                    />
                    {focusedDay && (
                        <DayColumn
                            day={focusedDay}
                            locale={locale}
                            canAuthor={canAuthor}
                            onOpenPlan={onOpenPlan}
                            onPlanOn={onPlanOn}
                            onWriteUpOn={onWriteUpOn}
                        />
                    )}
                </div>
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
                    <PlainList className='flex flex-col gap-1.5'>
                        {strip.lines.map(line => (
                            <li key={line.key} className='text-home-body text-home-text-secondary'>
                                {observationText(line)}
                            </li>
                        ))}
                    </PlainList>
                )}
            </section>

        </div>
    );
};
