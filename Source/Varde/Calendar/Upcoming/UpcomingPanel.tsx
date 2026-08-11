import { useCallback, useMemo, useRef, useState } from 'react';

import type { Guid } from '@cratis/fundamentals';
import { Card, Chip, EmptyState, NoAnswerNotice, cn } from 'Components';
import type { SurfaceMode } from 'DesignSystem';
import strings, { format } from 'Strings';

import { useQueryReach } from '../../useQueryReach';
import { EventRow } from '../EventRow';
import type { MemberLike } from '../calendarState';
import { ForHousehold, ForMember } from './Upcoming';
import { buildUpcoming, upcomingGate, type Nearness } from './upcomingState';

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

    const [mine, refreshMine] = ForMember.when(!!memberId).use(
        memberId ? { days, memberId } : undefined
    );
    const [household, refreshHousehold] = ForHousehold.when(!memberId).use({ days });

    const result = memberId ? mine : household;
    const rows = useMemo(() => buildUpcoming(result.data), [result.data]);

    /** Which attempt at reaching the house this is; see {@link useQueryReach}'s wait key. */
    const [attempt, setAttempt] = useState(0);

    /*
     * ── When the house stops answering ───────────────────────────────────────────────────────────
     *
     * ⚠ The wait key carries the **scope** as well as the attempt. Switching between a member's list
     * and the household's starts a second query while the first is still out — `when()` disables one
     * and enables the other, and `isPerforming` never touches false between them — so without it the
     * incoming list would inherit the outgoing one's clock and could call the house unreachable
     * before it had asked. Same reasoning as `TaskBoardPage`, which pairs the same two queries.
     */
    const scopeKey = `${memberId?.toString() ?? 'household'}:${attempt}`;

    /*
     * ⚠ A latch, because these are SNAPSHOT queries: every `refresh()` raises `isPerforming` a second
     * time, so reading it directly would un-answer a list that is already drawn. It moves one way
     * within a scope and is re-earned when the scope changes, which is what the ref key is for.
     */
    const answeredFor = useRef<string | undefined>(undefined);
    if (!result.isPerforming) answeredFor.current = scopeKey;
    const hasAnswered = answeredFor.current === scopeKey;

    const reach = useQueryReach(result.isPerforming, undefined, scopeKey);

    /* One control, tapped by a person, never a timer. `attempt` moves the wait key, so tapping this
       *during* an outage restarts the deadline instead of redrawing the notice it just cleared. */
    const onTryAgain = useCallback(() => {
        setAttempt(count => count + 1);
        if (memberId) void refreshMine({ days, memberId });
        else void refreshHousehold({ days });
    }, [days, memberId, refreshHousehold, refreshMine]);

    const gate = upcomingGate({
        hasAnswered,
        hasRows: rows.length > 0,
        unreachable: reach === 'unreachable',
    });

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

                {gate === 'waiting' && (
                    <EmptyState icon='clock' size='sm' title={strings.app.loading} />
                )}

                {/* A notice rather than a full-page refusal: this is a panel, and `CALENDAR.md` §3
                    has it sitting inside a screen that is about something else. */}
                {gate === 'noAnswer' && <NoAnswerNotice onTryAgain={onTryAgain} />}

                {gate === 'empty' && (
                    <EmptyState icon='calendar' size='sm' title={strings.calendar.upcoming.empty} />
                )}

                {gate === 'rows' && (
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
