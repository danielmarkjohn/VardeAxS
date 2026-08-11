import { ArcContext } from '@cratis/arc.react';
import { getSharedMultiplexer } from '@cratis/arc/queries';
import { useCallback, useContext, useEffect, useState } from 'react';

import {
    hasEverCarriedAfter,
    hubStandingOf,
    isStale,
    staleAfterMs,
    type HubStanding,
} from './hubReachState';
import type { QueryReach } from './queryReachState';
import { useQueryReach } from './useQueryReach';

/**
 * How often the live connection is asked how it is doing.
 *
 * Four seconds. It is a **local read** — `getConnectionsSnapshot()` maps the multiplexer's own
 * connection array and reads two getters off each, in memory, sending nothing anywhere. Four seconds
 * is slow enough to cost nothing on a tablet and fast enough that it adds at most four seconds to a
 * thirty-second deadline.
 *
 * ⚠ **The deliberately-not-taken alternative is `<Arc>`'s diagnostics snapshot**, which reads the
 * wrong module instance and additionally runs `JSON.stringify` over every cached result to estimate
 * its size (`QueryInstanceCache.ts:413`–`453`) — a poll's worth of work on the biggest thing on
 * screen. See [`hubReachState`](./hubReachState.ts) for why it cannot be used at all.
 *
 * ⚠ **A poll here is not a second reconnect policy**, and the distinction is the one this whole
 * change rests on. Nothing is retried, nothing is re-requested, no connection is opened or closed.
 * The library owns the schedule; this only looks at the result of it. A reconnect loop of this app's
 * own on top of the library's would be two schedules racing over one connection, which is precisely
 * what makes an outage unreadable.
 */
const readingIntervalMs = 4_000;

/** What {@link useHubReach} tells a surface. */
export interface HubReach {
    /**
     * `'answered'` while the house is being heard from, `'unreachable'` once it has been quiet long
     * enough that what is on screen may be old.
     *
     * ⚠ **The same three words as {@link useQueryReach} on purpose.** A screen should not have to
     * learn a second vocabulary for the second way the house can go quiet, and `'waiting'` means
     * exactly what it means there: the connection is down, the library is still trying, and it is
     * too early to say anything to anybody.
     */
    readonly reach: QueryReach;
    /**
     * Asks Arc to throw away every subscription and build a fresh connection.
     *
     * The only recovery there is for an observable. A subscription is not something you can call
     * again, so `reconnectQueries` — which tears down the cache's subscriptions, drops the shared
     * multiplexer and bumps the version every hook's effect depends on — is what `MemberPicker`
     * already uses, and this is the same door.
     *
     * ⚠ It is also the **only** way back once the policy has abandoned. Measured: the counter climbs
     * to 100 over 914.5 seconds and then stops for good, and nothing in the app is told.
     */
    readonly tryAgain: () => void;
}

/**
 * Watches the one connection every live screen in the app is drawn through.
 *
 * ── Why one hook, above every screen, rather than one per screen ─────────────────────────────────
 *
 * Because there is one connection. `queryConnectionCount` is 1 and every observable query is
 * multiplexed onto it, so a screen-by-screen indicator would be eleven copies of one fact, capable
 * of disagreeing with each other and each needing its own place to sit. The failure is a property of
 * the house, not of the page, and it is drawn where the house is drawn.
 *
 * It is also why this reports nothing at all on a screen built from one-shot queries: `'idle'` is a
 * real answer, not a missing one. See {@link hubStandingOf}.
 *
 * ── Why the deadline is `useQueryReach` and not a second timer ───────────────────────────────────
 *
 * The question — *how long has this been true, and is that long enough to say something* — is the
 * one `useQueryReach` was built for, including the part that was got wrong twice: a person tapping
 * *Try again* while the house is still down. The tap re-performs against a connection that is still
 * out, so the condition never goes false, so without a `waitKey` the notice she tapped to clear
 * would redraw in the same frame. The attempt counter below is that key.
 *
 * @returns Whether the house is being heard from, and the way to ask it again.
 */
export const useHubReach = (): HubReach => {
    const { reconnectQueries } = useContext(ArcContext);
    const [standing, setStanding] = useState<HubStanding>('idle');
    const [hasEverCarried, setHasEverCarried] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const read = () => {
            // `?? []` is the honest reading of "no observable query has ever mounted": there is no
            // pool yet, so nothing is riding anything, which `hubStandingOf` calls `'idle'`.
            const next = hubStandingOf(getSharedMultiplexer()?.getConnectionsSnapshot() ?? []);
            // Both of these are no-ops on an unchanged reading — React bails out of a state update
            // to the same value — so the ordinary case of a healthy house re-renders nothing at all
            // while this ticks.
            setStanding(next);
            setHasEverCarried(known => hasEverCarriedAfter(known, next));
        };

        read();
        const timer = window.setInterval(read, readingIntervalMs);
        return () => window.clearInterval(timer);
    }, []);

    const tryAgain = useCallback(() => {
        // Counted first and unconditionally, so the wait restarts even on the paths where
        // reconnecting cannot possibly work. That is the case this control is most needed in.
        setAttempt(count => count + 1);
        reconnectQueries?.();
    }, [reconnectQueries]);

    return { reach: useQueryReach(isStale(standing, hasEverCarried), staleAfterMs, attempt), tryAgain };
};
