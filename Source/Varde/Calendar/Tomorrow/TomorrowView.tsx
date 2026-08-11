import { Card, EmptyState, Icon, PageHeader, cn } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { EventRow } from '../EventRow';
import type { MemberLike } from '../calendarState';
import { dayHeadingText } from '../calendarText';
import { eventKeyFor, mealKeyFor, type TomorrowView as TomorrowDay } from './tomorrowState';

/** Props for {@link TomorrowView}. */
export interface TomorrowViewProps {
    /** The day to draw, already decided by `buildTomorrow`. */
    readonly day: TomorrowDay;
    /** Everybody in the household, so an owned entry can carry a face. */
    readonly members: readonly MemberLike[];
    /** Which surface is being drawn. */
    readonly surface: SurfaceMode;
}

/**
 * One labelled band inside the day.
 *
 * Two bands, drawn by two separate calls with two separate headings, and there is deliberately no
 * code path in this file that concatenates their contents — the same rule `AgendaView` holds.
 * *Where we have to be* and *what we are eating* are two questions, and a merged list answers
 * neither as well as either.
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
        <h2
            className={cn(
                'font-bold text-home-text-tertiary',
                kiosk ? 'text-home-body-l' : 'text-home-body-s'
            )}
        >
            {label}
        </h2>
        <div className='flex flex-col gap-2'>{children}</div>
    </section>
);

/**
 * One planned dish.
 *
 * A meal is not an occurrence and must not borrow `EventRow`: it carries no time, no owner and no
 * kind, and dressing it in the same chrome is the first step towards the merged list above.
 */
const MealRow = ({ name, kiosk }: { name: string; kiosk: boolean }) => (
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
            <Icon name='utensils' size={kiosk ? 30 : 22} />
        </span>
        <span
            className={cn(
                'min-w-0 flex-1 font-semibold text-home-text-primary',
                kiosk ? 'text-home-title-s' : 'text-home-body-l'
            )}
        >
            {name}
        </span>
    </div>
);

/**
 * What tomorrow is — the screen at `/house/tomorrow`.
 *
 * Totally presentational: which things are on the day, whether it counts as bare and whether there
 * is a word for it were all decided in `tomorrowState`, and every word comes from `strings`.
 *
 * ── What this screen deliberately cannot draw ────────────────────────────────────────────────────
 *
 * There is no chore here, no routine, no task and no count of anything, and that is guaranteed
 * upstream rather than remembered here: `HouseholdTomorrow` carries none of them, so there is
 * nothing in `props` to render even by accident. `Tomorrow.cs` argues all three refusals; the short
 * form is that a screen opened at bedtime must describe the day rather than assign it.
 *
 * ⚠ **The entries are read-only rows.** `EventRow` is given no `onOpen`, so it renders as static
 * text rather than as a control. That is the point of the screen and not an omission: this is a
 * thing you look at before bed, and the calendar — one pill away — is where an entry is opened,
 * moved or called off. A row that navigates is a row that invites editing the day at the hour
 * somebody is trying to stop thinking about it.
 */
export const TomorrowView = ({ day, members, surface }: TomorrowViewProps) => {
    const kiosk = surface === 'kiosk';
    const copy = strings.calendar.tomorrow;

    return (
        <>
            <PageHeader
                title={copy.title}
                subtitle={dayHeadingText(day.date)}
                size={kiosk ? 'kiosk' : 'md'}
            />

            {day.isBare ? (
                <EmptyState
                    icon='sun'
                    size='lg'
                    title={copy.empty}
                    description={copy.emptyHint}
                />
            ) : (
                <div
                    aria-label={copy.label}
                    className={cn('flex flex-col gap-5', kiosk && 'min-h-0 flex-1 overflow-y-auto')}
                >
                    {/* The household's own word for the day, above everything else because it is
                        the thing that changes how the rest is read — the same reason
                        `Occurrences.Ordered` puts an all-day entry above the timed ones.

                        ⚠ It never empties what is below it. A household leaving for the cabin still
                        has the 08:15 on the calendar, and `Tomorrow.cs` carries no flag this banner
                        could branch on to hide it. */}
                    {day.period !== undefined && (
                        <Card padding={kiosk ? 'lg' : 'md'} tone='subtle'>
                            <p
                                className={cn(
                                    'font-bold text-home-text-primary',
                                    kiosk ? 'text-home-title-m' : 'text-home-title-s'
                                )}
                            >
                                {format(copy.period, { name: day.period })}
                            </p>
                        </Card>
                    )}

                    {day.events.length > 0 && (
                        <Band label={copy.events} kiosk={kiosk}>
                            {day.events.map((event, index) => (
                                <div
                                    key={eventKeyFor(event, index)}
                                    className='flex flex-col gap-1'
                                >
                                    <EventRow
                                        event={event}
                                        members={members}
                                        surface={surface}
                                    />

                                    {/* ⚠ The note, and it is the reason this screen was worth
                                        building.

                                        `CalendarOccurrence` has carried `Notes` all along and
                                        `EventRow` draws the location without it — correct for the
                                        agenda, the week grid and the upcoming strip, which are
                                        surfaces you scan, where a note is detail.

                                        At bedtime it is not detail. «Ta med drikkeflaske og
                                        leggbeskyttere» under tomorrow's football training is the
                                        answer to what has to be in the bag, which is the question
                                        this screen was proposed to answer — and on the first run
                                        against real seed data it was on the wire and drawn by
                                        nothing. The shared renderer is deliberately left alone
                                        rather than taught about notes, because that would put them
                                        on three screens that did not ask.

                                        The household's own sentence, unlabelled: under a named
                                        event it reads as itself, and a heading over one line would
                                        be chrome around six words.

                                        ⚠ The indent is the row's own left edge, arithmetic rather
                                        than a guess: `EventRow` is `px-3` (0.75rem) plus its icon
                                        box plus `gap-3` (0.75rem), and the box is `size-14` on the
                                        kiosk and `size-11` elsewhere — so 5rem and 4.25rem put the
                                        note under the title rather than near it. Measured in a
                                        browser: the first attempt used the icon-box width alone and
                                        landed 12px short on both surfaces, which reads as a
                                        rendering fault rather than as a deliberate indent. */}
                                    {event.notes && (
                                        <p
                                            className={cn(
                                                'text-home-text-secondary',
                                                kiosk
                                                    ? 'pl-[5rem] text-home-body'
                                                    : 'pl-[4.25rem] text-home-body-s'
                                            )}
                                        >
                                            {event.notes}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </Band>
                    )}

                    {day.meals.length > 0 && (
                        <Band label={copy.meals} kiosk={kiosk}>
                            {day.meals.map((meal, index) => (
                                <MealRow
                                    key={mealKeyFor(meal, index)}
                                    name={meal.name ?? ''}
                                    kiosk={kiosk}
                                />
                            ))}
                        </Band>
                    )}
                </div>
            )}
        </>
    );
};
