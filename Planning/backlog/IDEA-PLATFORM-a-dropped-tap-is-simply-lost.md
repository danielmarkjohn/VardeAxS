# A tap that meets a dropped connection is simply lost, and the domain already made retrying safe

🟠 **The wall tablet is the device in the house most likely to have a marginal connection and the
one whose user is least able to interpret a failure. Today a completion posted into a dead network
is discarded, and the app asks a seven-year-old to try again.**

## What happens today, exactly

`Chores/Board/BoardPage.tsx` `onComplete` turns the card green immediately — optimistic in
appearance, honest in fact, as its own comment puts it — then `await complete.execute()`. On any
failure the card reverts with a shake and one line of text appears.

That text is `strings.chores.board.completionFailed`: *"That did not work. Try again."* /
*"Det gikk ikke. Prøv en gang til."* It is what a `TypeError: Failed to fetch` collapses to, because
`failureMessage` deliberately passes an **empty** exception list to `commandProblemsOrFallback`. The
reasoning is sound and written down: *"a seven-year-old reading a stack trace is worse than no
explanation at all."*

The consequence is that a refusal and an outage are the same event on this screen. "You already did
that one today" and "the wifi dropped" are different sentences in every respect that matters — one
means stop, the other means do it again — and the child gets the second one for both.

And nothing retries. Grep across every `.ts` and `.tsx` under `Source/Varde` finds **no
`navigator.onLine`, no `online`/`offline` listener, no `visibilitychange` listener and no
`setInterval`**. There is no queue, no backoff, no outbox. The tap is gone.

A second exposure sits beside it, unexamined: **ten** slices return `ISubject`, and Arc serves them
over **Server-Sent Events**. The member picker — the first screen anyone sees — is rendered from one
of those subscriptions.

⚠️ **This paragraph said *websocket*, and it was wrong in a way that changes the fix rather than the
wording.** `Program.cs:244` really does call `app.UseWebSockets()` — the server supports both — but
`@cratis/arc.react`'s `<Arc>` defaults `queryTransportMethod` to `ServerSentEvents` and
`.frontend/App.tsx` passes no transport prop, so SSE is what ships.
[`../agent-reports/2026-08-11-when-the-lan-goes-down.md`](../agent-reports/2026-08-11-when-the-lan-goes-down.md)
§1.1 carries the citation chain. Three consequences for anything written against this record:

- `deploy/Caddyfile`'s `flush_interval -1` is doing real work for SSE specifically, and its own
  comment already named both transports correctly. **The deployment config was right and the prose
  was written against an assumption** — which is the tell to look for.
- **Reconnection is not absent, it is delegated.** An `EventSource` retries on rules a websocket does
  not, so "nothing handles the socket dropping" understates what the browser does for free and
  says nothing about what happens after it gives up.
- The connection is **shared**: `queryConnectionCount` is 1, so every live screen rides one
  multiplexed hub — one abandonment kills all of them at the same moment. That is a different and
  larger blast radius than a per-query socket, and it is the shape a fix has to be designed against.

## What makes a narrow fix safe here, and it is a domain property rather than a technical one

**`Complete` is already idempotent per (member, chore, day).** `Complete_AlreadyDoneToday` is the
rule, and it is not merely specced — `scripts/smoke.sh` proves it live against a running stack:
three posts of the same `choreId`, two of them back to back with no pause, the second and third
refused, and the balance moved by the reward exactly once
([`DUPLICATE-COMPLETION-LIVE.md`](DUPLICATE-COMPLETION-LIVE.md)).

That is precisely the property a retry needs. The dangerous case for any retry is the lost
*response*: the command succeeded, the acknowledgement never arrived, the client sends it again.
Here the second send is refused by the domain, not double-paid. The rule that exists to stop a child
farming one chore turns out to be the same rule that makes a network retry safe, and that is worth
noticing before anyone reaches for a request-id or a client-minted idempotency key.

**It does not generalise.** `Rewards/PayOut` settles an amount; sending it twice settles twice, and
there is no day rule to catch it. `Planning/Lists/AddItem` is safe against a *different* problem for
a different reason — `ItemId` is *"minted by the add command rather than supplied by the caller, so
the browser can never choose an id that collides with a line somebody else added while it was
offline in the shop"* — which protects against collision, not against duplication: two sends make
two lines of "melk", which the module explicitly says a household does anyway. So a general retry
layer applied to every command would be wrong, and would be wrong in the place that handles money.

## Why it earns its place on this deployment

Because of where the device is. A tablet screwed to a kitchen wall does not move to find signal, and
a kitchen is often the room furthest from the router with the most metal in it. This is not a
laptop that gets carried to a better spot.

Because of who is holding it. An adult who sees "that did not work" checks the wifi icon. A
seven-year-old taps harder. And the one thing that must never happen — that tapping harder pays her
twice — is the thing the domain already prevents, so the honest response to her instinct is to make
the retry work rather than to discourage it.

