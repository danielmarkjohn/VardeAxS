import {
    Button,
    Card,
    IconButton,
    PageHeader,
    Toolbar,
    cn,
    pressable,
    transitionFast,
} from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { EventRow } from '../EventRow';
import { weekdayKeyFor, type MemberLike } from '../calendarState';
import { dayHeadingText, weekdayFullText, weekdayText } from '../calendarText';
import { eventKeyFor } from '../Agenda/agendaState';
import type { WeekDayView } from './calendarWeekState';

/** Props for {@link CalendarWeekView}. */
export interface CalendarWeekViewProps {
    /** The seven columns, already decided by `buildWeek`. */
    readonly days: readonly WeekDayView[];
    /** Everybody in the household, so an owned entry can carry a face. */
    readonly members: readonly MemberLike[];
    /** Which surface is being drawn. */
    readonly surface: SurfaceMode;
    /** Whether the week on screen is the one the household is living in. */
    readonly isCurrent: boolean;
    /**
     * The one day the kiosk opens at full width, already decided by `focusedDayOf`.
     *
     * Only read on the kiosk; the other two surfaces draw all seven days in full and have no use
     * for it. `undefined` while the week is still on its way.
     */
    readonly focusedDay: WeekDayView | undefined;
    /** Pages back a week. */
    readonly onPrevious: () => void;
    /** Pages on a week. */
    readonly onNext: () => void;
    /** Returns to the week the household is living in. */
    readonly onThisWeek: () => void;
    /** Opens the sheet on a given day. */
    readonly onSchedule: (day: string) => void;
    /** Opens one entry. */
    readonly onOpenEvent: (eventId: string) => void;
    /** The household tapped a day in the kiosk strip. */
    readonly onFocusDay: (key: string) => void;
}

/** A day as the key a query parameter and a sheet handle are built from. */
const dayKey = (day: WeekDayView): string =>
    day.date
        ? `${day.date.year}-${day.date.month.toString().padStart(2, '0')}-${day.date.day
              .toString()
              .padStart(2, '0')}`
        : '';

/** "Put something on — Thursday", for the button's accessible name. */
const addLabelFor = (day: WeekDayView): string => {
    const weekday = weekdayKeyFor(day.date);
    if (!weekday) return strings.calendar.week.add;
    return format(strings.calendar.week.addOn, { weekday: weekdayFullText(weekday) });
};

/** "Thursday — nothing on", for a strip tile's accessible name. */
const stripLabelFor = (day: WeekDayView): string => {
    const strip = strings.calendar.week.strip;
    const weekday = weekdayKeyFor(day.date);
    return format(day.isBare ? strip.dayFree : strip.day, {
        weekday: weekday ? weekdayFullText(weekday) : '',
    });
};

