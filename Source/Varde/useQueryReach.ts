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
 * ── Why there is a third parameter ───────────────────────────────────────────────────────────────
 *
 * Resetting when the answer lands covers every wait that *ends*. It does not cover a wait that is
 * replaced by another one while it is still out, and there the omission inverts the hook: `waitedMs`
 * is still holding the old wait's elapsed time, so the new wait is born past its own deadline and
 * the screen says the house is unreachable before it has asked. Two ways in, both real:
 *
 *   • **A member switch mid-flight.** The board's queries re-key on the member; `isWaiting` never
 *     goes false across the switch, so the incoming member's screen inherits the outgoing one's
 *     clock.
 *   • **A person tapping *Try again*.** The recovery control on eight surfaces re-performs a query
 *     that is still out, which is the same shape — and it is worse here, because the notice she is
 *     trying to clear is the thing that never clears. Every *Try again* verified so far was tapped
 *     **after** the outage was lifted, so the query answered, `isWaiting` went false, and this path
 *     was never taken. Tapping it while the house is still down is what exposes it.
 *
 * `waitKey` is whatever names *which* wait this is — a member id, a retry counter. Change it and the
 * clock starts again. Leave it off and the behaviour is exactly what it was: one continuous wait.
 *
 * @param isWaiting Whether the screen is still short of something it needs to draw.
 * @param deadlineMs How long that may go on. Defaults to {@link unreachableAfterMs}.
 * @param waitKey What this wait is for. Changing it restarts the clock.
 * @returns Whether the thing arrived, is still coming, or has stopped coming.
 */
export const useQueryReach = (
    isWaiting: boolean,
    deadlineMs: number = unreachableAfterMs,
    waitKey?: string | number,
): QueryReach => {
    const [waitedMs, setWaitedMs] = useState(0);

    useEffect(() => {
        if (!isWaiting) {
            // Back to zero the moment the answer lands, so the next wait — a refresh, a member
            // switch — is measured from its own beginning rather than from the last one.
            setWaitedMs(0);
            return undefined;
        }

        // And back to zero for a wait that begins while the previous one is still out, which is the
        // case the line above cannot see. Free when it is already zero: React bails out of a state
        // update to the same value, so the ordinary first wait does not re-render for this.
        setWaitedMs(0);

        // One timer rather than an interval. Nothing on screen changes between the start of the
        // wait and the end of it, so a ticking clock would re-render a loading screen eight times
        // to draw the same pixels.
        const began = performance.now();
        const timer = window.setTimeout(
            () => setWaitedMs(performance.now() - began),
            deadlineMs,
        );

        return () => window.clearTimeout(timer);
    }, [isWaiting, deadlineMs, waitKey]);

    return reachOf(isWaiting, waitedMs, deadlineMs);
};
