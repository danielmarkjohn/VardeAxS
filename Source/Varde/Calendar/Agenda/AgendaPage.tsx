import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { eventDetailPathTo } from '../../houseShellState';
import { useSignedInMember } from '../../Identity/IdentityContext';
import { Everyone } from '../../Progression/Profile/Profile';
import { useQueryReach } from '../../useQueryReach';
import { ForMember, ThisWeek } from './Agenda';
import { AgendaView } from './AgendaView';
import { buildAgenda } from './agendaState';

/**
 * How far ahead a personal agenda looks.
 *
 * Seven, so switching between "mine" and "the whole house" changes *whose* rather than *how long* —
 * `ThisWeek` covers the household's week, and a personal agenda over a different span would make
 * the toggle silently do two things at once. `Horizon.MaximumDays` is 90; this is nowhere near it.
 */
const personalAgendaDays = 7;

/**
 * What the household has on — the landing screen at `/house/today`.
 *
 * `CALENDAR.md` §3 calls this the module's payoff: *"A family does not experience Tuesday as three
 * lists in three screens."* One query answers it, and the grouping the answer arrives in is the
 * server's, so this container is unusually thin — a query, one local toggle, and a navigation.
 *
 * ── Two things this page deliberately does not do ────────────────────────────────────────────────
 *
 * **It does not work out what day it is.** `AgendaDay.isToday` is stamped server-side against
 * `IHouseholdClock.Today()`; the browser's clock is never consulted, here or in `agendaState`. A
 * tablet left on overnight would otherwise keep insisting it was yesterday.
 *
 * **It does not merge the three groups.** They arrive separate and are drawn separate. See the
 * header of `agendaState.ts`.
 *
 * The member list comes from `Progression`'s `Everyone` rather than from `Household`'s `AllMembers`.
 * `Everyone` is a plain snapshot query carrying the same `name` and `avatar`, and nothing depends on
 * it: an empty list degrades to no avatar at all, never to the wrong one.
 *
 * ⚠ **The reason originally given for that choice was wrong, and it is worth reading before the next
 * screen repeats it.** It said *"every observable query in this application currently resolves to an
 * empty set — a live platform defect being tracked separately"*. That defect is
 * `Planning/backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md`, and the record opens with
 * a ✅: it was root-caused and fixed on **2026-08-10**, one day before this sentence was written. The
 * MongoDB driver was re-targeting away from the configured address without `directConnection`;
 * `appsettings.Development.json` sets it and has since. Re-measured in a browser on 2026-08-11:
 * `AllMembers` delivers the household's three members over SSE, and `Kitchen`'s `AllPlans` and
 * `AllDishes` deliver a full week.
 *
 * The same sentence stood on **five** screens and four of them changed a query because of it. Nobody
 * re-ran it, because it was written down and it agreed with the last screen that had written it down.
 * The choice above is still fine on its own merits — `Everyone` answers this question and is already
 * loaded — so the code is unchanged and only the reason is corrected.
 */
export const AgendaPage = () => {
    const member = useSignedInMember();
    const { surface } = useSurfaceMode();
    const navigate = useNavigate();

    const [mine, setMine] = useState(false);

    const memberId = member.memberId;
    const [household, refreshHousehold] = ThisWeek.when(!mine).use();
    const [personal, refreshPersonal] = ForMember.when(mine).use({
        days: personalAgendaDays,
        memberId,
    });
    const [profiles] = Everyone.use();

    const agenda = mine ? personal : household;
    const days = useMemo(() => buildAgenda(agenda.data), [agenda.data]);

    const members = useMemo(
        () =>
            (profiles.data ?? []).map(profile => ({
                memberId: profile.memberId,
                name: profile.name,
                avatar: profile.avatar,
            })),
        [profiles.data]
    );

    // A projection that has not caught up must look like "not yet", never like a crash — and never
    // like an empty week, which is a statement this screen would be making on no evidence.
    //
    // The test is whether the `days` array has arrived, not whether `data` is set: the generated
    // proxy's `defaultValue` for a `QueryFor<T>` is `{}`, so `data` is truthy from the first render
    // and a plain null check would skip this branch every time.
    const hasArrived = Array.isArray(agenda.data?.days);

    /*
     * ⚠ **`!hasArrived && isPerforming` is a PERMANENT condition when the query fails at the
     * transport.** Arc's `useQuery` swallows the rejection and leaves the result at
     * `isSuccess: true, isPerforming: true` for ever — see `queryReachState.ts` — so the branch below
     * was an exit-free loading screen on `/house/today`, which is the first thing a child sees when
     * she opens the household. The guard above is right about never claiming an empty week; it had
     * no way to stop claiming an answer was coming.
     */
    /*
     * ⚠ **And the wait key is what makes the recovery below more than decoration.** Tapping *Try
     * again* while the house is still down re-performs a query that is still out, so `waiting` never
     * goes false across the tap; without a key naming this wait, the deadline would still be holding
     * the elapsed time of the wait she tapped to end, and the notice would redraw in the frame it was
     * cleared. The scope belongs in the key beside the attempt for the same reason: flipping between
     * the household's week and her own swaps one in-flight query for another, and the incoming one
     * would otherwise be born past its own deadline.
     */
    const waiting = !hasArrived && agenda.isPerforming;
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(waiting, undefined, `${mine ? 'mine' : 'house'}:${attempt}`);

    /* Whichever of the two queries is live is the one to ask again. ⚠ The personal one is re-performed
       WITH its arguments: `PerformQuery` hands on whatever it is given, so a bare call re-runs a query
       whose required parameters are now undefined — it returns 200, issues no request, and lands on
       the generated default. */
    const onTryAgain = () => {
        setAttempt(previous => previous + 1);
        void (mine ? refreshPersonal({ days: personalAgendaDays, memberId }) : refreshHousehold());
    };

    if (reach === 'unreachable' && !hasArrived) {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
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

    /*
     * ⚠ `'today'` is passed, and this screen is the reason the origin exists at all. An entry
     * tapped on today's agenda used to return to the WEEK GRID, because the entry screen had one
     * destination for everybody — so a child who asked for one thing on today's list was moved to a
     * screen she had not opened. On a wall tablet there is no address bar and no browser chrome to
     * reason her way back with.
     */
    return (
        <AgendaView
            days={days}
            members={members}
            surface={surface}
            mine={mine}
            onToggleScope={() => setMine(current => !current)}
            onOpenEvent={eventId => navigate(eventDetailPathTo(eventId, 'today'))}
        />
    );
};
