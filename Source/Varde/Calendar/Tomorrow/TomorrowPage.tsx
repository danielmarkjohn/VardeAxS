import { useMemo, useState } from 'react';

import { EmptyState, NoAnswerScreen } from 'Components';
import { useSurfaceMode } from 'DesignSystem';
import strings from 'Strings';

import { Everyone } from '../../Progression/Profile/Profile';
import { useQueryReach } from '../../useQueryReach';
import { ForHousehold } from './Tomorrow';
import { TomorrowView } from './TomorrowView';
import { buildTomorrow, hasAnswered } from './tomorrowState';

/**
 * What tomorrow is — the screen at `/house/tomorrow`.
 *
 * One query, no toggle, no navigation. The container is unusually thin because the server took every
 * decision worth taking: `HouseholdTomorrow` is assembled at the query edge from the calendar, the
 * meal plans and the period register, and it deliberately carries no chores, no routines and no
 * tasks — see `Tomorrow.cs`.
 *
 * ── Three things this page does not do ───────────────────────────────────────────────────────────
 *
 * **It does not work out what day tomorrow is.** `date` is stamped server-side from
 * `IHouseholdClock.Today()` plus one; the browser's clock is never consulted, here or in
 * `tomorrowState`. A tablet left on overnight would otherwise keep insisting tomorrow was today.
 *
 * **It does not scope to a member, and there is no query that would let it.** Everything on this
 * screen is household-shaped — a period is a fact about the house, a dinner concerns everybody by
 * definition — and three members' evenings drawn side by side on a kitchen tablet is a comparison
 * made by layout. One day, one list.
 *
 * **It offers no action.** Nothing here is tappable except the chrome above it. A bedtime screen
 * that can change the day is a bedtime screen somebody stays on.
 *
 * The member list comes from `Progression`'s `Everyone`, which is what `AgendaPage` and the week
 * both use — a plain snapshot carrying the same `name` and `avatar`. Nothing depends on it: an empty
 * list degrades to no avatar at all, never to the wrong one, so it is deliberately **not** part of
 * the wait below.
 */
export const TomorrowPage = () => {
    const { surface } = useSurfaceMode();

    const [tomorrow, refresh] = ForHousehold.use();
    const [profiles] = Everyone.use();

    const day = useMemo(() => buildTomorrow(tomorrow.data), [tomorrow.data]);

    const members = useMemo(
        () =>
            (profiles.data ?? []).map(profile => ({
                memberId: profile.memberId,
                name: profile.name,
                avatar: profile.avatar,
            })),
        [profiles.data]
    );

    /*
     * ⚠ **An empty tomorrow and an unreachable house are the same picture, and only one of them is
     * true.** This screen's whole empty state is the sentence «I morgen er en helt vanlig dag» —
     * which is a *claim*, and a perfectly ordinary-looking one. Of the four defaults-read-as-answers
     * found on 2026-08-11, three had their empty state guarded correctly and were wrong on the line
     * above it; this surface has no line above it, so the guard is the whole defence.
     *
     * `hasAnswered` tests that the events array arrived rather than that `data` is set — the proxy's
     * `defaultValue` is `{}`, so `data` is truthy from the first render.
     */
    const arrived = hasAnswered(tomorrow.data);

    /*
     * ⚠ **`!arrived && isPerforming` is a PERMANENT condition when the query fails at the
     * transport.** Arc's `useQuery` swallows the rejection and leaves the result at
     * `isSuccess: true, isPerforming: true` for ever, so without the reach below this branch is an
     * exit-free loading screen.
     *
     * ⚠ **And the wait key is what makes *Try again* more than decoration.** Tapping it while the
     * house is still down re-performs a query that is still out, so `waiting` never goes false
     * across the tap; with no key naming this wait, the deadline would still be holding the elapsed
     * time of the wait she tapped to end, and the notice would redraw in the frame it was cleared.
     * Every *Try again* verified before that was found had been tapped **after** the outage lifted,
     * which is why eight surfaces agreed and all eight were wrong.
     */
    const waiting = !arrived && tomorrow.isPerforming;
    const [attempt, setAttempt] = useState(0);
    const reach = useQueryReach(waiting, undefined, attempt);

    const onTryAgain = () => {
        setAttempt(previous => previous + 1);
        void refresh();
    };

    if (reach === 'unreachable' && !arrived) {
        return <NoAnswerScreen surface={surface} onTryAgain={onTryAgain} />;
    }

    if (!arrived) {
        return (
            <EmptyState icon='clock' size='lg' headingLevel='h1' title={strings.common.checking} />
        );
    }

    return <TomorrowView day={day} members={members} surface={surface} />;
};
