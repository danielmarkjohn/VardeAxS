import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { Guid } from '@cratis/fundamentals';
import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { commandProblemsOrFallback } from '../../../commandProblems';
import { houseReturnFrom, readHouseOrigin } from '../../../houseShellState';
import { AllMembers } from '../../../Household/Members/Listing/Listing';
import { useQueryReach } from '../../../useQueryReach';
import { Cancel } from '../Cancel/Cancel';
import { RecurEventSheet } from '../Recur/RecurEventSheet';
import { RescheduleEventSheet } from '../Reschedule/RescheduleEventSheet';
import { ChangesTo } from './ChangeLog';
import { EventById } from './Detail';
import { EventDetailScreen } from './EventDetailView';
import { buildEventDetail, buildMoves } from './eventDetailState';

/**
 * One entry, at `/house/calendar/:eventId`.
 *
 * The id arrives through `useParams` rather than as a prop, so the row that opened the entry and
 * the browser's back button behave the same way and a link into it can be shared inside the house.
 *
 * Two queries, because there are two read models on this one stream and there have to be:
 * `CalendarEventDetail` maps `EventRescheduled` onto root-level properties with `SetFrom`, and a
 * children collection alongside those mappings is the combination that comes back silently empty.
 * `ChangesTo` is the second model, and it is what makes the old day showable at all.
 *
 * `AllEvents` in the same proxy is an observable query and is not used here; `EventById` is the
 * snapshot form and answers the same question for one entry, which is the whole of what this screen
 * needs.
 *
 * ⚠ The reason this used to give — *"every observable query in this application currently resolves to
 * an empty set, a live platform defect tracked separately"* — has not been true since 2026-08-10 and
 * was already false when it was written. See `AgendaPage` for the measurement. Asking one entry of a
 * one-entry query remains the right call; the justification was borrowed from a defect that had
 * already been closed.
 *
 * The member list is a separate question and it moved: it comes from `Household`'s `AllMembers`,
 * which carries an id, a name, an avatar and a role. `Progression`'s `Everyone` — read here until
 * 2026-08-11 on the strength of the same retracted sentence — also carries every member's level,
 * streak, earnings and outstanding balance, none of which this screen draws.
 *
 * The cancel command is offered to everybody and refused by the server where it should be — a child
 * may call off her own entries and not her sister's, and that rule reads `IMemberSession` on the
 * server rather than being guessed at here. Whatever it says comes back already localized and is
 * rendered untouched.
 */
