/*
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 * Whether the live connection is still carrying the screens that are drawn from it.
 * ─────────────────────────────────────────────────────────────────────────────────────────────────
 *
 * The observable half of [`queryReachState`](./queryReachState.ts), and it exists because that
 * module's instrument cannot reach this failure. A one-shot query that never answers leaves
 * `isPerforming` true for ever, so a deadline on the wait can see it. An observable query that
 * delivered once and then went silent has `isPerforming` **false** — it answered, it is simply no
 * longer being told anything. No clock on the wait reaches that, because the wait ended.
 *
 * ── What actually breaks ─────────────────────────────────────────────────────────────────────────
 *
 * Every observable query in this application rides **one** Server-Sent Events hub — `<Arc>` defaults
 * `queryTransportMethod` to `ServerSentEvents` and `.frontend/App.tsx` passes no transport prop, and
 * `queryConnectionCount` is 1 (`node_modules/@cratis/arc/Globals.ts`). So there is one connection,
 * one reconnect counter, and one moment at which every live screen in the app stops being live
 * together.
 *
 * `ReconnectPolicy` retries on `min(500 + 500n, 10000)` ms and gives up after 100 attempts
 * (`ReconnectPolicy.ts:29`–`57`). Measured against a stopped server on this stack, the counter climbs
 * monotonically — 1, 2, 3 … 24 — exactly as the arithmetic says, because `reset()` is called from
 * `onopen` and a server that is not there never opens. Total budget: **914.5 seconds**, a quarter of
 * an hour. The abandonment is a `console.log` and nothing else; no subscriber callback fires, no flag
 * flips, and no result object changes.
 *
 * ⚠ **What a person sees during all of that is the screen they were already looking at, unchanged.**
 * Measured on the member picker with the server stopped: three faces at t+10 s, t+45 s and t+120 s,
 * the clock above them ticking correctly the whole time, and zero `role='status'` regions in the
 * document. Then measured again with the hub blocked and the server *healthy*, with a fourth member
 * really added: the tablet went on showing three. **A live screen that has died is pixel-identical to
 * one that is working**, which is worse than a spinner — a spinner is at least a claim the household
 * can see is wrong.
 *
 * ── The instrument, and the one that looks like it and is not ────────────────────────────────────
 *
 * The signal is the shared multiplexer's own account of its connections — per physical connection,
 * whether it is up and how many subscriptions are riding it. `getSharedMultiplexer()` from
 * `@cratis/arc/queries` returns the pool; `getConnectionsSnapshot()` reads it. Both are public
 * exports of a public subpath — `Arc.tsx` itself imports the first of them.
 *
 * ⚠ **`<Arc>`'s `observableQueryDiagnostics` is the obvious way to ask and it does not work in this
 * application.** `Arc.tsx:86` builds an `ObservableQueryDiagnostics` whose multiplexer accessor is
 * `() => getSharedMultiplexer()`, closed over **`@cratis/arc.react`'s own module instance** of
 * `ObservableQueryMultiplexer.js`. The generated proxies populate a **different** instance, so the
 * accessor answers `undefined` for ever and every snapshot reports
 * `connections: [], configuredConnectionCount: 0, isConnected: false` — **on a house that is
 * perfectly healthy**. Measured side by side in the browser on a working member picker:
 *
 *     HUBPROBE arcMux=0 myMux=[{"index":0,"isConnected":true,"queryCount":1}]
 *
 * ⚠ **So an indicator built on it would have said the house was unreachable, always, and its
 * behaviour on a healthy house is what makes that invisible** — a permanently-false `isConnected`
 * shows nothing at all when the notice is drawn on `false` being *wrong*. Reversing that reasoning
 * is how it was nearly shipped here: the healthy-house control passed, and it passed because the
 * instrument was dead. A control that can only be passed by a broken instrument is not a control.
 *
 * ⚠ **A second reason not to reach for it: the stream is a pull, not a push.** `snapshots$` is a
 * plain `Subject` published from exactly three places — `getSnapshot`, `beginTracking` and
 * `endTracking` (`ObservableQueryDiagnostics.ts:44`–`60`), the last two being query-hook mount and
 * unmount. Nothing publishes when the transport drops, so subscribing and waiting is a subscription
 * that never fires during the outage it was added to detect. Read-verified, not measured.
 *
 * ── What this module deliberately does not do ────────────────────────────────────────────────────
 *
 * It does not reconnect, retry, or touch the policy. One reconnect policy, one owner, and the owner
 * is the library — a second loop layered on top would produce two schedules racing over one
 * connection. This only decides what the app is willing to *claim* while the library's own schedule
 * runs, exactly as `queryReachState` does for a query that has not come back.
 */

