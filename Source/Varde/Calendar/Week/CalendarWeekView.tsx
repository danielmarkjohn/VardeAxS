import { Button, Card, IconButton, PageHeader, PageShell, Toolbar, cn } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { EventRow } from '../EventRow';
import { weekdayKeyFor, type MemberLike } from '../calendarState';
import { dayHeadingText, weekdayFullText } from '../calendarText';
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
}

/**
 * The family week, seven columns wide.
 *
 * ⚠ **All seven days are drawn, including the ones with nothing on them.** That is the grid's whole
 * claim over the agenda: a household reading the week needs to see the free Thursday, and a view
 * that collapsed the empty columns would be a list wearing a grid's chrome. The filtering happens
 * nowhere — not here and not in `calendarWeekState` — and adding it would silently undo the
 * column-for-column alignment with the Kitchen week as well.
 *
 * Every column carries its own "put something on", so scheduling starts from the day rather than
 * from a form that then has to be told which day. That is three fewer decisions for whoever is
 * standing at the tablet, and it is why the sheet takes a pre-filled day.
 */
export const CalendarWeekView = ({
    days,
    members,
    surface,
    isCurrent,
    onPrevious,
    onNext,
    onThisWeek,
    onSchedule,
    onOpenEvent,
}: CalendarWeekViewProps) => {
    const kiosk = surface === 'kiosk';
    const copy = strings.calendar.week;

    const dayKey = (day: WeekDayView): string =>
        day.date
            ? `${day.date.year}-${day.date.month.toString().padStart(2, '0')}-${day.date.day
                  .toString()
                  .padStart(2, '0')}`
            : '';

    return (
        <PageShell variant={surface} contentClassName='gap-5'>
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

            <div
                aria-label={copy.label}
                className={cn(
                    'grid gap-3',
                    kiosk ? 'min-h-0 flex-1 grid-cols-7 overflow-y-auto' : 'grid-cols-1'
                )}
            >
                {days.map(day => (
                    <Card
                        key={day.key}
                        padding='sm'
                        tone={day.isToday ? 'primary' : 'surface'}
                        className={cn('flex flex-col gap-3', day.isToday && 'border-home-primary-500')}
                    >
                        <div className='flex flex-wrap items-baseline justify-between gap-2'>
                            <h2
                                className={cn(
                                    'font-bold text-home-text-primary',
                                    kiosk ? 'text-home-body-l' : 'text-home-title-s'
                                )}
                            >
                                {dayHeadingText(day.date)}
                            </h2>
                            {day.isToday && (
                                <span className='text-home-body-s font-semibold text-home-primary-700'>
                                    {strings.common.today}
                                </span>
                            )}
                        </div>

                        <div className='flex flex-col gap-2'>
                            {day.isBare ? (
                                <p className='text-home-body-s text-home-text-tertiary'>
                                    {copy.nothingOn}
                                </p>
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
                          * "Put something on" are seven identical entries in a screen reader's
                          * element list. The visible label stays short — the column heading above
                          * it already says which day this is, to everybody who can see it.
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
                ))}
            </div>
        </PageShell>
    );
};

/** "Put something on — Thursday", for the button's accessible name. */
const addLabelFor = (day: WeekDayView): string => {
    const weekday = weekdayKeyFor(day.date);
    if (!weekday) return strings.calendar.week.add;
    return format(strings.calendar.week.addOn, { weekday: weekdayFullText(weekday) });
};