export const EventDetailPage = () => {
    const { eventId } = useParams();
    const { search } = useLocation();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    /*
     * ⚠ Where *back* goes, carried in the URL rather than decided here.
     *
     * This screen used to have one destination for everybody — the week grid — so an entry opened
     * from today's agenda or from the long view returned somebody to a screen they had never been
     * on. On a wall tablet there is no address bar and no browser chrome to reason a way out with.
     *
     * The date was the obvious thing to infer it from, and it cannot work: an entry that is today
     * appears on the agenda AND on the week, and one three weeks out appears on the long view AND on
     * the week, so no rule over the entry's own data distinguishes the three screens. Where somebody
     * came from is a fact only the tap knows.
     *
     * Read off `useLocation` rather than `useSearchParams` because nothing here writes it, and an
     * origin nothing issued is discarded by `readHouseOrigin` — a hand-typed `?from=meals` falls
     * back to the calendar rather than sending back to the meal week.
     */
    const origin = readHouseOrigin(search);

    const isReadable = !!eventId && Guid.isGuid(eventId);
    const calendarEvent = isReadable ? Guid.parse(eventId) : Guid.empty;

    const [detail, refreshDetail] = EventById.when(isReadable).use({ calendarEvent });
    const [log] = ChangesTo.when(isReadable).use({ calendarEvent });
    const [householdMembers] = AllMembers.use();
    const [cancel] = Cancel.use();

    const [confirmingCancel, setConfirmingCancel] = useState(false);
    const [moving, setMoving] = useState(false);
    const [recurring, setRecurring] = useState(false);
    const [busy, setBusy] = useState(false);
    const [problems, setProblems] = useState<readonly string[]>([]);

    const refresh = useRef(refreshDetail);
    refresh.current = refreshDetail;

    const view = useMemo(() => buildEventDetail(detail.data), [detail.data]);
    const moves = useMemo(() => buildMoves(log.data), [log.data]);

    const members = useMemo(
        () =>
            (householdMembers.data ?? []).map(member => ({
                memberId: member.id,
                name: member.name,
                avatar: member.avatar,
            })),
        [householdMembers.data]
    );

    const callOff = async () => {
        setBusy(true);
        setProblems([]);

        cancel.calendarEvent = calendarEvent;
        const result = await cancel.execute();
        setBusy(false);

        if (!result.isSuccess) {
            setProblems(
                commandProblemsOrFallback(
                    result.validationResults.map(rejection => rejection.message),
                    result.exceptionMessages,
                    strings.calendar.cancel.refused
                )
            );
            return;
        }

        setConfirmingCancel(false);
        await refresh.current({ calendarEvent });
    };

    /*
     * ⚠ **The condition below is permanent when the query fails at the transport.** Arc swallows the
     * rejection and never clears `isPerforming` (`queryReachState.ts`), so an entry opened from the
     * week during an outage was a loading screen with no error and no way back — and the way back
     * matters here more than on most screens, because this one is reached by tapping a row and the
     * reader is now looking at a page that has nothing on it at all.
     *
     * Falling through instead would draw the *entry does not exist* screen over an entry that does,
     * which is the worse of the two failures: it is checkable, wrong, and about the household's own
     * data. Only the server may say that, and only once it has said something.
     *
     * ⚠ **And the wait key is what makes the *Try again* below work while the house is still down.**
     * The tap re-performs a query that is still out, so the expression never goes false across it and
     * the deadline would still be measuring the wait she tapped to end — putting the notice back in
     * the frame it was cleared. The entry id rides beside the attempt because moving from one entry
     * to another swaps one in-flight query for another.
     */
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(
        isReadable && !view.exists && detail.isPerforming,
        undefined,
        `${eventId ?? ''}:${attempt}`
    );

    const onTryAgain = () => {
        setAttempt(previous => previous + 1);
        void refresh.current({ calendarEvent });
    };

    if (isReadable && !view.exists && reach === 'unreachable') {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    if (isReadable && !view.exists && detail.isPerforming) {
        return (
            <EmptyState
                icon='clock'
                size='lg'
                headingLevel='h1'
                title={strings.common.checking}
            />
        );
    }

    /*
     * Both sheets close before the refresh rather than after it. Each re-reads the entry on every
     * opening, so a sheet still open while the query answers would re-seed its form mid-flight and
     * discard whatever had been typed since. Closing first makes the next opening the one that reads
     * the new values, which is also the only opening that wants them.
     */
    const settleAndRefresh = async (close: (open: boolean) => void) => {
        close(false);
        await refresh.current({ calendarEvent });
    };

    return (
        <>
            <EventDetailScreen
                detail={view}
                moves={moves}
                members={members}
                surface={surface}
                confirmingCancel={confirmingCancel}
                busy={busy}
                problems={problems}
                onBack={() => navigate(houseReturnFrom('event-detail', origin))}
                onConfirmCancel={setConfirmingCancel}
                onCancel={() => void callOff()}
                onMove={() => setMoving(true)}
                onRecur={() => setRecurring(true)}
            />

            <RescheduleEventSheet
                open={moving}
                calendarEvent={calendarEvent}
                entry={view}
                onClose={() => setMoving(false)}
                onMoved={() => void settleAndRefresh(setMoving)}
            />

            <RecurEventSheet
                open={recurring}
                calendarEvent={calendarEvent}
                entry={view}
                onClose={() => setRecurring(false)}
                onRecurred={() => void settleAndRefresh(setRecurring)}
            />
        </>
    );
};