Because the household has no fallback. There is no offline copy, no paper board, and no second
service. When the LAN hiccups, this app is the only record of whether the bathroom got cleaned.

## What it touches

`Chores/Board/BoardPage.tsx`, a new pure module beside it (per [react.md](../../.ai/rules/react.md),
*"Push every rule into the state module"* — which is what makes the retry policy specifiable at
all), `Locales/en/chores.ts` and `Locales/no/chores.ts`, and possibly
`Identity/IdentityContext.tsx` for the connection signal.

## The shape worth building

**1. Tell the two failures apart.** Today's message is right for a refusal and wrong for an outage.
An outage should say the household is not reachable and that the tap is being retried; a refusal
keeps the server's own localized sentence. This is a branch on whether the result carries validation
results at all, and it is most of the value in this record.

**2. A bounded, in-memory retry for `Complete` only.** Two or three attempts with backoff over a few
seconds, the card holding a "sending" state instead of reverting, and an honest give-up that puts
the card back and says so. Not a queue — an in-flight request that does not surrender on the first
`Failed to fetch`. Abandoned on sign-out, on a member switch (`BoardPage` already resets everything
on `memberKey` change), and on the page being hidden.

**3. Spec it as a pure policy.** `shouldRetry(attempt, result)` and the state transitions are a
function; they belong in a state module under `for_<name>State/when_*/`, with no DOM and no clock,
exactly as `boardState.ts` is.

**Done when:** with the network interrupted mid-tap, the card stays in a sending state, recovers on
its own when the connection returns within the window, and — when it does not — reverts with a
message that says the household is unreachable rather than "that did not work".

**Verify by:** live, and then repeatably. Live: on the actual tablet, complete a chore with the
router's radio off, then turn it back on. Repeatably: in the browser path from
[`IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md`](IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md),
fail the first `POST /api/chores/complete` at the network layer and assert the second attempt
succeeds and the balance moved exactly once — that last clause is the one that matters, and
`scripts/smoke.sh` already knows how to check it.

**Size by:** no backend slices. One frontend state module, its specs, edits to `BoardPage`, two
locale keys in each language.

## What would make it a bad idea

**Background Sync.** It is the API this problem is shaped like, and MDN's own status banner reads
*"Limited availability — This feature is not Baseline because it does not work in some of the most
widely-used browsers"* (<https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API>).
Browser-compat data records `version_added: false` for both Safari and Firefox; it is a WICG
proposal (<https://wicg.github.io/background-sync/spec/>), not a W3C standard, and Chromium-only in
practice. It also requires a service worker, which requires a secure context, which this deployment
does not reliably have yet
([`IDEA-PLATFORM-the-lan-is-not-a-secure-context.md`](IDEA-PLATFORM-the-lan-is-not-a-secure-context.md)).
Building the household's reliability story on it would mean it works on one parent's phone.

**A persistent outbox replayed later.** Storing the tap in IndexedDB and flushing it when the
connection returns sounds strictly better and is worse, for three independent reasons:

- **The server owns the date.** `ChoreCompleted.CompletedOn` comes from `IHouseholdClock`, per
  [slice.md invariant 2](../../.ai/rules/slice.md). A completion queued at 23:55 and flushed at
  07:00 is recorded on the wrong day, breaks the streak it was meant to extend, and cannot be
  corrected — nothing in this app can decrease. See
  [`DEFECT-PLATFORM-the-day-boundary-is-unguarded.md`](DEFECT-PLATFORM-the-day-boundary-is-unguarded.md).
- **It only survives on installed apps.** WebKit deletes *"all of a website's script-writable
  storage after seven days of Safari use without user interaction on the site"*, exempting
  home-screen web apps (<https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>).
  A queue that silently empties itself on half the household's phones is worse than no queue.
- **It invites generalisation.** The moment there is an outbox, `PayOut` goes in it, and `PayOut`
  double-settles.

A retry measured in seconds cannot hit any of those. A queue measured in hours hits all three.

**Local-first, a client-side event log, CRDTs.** This is an event-sourced system whose identity is
server-side by invariant, whose uniqueness is enforced by the Chronicle kernel at append time
specifically because *"a validator reads before the append and two requests can both pass it"*, and
whose frontend is forbidden from re-implementing a single validation rule —
[react.md](../../.ai/rules/react.md) lists it as an anti-pattern: *"two rules that must agree
forever, and only one of them is localized."* A replicated local log needs its own copy of every one
of those rules and its own conflict resolution. For a household of four on one LAN with one server
in the hallway, that is an enormous amount of machinery to avoid a three-second retry.

**Making the whole app work offline.** The board could be cached and rendered from local state. It
would then show a board computed by the client, with the client's idea of what day it is and which
chores are unlocked — every one of which is a server-side decision today, with exactly one
implementation. The app is on the same LAN as its server; if the LAN is down, the household has a
different problem.