/** One physical hub connection, as much of it as this module needs. */
export interface HubConnectionReading {
    /** Whether that connection is established and receiving messages. */
    readonly isConnected: boolean;
    /** How many live subscriptions are riding it. */
    readonly queryCount: number;
}

/**
 * A reading of the whole pool, shaped so the rules below can be specced without Arc.
 *
 * Structurally satisfied by what `ObservableQueryMultiplexer.getConnectionsSnapshot()` returns —
 * which is why the specs build one by hand and the hook passes the real thing.
 */
export type HubReading = readonly HubConnectionReading[];

/** What the live connection is doing, as a screen needs to know it. */
export type HubStanding =
    /**
     * Nothing is subscribed. There is no live screen, so there is nothing that could be going stale.
     *
     * ⚠ This is not the same as "connected", and collapsing the two is the false alarm this type
     * exists to prevent. The hub is **closed on purpose** whenever the last subscription is released
     * (`ServerSentEventHubConnection.unsubscribe` calls `close()` at zero), and the shared
     * multiplexer does not exist at all until the first observable query mounts. A screen built
     * entirely from one-shot queries — the child's board is one — would otherwise report the house
     * unreachable while every one of its queries was answering perfectly.
     */
    | 'idle'
    /** Something is subscribed and the connection carrying it is up. The screen is live. */
    | 'carrying'
    /** Something is subscribed and the connection carrying it is down. The screen has stopped moving. */
    | 'dropped';

/**
 * How long the connection may be down before a screen admits what is on it may be old.
 *
 * Thirty seconds, and the number is the library's own schedule read back. `ReconnectPolicy` waits
 * 1 000 ms before the first retry and adds 500 ms each time, so by thirty seconds it has tried and
 * failed **nine** times (1 000 + 1 500 + … + 5 000 = 27 000 ms, with the tenth attempt due at
 * 32 000 ms). A drop that survives nine attempts is not a blip.
 *
 * The pull the other way is that this is a wall tablet in a kitchen, and
 * [D3](../../Planning/Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md)'s room has no
 * appetite for a box that flickers. A short deadline would put a warning on the wall every time the
 * access point re-associates, and a warning that is usually wrong is one nobody reads when it is
 * right.
 *
 * ⚠ **It is a judgement, not a measurement**, exactly like `unreachableAfterMs` — nobody has timed a
 * reconnect on the household's own LAN with the microwave running. It is deliberately longer than
 * the 8 s query deadline because it is answering a different question: that one asks whether an
 * answer is coming, this one asks whether what is already on screen can still be trusted.
 */
export const staleAfterMs = 30_000;

/**
 * What the live connection is doing.
 *
 * @param reading The multiplexer's own account of its connections.
 * @returns Whether anything is riding the hub, and whether the hub is carrying it.
 */
export const hubStandingOf = (reading: HubReading): HubStanding => {
    const carrying = reading.filter(connection => connection.queryCount > 0);

    if (carrying.length === 0) return 'idle';

    // Any one connection still up is enough to call the app live. The pool is one connection deep on
    // this configuration, so the distinction is theoretical today — but reporting "dropped" because
    // the *second* slot of a larger pool is down would be a claim about a screen this reading cannot
    // identify, and the honest reading of a partly-connected pool is that the app is still being
    // told things.
    return carrying.some(connection => connection.isConnected) ? 'carrying' : 'dropped';
};

/**
 * Whether what is on screen may now be out of date.
 *
 * @param standing What the connection is doing right now.
 * @param hasEverCarried Whether the hub has delivered at least once since the page was opened.
 * @returns Whether a screen drawn from the hub should stop claiming it is current.
 */
export const isStale = (standing: HubStanding, hasEverCarried: boolean): boolean =>
    hasEverCarried && standing === 'dropped';

/**
 * Whether the hub has ever carried anything, carried forward one reading at a time.
 *
 * ⚠ **`hasEverCarried` is what keeps this notice off a screen that never had data**, and that is the
 * whole reason it exists rather than being inferred from the current reading. A cold load into an
 * outage also reports `dropped`, and on that path the screen's *own* no-answer state is already
 * correct and already shipped — `MemberPicker` draws a whole `NoAnswerScreen` with «Prøv igjen» and
 * no member tiles. Two notices saying different things about one failure is worse than either alone,
 * and the one that would be wrong is this one: nothing on that screen is stale, because nothing on
 * that screen was ever true.
 *
 * @param hasEverCarried What was known before this reading.
 * @param standing What this reading says.
 * @returns What is known after it.
 */
export const hasEverCarriedAfter = (hasEverCarried: boolean, standing: HubStanding): boolean =>
    hasEverCarried || standing === 'carrying';
