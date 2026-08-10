import { Button, Card, Chip, EmptyState, Icon, PageHeader, PageShell, cn } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { EventRow } from '../EventRow';
import type { MemberLike } from '../calendarState';
import { dayHeadingText } from '../calendarText';
import {
    eventKeyFor,
    isAgendaBare,
    mealKeyFor,
    taskKeyFor,
    type AgendaDayView,
} from './agendaState';

/** Props for {@link AgendaView}. */
export interface AgendaViewProps {
    /** The days to draw, already decided by `buildAgenda`. */
    readonly days: readonly AgendaDayView[];
    /** Everybody in the household, so an owned entry can carry a face. */
    readonly members: readonly MemberLike[];
    /** Which surface is being drawn. */
    readonly surface: SurfaceMode;
    /** Whether the agenda is narrowed to the signed-in member. */
    readonly mine: boolean;
    /** Flips between one person's agenda and the whole house's. */
    readonly onToggleScope: () => void;
    /** Opens one entry. */
    readonly onOpenEvent: (eventId: string) => void;
}

/**
 * One labelled band inside a day.
 *
 * ⚠ The three bands are drawn by three separate calls with three separate headings, and there is
 * deliberately no code path in this file that concatenates their contents. `CALENDAR.md` §3: a
 * dentist appointment, a fish gratin and a bin to put out answer three different questions, and
 * merging them into one timeline with a kind flag makes the agenda carry less than the three
 * screens it replaced.
 *
 * A band with nothing in it is not drawn at all — a heading over an absence is noise, and the day
 * as a whole already says "nothing on" when all three are empty.
 */
const Band = ({
    label,
    kiosk,
    children,
}: {
    label: string;
    kiosk: boolean;
    children: React.ReactNode;
}) => (
    <section className='flex flex-col gap-2'>
        <h3
            className={cn(
                'font-bold text-home-text-tertiary',
                kiosk ? 'text-home-body-l' : 'text-home-body-s'
            )}
        >
            {label}
        </h3>
        <div className='flex flex-col gap-2'>{children}</div>
    </section>
);

/**
 * A plain row for something that is not a calendar entry.
 *
 * Meals and tasks are not occurrences and must not borrow the occurrence renderer: they carry no
 * time, no owner and no kind, and dressing them in the same chrome is the first step towards the
 * merged timeline the design rules out.
 */
const PlainRow = ({
    icon,
    title,
    note,
    kiosk,
    trailing,
}: {
    icon: 'utensils' | 'check-circle';
    title: string;
    note?: string;
    kiosk: boolean;
    trailing?: React.ReactNode;
}) => (
    <div
        className={cn(
            'flex items-center gap-3 rounded-home-lg border border-home-border-subtle',
            'bg-home-surface px-3',
            kiosk ? 'min-h-tap-kiosk py-3' : 'min-h-tap-child py-2'
        )}
    >
        <span
            className={cn(
                'flex shrink-0 items-center justify-center rounded-home-md',
                'bg-home-subtle text-home-text-secondary',
                kiosk ? 'size-14' : 'size-11'
            )}
        >
            <Icon name={icon} size={kiosk ? 30 : 22} />
        </span>
        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span
                className={cn(
                    'font-semibold text-home-text-primary',
                    kiosk ? 'text-home-title-s' : 'text-home-body-l'
                )}
            >
                {title}
            </span>
            {note && <span className='text-home-body-s text-home-text-tertiary'>{note}</span>}
        </span>
        {trailing}
    </div>
);

/**
 * What the household has on, day by day — the landing screen at `/house/today`.
 *
 * Totally presentational: every decision about which days appear, how near each one is and what
 * sits in which band was taken in `agendaState`, and every word comes from `strings`. The view's
 * only judgement is typographic.
 */
export const AgendaView = ({
    days,
    members,
    surface,
    mine,
    onToggleScope,
    onOpenEvent,
}: AgendaViewProps) => {
    const kiosk = surface === 'kiosk';
    const copy = strings.calendar.agenda;

    const heading = (day: AgendaDayView): string => {
        if (day.relation === 'today') return strings.common.today;
        if (day.relation === 'tomorrow') return strings.common.tomorrow;
        return dayHeadingText(day.date);
    };

    return (
        <PageShell variant={surface} contentClassName='gap-6'>
            <PageHeader
                title={strings.calendar.nav.today}
                size={kiosk ? 'kiosk' : 'md'}
                actions={
                    <Button
                        variant={mine ? 'primary' : 'secondary'}
                        size={kiosk ? 'lg' : 'md'}
                        iconLeft={mine ? 'users' : 'house'}
                        onClick={onToggleScope}
                        pill
                    >
                        {mine ? copy.everyone : copy.mine}
                    </Button>
                }
            />

            {isAgendaBare(days) ? (
                <EmptyState
                    icon='calendar'
                    size='lg'
                    title={copy.empty}
                    description={copy.emptyHint}
                />
            ) : (
                <div
                    aria-label={copy.label}
                    className={cn(
                        'flex flex-col gap-5',
                        kiosk && 'min-h-0 flex-1 overflow-y-auto'
                    )}
                >
                    {days.map(day => (
                        <Card key={day.key} padding={kiosk ? 'lg' : 'md'}>
                            <div className='flex flex-col gap-4'>
                                <div className='flex flex-wrap items-baseline justify-between gap-2'>
                                    <h2
                                        className={cn(
                                            'font-bold text-home-text-primary',
                                            kiosk ? 'text-home-title-m' : 'text-home-title-s'
                                        )}
                                    >
                                        {heading(day)}
                                    </h2>
                                    {day.relation !== 'later' && (
                                        <span className='text-home-body-s text-home-text-tertiary'>
                                            {dayHeadingText(day.date)}
                                        </span>
                                    )}
                                </div>

                                {day.isBare ? (
                                    <p className='text-home-body text-home-text-tertiary'>
                                        {copy.nothing}
                                    </p>
                                ) : (
                                    <div className='flex flex-col gap-4'>
                                        {day.events.length > 0 && (
                                            <Band label={copy.events} kiosk={kiosk}>
                                                {day.events.map((event, index) => (
                                                    <EventRow
                                                        key={eventKeyFor(event, index)}
                                                        event={event}
                                                        members={members}
                                                        surface={surface}
                                                        onOpen={() =>
                                                            onOpenEvent(
                                                                (event.eventId ?? '').toString()
                                                            )
                                                        }
                                                    />
                                                ))}
                                            </Band>
                                        )}

                                        {day.meals.length > 0 && (
                                            <Band label={copy.meals} kiosk={kiosk}>
                                                {day.meals.map((meal, index) => (
                                                    <PlainRow
                                                        key={mealKeyFor(meal, index)}
                                                        icon='utensils'
                                                        title={meal.name}
                                                        kiosk={kiosk}
                                                    />
                                                ))}
                                            </Band>
                                        )}

                                        {day.tasks.length > 0 && (
                                            <Band label={copy.tasks} kiosk={kiosk}>
                                                {day.tasks.map((task, index) => (
                                                    <PlainRow
                                                        key={taskKeyFor(task, index)}
                                                        icon='check-circle'
                                                        title={task.title}
                                                        note={task.note || undefined}
                                                        kiosk={kiosk}
                                                        trailing={
                                                            task.isOverdue ? (
                                                                <Chip size='sm' tone='overdue' icon='bell'>
                                                                    {copy.overdue}
                                                                </Chip>
                                                            ) : undefined
                                                        }
                                                    />
                                                ))}
                                            </Band>
                                        )}
                                    </div>
                                )}
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </PageShell>
    );
};
