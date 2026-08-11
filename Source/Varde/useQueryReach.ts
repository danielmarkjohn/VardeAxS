import { useEffect, useState } from 'react';

import { reachOf, unreachableAfterMs, type QueryReach } from './queryReachState';

/**
 * Watches how long a screen has been short of something, and says when to stop expecting it.
 *
 * The thin half of [`queryReachState`](./queryReachState.ts) — one timer, and every rule about what
 * the elapsed time *means* lives next door where it is specced without a DOM or a clock.
 *
 * ── Why it takes a boolean rather than a query result ────────────────────────────────────────────
 *
 * A screen is rarely waiting on one query. The board wants a profile, a board and a set of
 * preferences, each with its own idea of what "arrived" means — a level that is a number, a
 * celebration tier above zero, an array with something in it. Handing this hook a `QueryResult`
 * would make it guess at all three; handing it the screen's own "am I still short of something"
 * expression keeps that judgement where the screen already makes it, and lets one hook cover a page
 * with any number of queries on it.
 *
 * It is also why this is **not** a wrapper around the generated `.use()`. Replacing twenty call
 * sites would change how every screen talks to the server in order to fix what one of them draws;
 * this is additive, opt-in, and one line at the call site.
 *
 * @param isWaiting Whether the screen is still short of something it needs to draw.
 * @param deadlineMs How long that may go on. Defaults to {@link unreachableAfterMs}.
 * @returns Whether the thing arrived, is still coming, or has stopped coming.
 */
export const useQueryReach = (
    isWaiting: boolean,
    deadlineMs: number = unreachableAfterMs
): QueryReach => {
    const [waitedMs, setWaitedMs] = useState(0);

    useEffect(() => {
        if (!isWaiting) {
            // Back to zero the moment the answer lands, so the next wait — a refresh, a member
            // switch — is measured from its own beginning rather than from the last one.
            setWaitedMs(0);
            return undefined;
        }

        // One timer rather than an interval. Nothing on screen changes between the start of the
        // wait and the end of it, so a ticking clock would re-render a loading screen eight times
        // to draw the same pixels.
        const began = Date.now();
        const timer = window.setTimeout(() => setWaitedMs(Date.now() - began), deadlineMs);

        return () => window.clearTimeout(timer);
    }, [isWaiting, deadlineMs]);

    return reachOf(isWaiting, waitedMs, deadlineMs);
};
