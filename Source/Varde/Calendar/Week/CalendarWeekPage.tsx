import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { DateOnly } from '@cratis/fundamentals';
import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { eventDetailPathTo } from '../../houseShellState';
import { useSignedInMember } from '../../Identity/IdentityContext';
import { AllMembers } from '../../Household/Members/Listing/Listing';
import { useQueryReach } from '../../useQueryReach';
import { ScheduleEventSheet } from '../Events/Schedule/ScheduleEventSheet';
import { toIsoDate, type DateParts } from '../calendarState';
import { CalendarWeekView } from './CalendarWeekView';
import { ForWeekOf, ThisWeek } from './Week';
import { buildWeek, isCurrentWeek, weekAnchorFor } from './calendarWeekState';
import { focusedDayOf } from './weekFocusState';

/**
 * The family week at `/house/calendar`.
 *
 * Two queries rather than one, and which is live is the whole of this container's state. `ThisWeek`
 * answers with no parameter at all — the household's clock decides which week that is — and the
 * moment somebody pages, `ForWeekOf` takes over with an explicit day. Going back to the current week
 * drops the anchor rather than computing today, which is the only way to return to it without the
 * browser ever forming an opinion about what day it is.
 *
 * `ForWeekOf` accepts **any** day and re-anchors to Monday itself, so paging is "the day it starts
 * on, plus or minus seven" and the Monday arithmetic — `Balance.StartOfWeek`, shared with Kitchen so
 * the two weeks line up column for column — stays on the server where there is one copy of it.
 *
 * The member list comes from `Household`'s `AllMembers`. An empty list costs the owned entries their
 * faces and nothing else.
 *
 * ⚠ The reason this used to give for reading `Progression`'s `Everyone` instead — *"every observable
 * query in the app currently resolves empty, which is a live platform defect tracked elsewhere"* —
 * has not been true since 2026-08-10 and was already false when it was written. It is the sharper
 * instance of the five, because it names `AllMembers` as the example and `AllMembers` is the query
 * painting the sign-in picker on every boot: anybody who had opened the app would have seen it
 * working. A first pass retracted the sentence and left the query; this one moved the query, because
 * `Everyone` ships every member's level, streak, earnings and outstanding balance to draw a face.
 * See `AgendaPage` for the measurement and the ruling it does and does not rest on.
 */
export const CalendarWeekPage = () => {
    const member = useSignedInMember();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    /** The day being asked about, or nothing while the household's own week is on screen. */
    const [anchor, setAnchor] = useState<DateParts | undefined>(undefined);
    const [sheetDay, setSheetDay] = useState<string | undefined>(undefined);

    /**
     * The day the household last tapped in the kiosk strip, or nothing if they have not.
     *
     * Deliberately *not* cleared when the arrows page: `focusedDayOf` drops a key the new week does
     * not hold, so paging falls back to today or to the Monday on its own. Clearing it here as well
     * would be a second copy of that rule, in a component, where it cannot be specified.
     */
    const [chosenDay, setChosenDay] = useState<string | undefined>(undefined);

    const [current, refreshCurrent] = ThisWeek.when(!anchor).use();
    const [chosen, refreshChosen] = ForWeekOf.when(!!anchor).use(
        anchor ? { date: DateOnly.parse(toIsoDate(anchor)) } : undefined
    );
    const [householdMembers] = AllMembers.use();

    const week = anchor ? chosen : current;
    const days = useMemo(() => buildWeek(week.data), [week.data]);

    // `PerformQuery` is a fresh closure on every render, so it is held in a ref rather than closed
    // over — the same note `BoardPage` carries.
    const refresh = useRef({ current: refreshCurrent, chosen: refreshChosen });
    refresh.current = { current: refreshCurrent, chosen: refreshChosen };

    const members = useMemo(
        () =>
            (householdMembers.data ?? []).map(member => ({
                memberId: member.id,
                name: member.name,
                avatar: member.avatar,
            })),
        [householdMembers.data]
    );

    const page = (direction: 1 | -1) => {
        const next = weekAnchorFor(week.data, days, direction);
        if (next) setAnchor(next);
    };

    /*
     * Which wait the deadline is measuring. A *Try again* tapped while the house is still down
     * re-performs a query that is still out, so `waiting` never goes false across the tap and the
     * clock would otherwise still hold the wait she was trying to end. The week anchor is in the key
     * beside it because paging to another week swaps one in-flight query for another — the incoming
     * week would inherit the outgoing week's elapsed time and be born past its own deadline.
     */
    const [attempt, setAttempt] = useState(0);

    const reload = async () => {
        setAttempt(previous => previous + 1);
        // The snapshot query behind the grid does not refresh itself, so a newly scheduled entry
        // only appears if this asks for it. Whichever of the two is live is the one to ask.
        if (anchor) {
            await refresh.current.chosen({ date: DateOnly.parse(toIsoDate(anchor)) });
            return;
        }
        await refresh.current.current();
    };

    const hasArrived = Array.isArray(week.data?.days);

    /*
     * ⚠ **`!hasArrived && isPerforming` never ends when the query fails at the transport.** Arc
     * swallows the rejection and leaves `isPerforming` true for ever (`queryReachState.ts`), so the
     * branch below was a loading screen with no error and no way out. The `hasArrived` test is right
     * and stays exactly as it was — it is what stops an unanswered week being drawn as an empty one;
     * what it could not do is stop the screen promising an answer that is not coming.
     */
    const waiting = !hasArrived && week.isPerforming;
    const reach = useQueryReach(
        waiting,
        undefined,
        `${anchor ? toIsoDate(anchor) : 'this-week'}:${attempt}`
    );

    if (reach === 'unreachable' && !hasArrived) {
        return <NoAnswerScreen surface={surface} onTryAgain={() => void reload()} />;
    }

    if (waiting) {
        return (
            <EmptyState
                icon='clock'
                size='lg'
                headingLevel='h1'
                title={strings.common.checking}
            />
        );
    }

    return (
        <>
            <CalendarWeekView
                days={days}
                members={members}
                surface={surface}
                isCurrent={isCurrentWeek(days)}
                focusedDay={focusedDayOf(days, chosenDay)}
                onPrevious={() => page(-1)}
                onNext={() => page(1)}
                onThisWeek={() => setAnchor(undefined)}
                onSchedule={day => setSheetDay(day)}
                onOpenEvent={eventId => navigate(eventDetailPathTo(eventId, 'calendar'))}
                onFocusDay={key => setChosenDay(key)}
            />

            <ScheduleEventSheet
                open={!!sheetDay}
                day={sheetDay ?? ''}
                memberId={member.memberId}
                onClose={() => setSheetDay(undefined)}
                onScheduled={() => {
                    setSheetDay(undefined);
                    void reload();
                }}
            />
        </>
    );
};
