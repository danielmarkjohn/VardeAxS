import { useMemo } from 'react';

import type { Guid } from '@cratis/fundamentals';
import { Card, Chip, EmptyState, cn } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { EventRow } from '../EventRow';
import type { MemberLike } from '../calendarState';
import { ForHousehold, ForMember } from './Upcoming';
import { buildUpcoming, type Nearness } from './upcomingState';

/** Props for {@link UpcomingPanel}. */
export interface UpcomingPanelProps {
    /** How many days ahead to look. `Horizon.MaximumDays` is 90. */
    readonly days: number;
    /**
     * Whose entries to show, or nothing for the whole household's.
     *
     * A member's own upcoming list still includes the household's entries — an entry nobody owns
     * appears on everybody's, because the thing that gets dropped is never the one somebody owns.
     */
    readonly memberId?: Guid;
    /** Everybody in the household, so an owned entry can carry a face. */
    readonly members: readonly MemberLike[];
    /** Which surface is being drawn. */
    readonly surface: SurfaceMode;
    /**
     * Draw the panel's own heading. Defaults to `true`.
     *
     * `UpcomingPage` turns it off, because on its own route the screen already opens with the `h1`
     * that `PageHeader` draws, and a second heading saying the same thing one line below it is an
     * outline with a duplicate in it. Every other caller — the phone layout `CALENDAR.md` §3
     * anticipates, where this sits inside a screen that is about something else — wants it on.
     */
    readonly showTitle?: boolean;
    /** Opens one entry. */
    readonly onOpenEvent: (eventId: string) => void;
}

/** How far off an entry is, in words. */
const nearnessText = (nearness: Nearness): string => {
    switch (nearness.kind) {
        case 'today':
            return strings.common.today;
        case 'tomorrow':
            return strings.calendar.upcoming.tomorrow;
        case 'days':
            return format(strings.calendar.upcoming.inDays, { days: nearness.days });
    }
};

/**
 * What is coming up, as a flat list.
 *
 * `CALENDAR.md` §3 gives this shape to a device by name: a flat "next N days" list *"is what a
 * phone home screen wants"*. It is deliberately **not** bucketed by day — that is the agenda, one
 * pill away, and two screens doing the same thing differently is worse than one doing it well.
 *
 * A panel rather than a page, so it can sit inside another screen as well as on its own. It is
 * mounted at `/house/upcoming` through {@link UpcomingPage}, which supplies the member list and the
 * navigation; keeping the panel free of both is what leaves it usable inside the phone layout later.
 */
export const UpcomingPanel = ({
    days,
    memberId,
    members,
    surface,
    showTitle = true,
    onOpenEvent,
}: UpcomingPanelProps) => {
    const kiosk = surface === 'kiosk';

    const [mine] = ForMember.when(!!memberId).use(
        memberId ? { days, memberId } : undefined
    );
    const [household] = ForHousehold.when(!memberId).use({ days });

    const result = memberId ? mine : household;
    const rows = useMemo(() => buildUpcoming(result.data), [result.data]);

    return (
        <Card padding={kiosk ? 'lg' : 'md'}>
            <div className='flex flex-col gap-3'>
                {showTitle && (
                    <h2
                        className={cn(
                            'font-bold text-home-text-primary',
                            kiosk ? 'text-home-title-m' : 'text-home-title-s'
                        )}
                    >
                        {strings.calendar.upcoming.title}
                    </h2>
                )}

                {rows.length === 0 ? (
                    <EmptyState icon='calendar' size='sm' title={strings.calendar.upcoming.empty} />
                ) : (
                    <ul className='flex flex-col gap-2'>
                        {rows.map(row => (
                            <li key={row.key} className='flex flex-col gap-1'>
                                <Chip size='sm'>{nearnessText(row.nearness)}</Chip>
                                <EventRow
                                    event={row.event}
                                    members={members}
                                    surface={surface}
                                    onOpen={() =>
                                        onOpenEvent((row.event.eventId ?? '').toString())
                                    }
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Card>
    );
};