/** One day, drawn in full: its heading, everything on it, and the way to add more. */
const DayCard = ({
    day,
    members,
    surface,
    fillsHeight = false,
    onSchedule,
    onOpenEvent,
}: {
    day: WeekDayView;
    members: readonly MemberLike[];
    surface: SurfaceMode;
    /**
     * Take the height the parent has, and scroll the entries inside it.
     *
     * Only the kiosk's one open day does this: it is what keeps a Tuesday with nine things on it
     * from pushing the strip off the top of the board. Phone and desktop stack seven of these and
     * let the page scroll, so they leave it off and grow naturally.
     */
    fillsHeight?: boolean;
    onSchedule: (day: string) => void;
    onOpenEvent: (eventId: string) => void;
}) => {
    const copy = strings.calendar.week;

    return (
        <Card
            padding='sm'
            tone={day.isToday ? 'primary' : 'surface'}
            className={cn(
                'flex flex-col gap-3',
                day.isToday && 'border-home-primary-500',
                fillsHeight && 'min-h-0 flex-1'
            )}
        >
            <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <h2 className='text-home-title-s font-bold text-home-text-primary'>
                    {dayHeadingText(day.date)}
                </h2>
                {day.isToday && (
                    <span className='text-home-body-s font-semibold text-home-primary-700'>
                        {strings.common.today}
                    </span>
                )}
            </div>

            <div className={cn('flex flex-col gap-2', fillsHeight && 'min-h-0 overflow-y-auto')}>
                {day.isBare ? (
                    <p className='text-home-body-s text-home-text-tertiary'>{copy.nothingOn}</p>
                ) : (
                    day.events.map((event, index) => (
                        <EventRow
                            key={eventKeyFor(event, index)}
                            event={event}
                            members={members}
                            surface={surface}
                            onOpen={() => onOpenEvent((event.eventId ?? '').toString())}
                        />
                    ))
                )}
            </div>

            {/*
              * The accessible name names the day, because seven buttons all reading
              * "Put something on" are seven identical entries in a screen reader's element list.
              * The visible label stays short — the column heading above it already says which day
              * this is, to everybody who can see it.
              */}
            <Button
                variant='ghost'
                size='child'
                iconLeft='plus'
                block
                aria-label={addLabelFor(day)}
                onClick={() => onSchedule(dayKey(day))}
            >
                {copy.add}
            </Button>
        </Card>
    );
};

/**
 * The seven days as tappable tiles, one of them open.
 *
 * ⚠ **All seven are here, empty ones included, and that is what lets the grid become a strip
 * without becoming a list.** The contract in `calendarWeekState` is that a household can see the
 * free Thursday; a tile with no count on it says exactly that, from across the room, in about a
 * tenth of the width a column needed. Filtering the strip to the days with something on them would
 * break the same rule the seven-column grid was protecting.
 */
const WeekStrip = ({
    days,
    focusedKey,
    onFocusDay,
}: {
    days: readonly WeekDayView[];
    focusedKey: string | undefined;
    onFocusDay: (key: string) => void;
}) => (
    <div role='group' aria-label={strings.calendar.week.strip.label} className='flex gap-2'>
        {days.map(day => {
            const weekday = weekdayKeyFor(day.date);
            const selected = day.key === focusedKey;

            return (
                <button
                    key={day.key}
                    type='button'
                    aria-pressed={selected}
                    aria-label={stripLabelFor(day)}
                    onClick={() => onFocusDay(day.key)}
                    className={cn(
                        'flex min-h-tap-child flex-1 basis-0 flex-col items-center justify-center',
                        'home-focus-ring gap-1 rounded-home-lg border-2 px-1 py-2',
                        transitionFast,
                        pressable,
                        selected
                            ? 'border-home-primary-500 bg-home-primary-50 text-home-primary-700'
                            : 'border-home-border-default bg-home-surface text-home-text-secondary'
                    )}
                >
                    <span className='text-home-body-s font-bold'>
                        {weekday ? weekdayText(weekday) : ''}
                    </span>
                    <span className='home-tnum text-home-body-s'>{day.date?.day}</span>
                    {/* A fixed slot, so a free day does not make its tile shorter than the rest. */}
                    <span className='flex h-7 items-center'>
                        {day.events.length > 0 && (
                            <span className='home-tnum flex size-7 items-center justify-center rounded-home-pill bg-home-primary-500 text-home-body-s font-bold text-home-primary-on'>
                                {day.events.length}
                            </span>
                        )}
                    </span>
                </button>
            );
        })}
    </div>
);

