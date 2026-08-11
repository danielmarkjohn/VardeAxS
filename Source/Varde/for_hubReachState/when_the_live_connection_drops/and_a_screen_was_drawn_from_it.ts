import { describe, expect, it } from 'vitest';

import {
    hasEverCarriedAfter,
    hubStandingOf,
    isStale,
    staleAfterMs,
    type HubReading,
} from '../../hubReachState';
import { reachOf } from '../../queryReachState';

const reading = (...connections: { isConnected: boolean; queryCount: number }[]): HubReading =>
    connections;

describe('when the live connection drops and a screen was drawn from it', () => {
    it('should call the connection dropped once nothing riding it is up', () => {
        expect(hubStandingOf(reading({ isConnected: false, queryCount: 3 }))).toBe('dropped');
    });

    it('should say what is on screen may be old, but only once something has been drawn', () => {
        // The distinction the whole notice rests on. A cold load into an outage reads `dropped` too,
        // and on that path the screen's own no-answer state is already correct and already shipped —
        // `MemberPicker` draws a whole screen with no tiles and a Try again. Saying "this may be out
        // of date" over a screen that has never had anything on it is a second, wrong message about
        // one failure.
        expect(isStale('dropped', true)).toBe(true);
        expect(isStale('dropped', false)).toBe(false);
    });

    it('should hand the wait to the same clock every other screen uses', () => {
        // Same three words, same deadline arithmetic, one vocabulary — the notice appears when the
        // drop has outlasted `staleAfterMs` and not a moment before.
        expect(reachOf(true, staleAfterMs - 1, staleAfterMs)).toBe('waiting');
        expect(reachOf(true, staleAfterMs, staleAfterMs)).toBe('unreachable');
    });

    it('should give a longer rope than a query that never answered', () => {
        // Two different questions. Eight seconds asks whether an answer is still coming; this asks
        // whether what is already on screen can be trusted, and the library is still retrying
        // underneath it. A deadline as short as the query one would put a warning on a kitchen wall
        // every time the access point re-associates.
        expect(staleAfterMs).toBeGreaterThan(8_000);
    });
});

describe('when nothing is riding the live connection', () => {
    it('should say the connection is idle rather than down', () => {
        // ⚠ The false alarm this type exists to prevent. The hub is closed on purpose when the last
        // subscription is released, and the shared multiplexer does not exist at all until the first
        // observable query mounts — so "not connected" is the ordinary resting state of a screen
        // built entirely from one-shot queries. The child's board is one.
        expect(hubStandingOf(reading())).toBe('idle');
        expect(hubStandingOf(reading({ isConnected: false, queryCount: 0 }))).toBe('idle');
    });

    it('should never call an idle connection stale, however long the page has been open', () => {
        expect(isStale('idle', true)).toBe(false);
        expect(isStale('idle', false)).toBe(false);
    });
});

describe('when the live connection is carrying a screen', () => {
    it('should say so while any connection holding subscriptions is up', () => {
        expect(hubStandingOf(reading({ isConnected: true, queryCount: 2 }))).toBe('carrying');
        expect(
            hubStandingOf(
                reading({ isConnected: true, queryCount: 2 }, { isConnected: false, queryCount: 1 })
            )
        ).toBe('carrying');
    });

    it('should ignore an idle slot that happens to be down', () => {
        // A pool slot with nothing on it is not evidence of anything. Reading it as a drop would
        // report an outage on a healthy house the moment the pool grew past one connection.
        expect(
            hubStandingOf(
                reading({ isConnected: true, queryCount: 2 }, { isConnected: false, queryCount: 0 })
            )
        ).toBe('carrying');
    });

    it('should never call a carrying connection stale', () => {
        expect(isStale('carrying', true)).toBe(false);
    });
});

describe('when remembering whether the house has ever been heard from', () => {
    it('should latch on the first delivery and never let go', () => {
        // It must survive the drop it exists to describe, so it only ever goes one way. A page load
        // is what resets it, which is the correct scope: a reload is a new screen with nothing on it.
        expect(hasEverCarriedAfter(false, 'idle')).toBe(false);
        expect(hasEverCarriedAfter(false, 'dropped')).toBe(false);
        expect(hasEverCarriedAfter(false, 'carrying')).toBe(true);
        expect(hasEverCarriedAfter(true, 'dropped')).toBe(true);
        expect(hasEverCarriedAfter(true, 'idle')).toBe(true);
    });
});