/**
 * The family week.
 *
 * ⚠ **All seven days are drawn on every surface, including the ones with nothing on them.** That is
 * the grid's whole claim over the agenda: a household reading the week needs to see the free
 * Thursday, and a view that collapsed the empty days would be a list wearing a grid's chrome. The
 * filtering happens nowhere — not here and not in `calendarWeekState` — and adding it would silently
 * undo the column-for-column alignment with the Kitchen week as well.
 *
 * Every day carries its own "put something on", so scheduling starts from the day rather than from a
 * form that then has to be told which day. That is three fewer decisions for whoever is standing at
 * the tablet, and it is why the sheet takes a pre-filled day.
 *
 * ── Two layouts, and why the kiosk does not get a grid ───────────────────────────────────────────
 *
 * **Phone and desktop stack the week**: seven full-width day cards, scrolled. Both read well and
 * neither is touched by anything below.
 *
 * **The kiosk gets a strip of seven tiles and one day open underneath.**
 *
 * ⚠ **The width argument that used to stand here has expired; the conclusion has not.** It said
 * `HouseShell` gave every `/house/*` screen the phone `PageShell` and its 38 rem — 760 CSS px at the
 * 20px kiosk root — so seven columns came to ~100px each and the headings read "Mon 10 Augus"
 * stacked on "Tue 11 Augus". `houseShellVariantFor` maps the kiosk surface to `'wall'` now and
 * `PageShell` gives `'wall'` 100 %, so the column is 1178 px at 1280x800 and a seventh of it is
 * 155 px. Sibling evidence rather than a guess: the same seven columns were rendered on the kiosk
 * surface in `MealWeekView`, whose tiles are the same width, and dish names and tag chips spilled
 * out of their tiles into the next column. 155 px is more than 100 px and still not a column.
 *
 * What actually decides it here is the other candidate. Stacking the week the way the phone does
 * loses on this surface, and that was re-measured rather than re-asserted: forcing the stack on the
 * kiosk gives a page **2374 px tall against an 800 px viewport**, so the household would scroll a
 * wall-mounted screen past two full screens to reach Thursday. The strip keeps every day one tap
 * away and nothing below the fold. Horizontal scrolling was rejected outright — a scrollbar is
 * undiscoverable to somebody walking past a kitchen board.
 */
export const CalendarWeekView = ({
    days,
    members,
    surface,
    isCurrent,
    focusedDay,
    onPrevious,
    onNext,
    onThisWeek,
    onSchedule,
    onOpenEvent,
    onFocusDay,
}: CalendarWeekViewProps) => {
    const kiosk = surface === 'kiosk';
    const copy = strings.calendar.week;

    return (
        <>
            <PageHeader title={copy.title} size={kiosk ? 'kiosk' : 'md'} />

            <Toolbar
                ariaLabel={copy.label}
                actions={
                    <Button
                        variant='secondary'
                        size={kiosk ? 'lg' : 'md'}
                        disabled={isCurrent}
                        onClick={onThisWeek}
                        pill
                    >
                        {copy.thisWeek}
                    </Button>
                }
            >
                <IconButton
                    icon='chevron-left'
                    label={copy.previous}
                    size={kiosk ? 'lg' : 'md'}
                    onClick={onPrevious}
                />
                <IconButton
                    icon='chevron-right'
                    label={copy.next}
                    size={kiosk ? 'lg' : 'md'}
                    onClick={onNext}
                />
            </Toolbar>

            {kiosk ? (
                <div aria-label={copy.label} className='flex min-h-0 flex-1 flex-col gap-3'>
                    <WeekStrip
                        days={days}
                        focusedKey={focusedDay?.key}
                        onFocusDay={onFocusDay}
                    />
                    {focusedDay && (
                        <DayCard
                            day={focusedDay}
                            members={members}
                            surface={surface}
                            fillsHeight
                            onSchedule={onSchedule}
                            onOpenEvent={onOpenEvent}
                        />
                    )}
                </div>
            ) : (
                <div aria-label={copy.label} className='grid grid-cols-1 gap-3'>
                    {days.map(day => (
                        <DayCard
                            key={day.key}
                            day={day}
                            members={members}
                            surface={surface}
                            onSchedule={onSchedule}
                            onOpenEvent={onOpenEvent}
                        />
                    ))}
                </div>
            )}
        </>
    );
};
