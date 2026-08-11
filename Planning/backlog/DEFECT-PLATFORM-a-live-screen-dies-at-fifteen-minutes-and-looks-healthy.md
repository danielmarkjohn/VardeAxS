# A live screen stops being live after fifteen minutes, and looks exactly as it did when it worked

🔴 **Every observable query in this application rides one shared Server-Sent Events hub. When that
hub goes, every live screen freezes at once, keeps showing what it last heard, and says nothing —
for ever.** The abandonment is a `console.log`; no callback fires, no flag flips, no result object
changes. The wall tablet is the case that matters, because it is never reloaded.

Proposed by
[`../agent-reports/2026-08-11-when-the-lan-goes-down.md`](../agent-reports/2026-08-11-when-the-lan-goes-down.md)
§10.3, by reading. Left open by all four passes of
[`DEFECT-PLATFORM-a-failed-query-never-stops-loading.md`](DEFECT-PLATFORM-a-failed-query-never-stops-loading.md),
which is the **one-shot** half and says so: `useQueryReach` watches a query that never came back, and
an observable that delivered once and went quiet is not "still performing".

✅ **Closed 2026-08-11**, and every claim below was produced by running an outage against a
health-checked server rather than by reading. Two of the research report's own claims did not survive
that — see *What was believed and was not true*.

## Why this is a sibling record rather than another pass on the one-shot one

Same household symptom, different everything else. The one-shot defect is a **wait that never ends**,
so a deadline on the wait is the instrument. This is a **wait that ended correctly** followed by
silence, so there is no wait to time; the instrument has to be the transport itself. They also fail
on different wires — `/api/...` against `/.cratis/queries/sse` — and recover differently: a one-shot
query can be re-performed, a subscription cannot.

## The mechanism, measured

| Fact | How it was established |
|---|---|
| One hub, one counter | `queryConnectionCount` is 1; `queryDirectMode` false; `<Arc>` defaults the transport to SSE and `App.tsx` passes no transport prop. Confirmed in the browser: the whole app opens exactly one `EventSource` on `/.cratis/queries/sse` |
| The counter climbs monotonically | Server stopped under a live picker: `Reconnect: attempt 1 in 1000ms`, `2 in 1500ms`, … `19 in 10000ms`, `20 in 10000ms` … exactly `min(500 + 500n, 10000)` |
| **Abandonment at 916.7 s** | `Reconnect: abandoned after 100 attempts` — measured. Exactly **100** attempt lines before it, and **nothing whatsoever logged after it** for the remaining 170 s of the run |
| It does not come back afterwards | The client stops issuing requests. This is the client's own behaviour and does not depend on the server: after 916.7 s there are no further attempts to succeed |
| It *does* come back before then | Server stopped at t+2 s and restarted at t+149 s: `SSE hub connection established` at **t+156.7 s**, unprompted, no reload, no tap. The library is not naive; the failure is only at the far end |

**914.5 s was derived by reading and 916.7 s was measured.** The research report's arithmetic is
right, and the 2.2 s is the hundred connection attempts themselves. The fifteen-minute figure stands.

## What a person saw while all that happened

Norwegian, kiosk surface, `lang=nb-NO` read back on every observation.

| Stage | The member picker |
|---|---|
| Healthy | «Hvem er det?», the clock, Emily · Pappa · Mamma |
| Server stopped, t+10 s / t+45 s / t+120 s | **Identical.** Three faces. Clock ticking correctly, 14:13 → 14:15. **Zero `role='status'` regions in the document** |
| t+300 s / t+600 s / t+880 s / t+960 s | Identical again. Past abandonment, identical still |

⚠️ **And then the sharper staging, because "nothing changed" is not the same as "it was wrong".** The
hub was blocked while the server was left **healthy** (`/health/ready` 204 throughout), and a fourth
member was really added to the read model `AllMembers` observes:

| t | Read model | The wall tablet |
|---|---|---|
| t+40 s | **four** members | — |
| t+50 s | four | **three faces**, no spinner, no notice, no error |
| t+90 s | four | three faces, still |
| t+125 s (block lifted at 95 s) | four | four faces — it recovers on its own |

A person joined the household and the screen on the wall did not know. Nothing on it was wrong-looking;
it was simply out of date, confidently, with a correct clock above it. **That is the whole defect**,
and it is the shape [`../../.ai/rules/react.md`](../../.ai/rules/react.md) already warns about at the
level of a default value — here it is not a default at all, but *the last true answer, kept for ever*.

The instrument was proved first: on a healthy hub the same insert redrew the picker within 5 s and
the matching delete redrew it back. A staleness claim measured with a probe that cannot detect change
would be worth nothing.

## What was believed and was not true

⚠️ **1. `<Arc>` does not accept an `observableQueryDiagnostics` prop.** §10.3 and the one-shot record
both say to "subscribe `<Arc>`'s `observableQueryDiagnostics`". `ArcProps` has no such field
(`Arc.tsx:20`–`70`); `<Arc>` **constructs** the diagnostics itself and puts it on `ArcContext`
(`:86`, `:117`). Harmless on its own — it is read with `useContext(ArcContext)`, exactly as
`MemberPicker` already reads `reconnectQueries`.

⚠️ **2. And that diagnostics object is a dead instrument in this application — this is the expensive
one.** `Arc.tsx:86` builds it with `() => getSharedMultiplexer()`, closed over
**`@cratis/arc.react`'s module instance** of `ObservableQueryMultiplexer.js`. The generated proxies
populate a **different** instance. Measured side by side in the browser, on a member picker that was
working perfectly:

```
HUBPROBE arcMux=0 myMux=[{"index":0,"isConnected":true,"queryCount":1}]
```

`arcMux` is `<Arc>`'s own snapshot: `connections: []`, `configuredConnectionCount: 0`,
`isConnected: false`, `health.allQueriesConnected: false` — **permanently, on a healthy house**.
`myMux` is `getSharedMultiplexer()` imported directly by the app, which returns the live pool.

**An indicator built on the sanctioned instrument would have reported the house unreachable, always.**
It was built that way here first, and the way it announced itself is worth recording: the notice
simply never appeared during a staged outage. ⚠️ **The healthy-house control had already passed, and
it passed *because* the instrument was dead** — a notice drawn on `isConnected === false` shows
nothing when that value is stuck at the value that means "fine, say nothing". **A control that a
broken instrument passes is not a control**, and this one was the reassuring half of the pair.

⚠️ **3. The counter does not "reset to 1 each cycle".** The one-shot record's third pass observed
`Reconnect: attempt 1` repeating and concluded the 100-attempt budget might never be reached, leaving
the fifteen minutes "doubly unverified". That was an artifact of the block pattern: it blocked
`*/.cratis/queries/sse/*` — with the trailing slash — which matches `/subscribe` and `/unsubscribe`
and **not the stream itself**. So the `EventSource` connected, `onopen` fired, `_policy.reset()` ran
(`ServerSentEventHubConnection.ts:200`), and only the subscribe POST failed. Block
`*/.cratis/queries/sse*` and the counter climbs to 100. The observation was real and the mechanism it
was attributed to was not.

⚠️ **4. `snapshots$` is a pull, not a push.** It is a plain `Subject` published from `getSnapshot`,
`beginTracking` and `endTracking` only (`ObservableQueryDiagnostics.ts:44`–`60`), the last two being
query-hook mount and unmount. Nothing publishes when the transport drops, so a subscription that just
waits never fires during the outage it was added for. Read-verified, not measured.

## What was built

| File | What it is |
|---|---|
| `Source/Varde/hubReachState.ts` | pure. `HubStanding = 'idle' \| 'carrying' \| 'dropped'`, `hubStandingOf(reading)`, `isStale(standing, hasEverCarried)`, `hasEverCarriedAfter(...)`, `staleAfterMs = 30_000`. Specced under `for_hubReachState/` |
| `Source/Varde/useHubReach.ts` | the reading. Polls `getSharedMultiplexer()?.getConnectionsSnapshot()` every 4 s and hands the verdict to `useQueryReach` |
| `Source/Varde/.frontend/App.tsx` | `HouseConnection`, first child of `<main>`, on every surface |

**No new words.** `NoAnswerNotice` with `stale` and `common.noAnswer.child.line` — the `stale` variant
had existed since the notice was written and **had never rendered**. No locale key was added in either
language, which is the same shape the one-shot record found on `NotificationSettingsPage`: the honest
sentence was already written and nothing could reach it.

### Three decisions worth keeping

**`'idle'` is a real answer, not a missing one.** The hub is closed *on purpose* when the last
subscription is released, and the shared multiplexer does not exist at all until the first observable
query mounts. So "not connected" is the ordinary resting state of a screen built entirely from
one-shot queries — the child's board is one. Reading it as an outage would have papered the notice
permanently over the board. Verified: board loaded as Emily with the hub blocked, full board drawn,
no notice at t+20 s, t+50 s and t+75 s.

**`hasEverCarried` is what keeps this off a cold load.** A page opened into an outage also reads
`dropped`, and on that path the screen's own no-answer state is already correct and already shipped —
`MemberPicker` draws a whole `NoAnswerScreen`. Two notices about one failure is worse than either, and
the wrong one would be this one: nothing there is *stale*, because nothing there was ever true.

**Thirty seconds, not eight.** A different question deserves a different deadline: 8 s asks whether an
answer is still coming, 30 s asks whether what is already drawn can still be trusted while the library
retries underneath. By 30 s the policy has tried and failed nine times. ⚠️ It is a judgement, not a
measurement, exactly as `unreachableAfterMs` is.

### What it deliberately does not do

- **No reconnect loop of its own.** One policy, one owner, and the owner is the library. The poll
  reads a local in-memory array and sends nothing.
- **No countdown, no attempt number, no "reconnecting…".** §10.3 is right that a counter in a kitchen
  is an anxiety generator.
- **It does not raise `maxAttempts` or force a reconnect on a timer.** The recovery is a person
  tapping, which is the same ruling the one-shot record made and for the same reason: a screen that
  re-tries on a timer looks identical whether it is working or not.

## What was verified, and how

Own stack, own ports (`varde-a3d415bc`, app 5341, Chronicle 35341, Mongo 27341, CDP 9341/9342, OTLP
**4341** — ⚠️ 4417, which `.env.example`'s worked example prints, was avoided on the standing warning
that it is held). Signed in as Emily where signed in at all, kiosk surface, Norwegian seeded into
`localStorage` before the document runs; `document.documentElement.lang` read back **`nb-NO` on every
observation**. `/health/ready` checked before and after every run.

⚠️ **The outage is staged by stopping the server, and that is not a preference.** `Network.setBlockedURLs`
governs **new** requests only — an `EventSource` that is already open stays open, so a block applied to
a settled screen changes nothing and the first run of this harness reported a healthy hub during a
"total outage". `Network.emulateNetworkConditions {offline: true}` does not tear it down either:
measured, zero reconnect lines and zero failed requests across a 3 s toggle. The block is still needed —
it is what stops the hub reconnecting once the server returns — but something has to kill the live
stream first, and only stopping the process did.

| Claim | Evidence |
|---|---|
| **Positive control — the defect, unmodified build** | server stopped under a live picker: three faces at t+10 s, t+45 s, t+120 s; **zero `role='status'` regions**; clock ticking correctly throughout |
| **Positive control — the stale lie, unmodified build** | hub blocked, server healthy (204), a fourth member really inserted: **three faces at t+50 s and t+90 s** against four in the read model. No spinner, no notice, no error |
| **Positive control — the probe can see a change** | same insert on a **healthy** hub: the fourth face appeared within 5 s, and the matching delete removed it within 5 s |
| **The abandonment** | `Reconnect: abandoned after 100 attempts` at **916.7 s**, exactly 100 attempt lines before it, nothing logged after it |
| **Recovery before abandonment** | server restarted at t+149 s → `SSE hub connection established` at t+156.7 s, unprompted |
| ⚠️ **The instrument was dead, and the healthy control hid it** | `arcMux=0` beside `myMux=[{isConnected:true,queryCount:1}]` on a working picker. The first build of this change never drew the notice at all under a real outage |
| The fix, Norwegian, kiosk | t+25 s **nothing** (under the deadline) → t+50 s and t+80 s **«Får ikke kontakt med huset.» / «Det som står på skjermen kan være gammelt.»** + a kiosk-sized *Prøv igjen*, `role='status'`, **with the three faces still drawn beside it** |
| **The tap, during the outage** | *Prøv igjen* tapped with the hub still blocked: `role='status'` count **0** 120 ms later, still quiet at t+95 s, notice back at **t+125 s** — about thirty seconds after the tap, not 0.0 s. The `waitKey` does its job |
| Recovery, end to end | block lifted at t+130 s, a fourth member inserted at t+135 s: at t+175 s the notice is **gone** and **PROBE-A3D4 is on screen**. The house is live again and the app says so by saying nothing |
| **No false alarm on a screen with no observable** | Emily's board at `/` with the hub blocked: the full board — «Hei, Emily!», 55 kr, four chores with «Ikke i dag» — and **no notice** at t+20 s, t+50 s, t+75 s |
| No false alarm on a healthy house | the picker, untouched, 90 s: no notice at t+20 s, t+50 s, t+90 s |
| The specs can fail | two mutations in opposite directions. Breaking the `'idle'` guard reddened **exactly one** spec; making `isStale` ignore `hasEverCarried` reddened **exactly two**, both about the distinction. Both edited back by hand; `git diff` on `hubReachState.ts` clean afterwards |
| No uncaught exceptions | `Runtime.exceptionThrown` count **0** across every run above, control and fixed |
| Gates | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. **207 files / 1250 tests** (206/1240 before), so the new spec file loads and the barrel-import trap did not fire |
| The household is as it was found | the probe member was inserted into the `members` read model and deleted again in the same run, every time. **No command was executed against the household**; the only writes were `POST /api/identity/sign-in` for Emily |

## What is not verified

- ⚠️ **The 90-second kiosk idle sign-out means the wall tablet's sixteen-hour screen is the member
  picker, not any signed-in screen.** `useIdleSignOut` fires at `afterMs = 90_000`, so a run staged on
  a signed-in surface returns to the picker before two minutes are up — observed, mid-measurement. It
  is why the picker is the screen this record measures. **Whether that is the right resting screen is
  a separate question nobody has asked**, and it interacts with this defect: signing out during an
  outage calls a server that is not answering.
- **Only one observable screen was staged.** `AllMembers` on the picker. The other live `.use()` sites
  — `HouseholdPage`, `RewardsPage`, `MealPlannerPage`, `MealWeekPage`, `RoutineCatalogPage`,
  `ChoresPage`, `HelpingBoardPage` — were not opened under an outage. They share the one hub and the
  one notice, so the argument is that they cannot differ; it is an argument.
- ⚠️ **Not one of the child's own three screens (`/`, `/progress`, `/rewards`) holds an observable
  subscription, and only `MealWeekPage` does anywhere under `/house/*`.** Measured by reading every
  `.use()` call site: fifteen, of which the child reaches two. So the screens this notice protects are
  mostly **parent** screens plus the picker. That is a smaller blast radius than §10.3 implies, and it
  is the opposite of the usual finding here.
- **The 30-second deadline is a judgement and is unmeasured**, exactly like the 8 s one. Nobody has
  timed an access-point re-association on the household's own LAN, which is the number it is defending
  against.
- **The dual-module-instance root cause was not chased.** It is established that `<Arc>`'s accessor and
  the app's resolve to different module instances, and the fix routes around it. *Why* Vite produces
  two instances of `ObservableQueryMultiplexer.js` — and whether a `resolve.dedupe` entry for
  `@cratis/arc` would fix the diagnostics for everyone — was not determined. **It is worth determining,
  because anything else in Arc that closes over a module singleton has the same hazard.**
- **Nothing was seen on a phone width, on a real tablet, as an installed PWA, or with a screen reader.**
  Every observation is headless Chrome at 1280×800, kiosk. The notice is `role='status'` and nobody has
  heard it.
- **The notice's effect on the kiosk layout was eyeballed in one screenshot, not measured.** It takes
  roughly 150 px off a board that
  [`../../.ai/rules/react.md`](../../.ai/rules/react.md) says must never scroll. On the picker there is
  room; on a full board during an outage there may not be.
- **`useHubReach` has no unit spec** — the suite has no renderer, the same limitation the one-shot
  record records for `waitKey`. `for_hubReachState/` specs the pure half; the hook is verified by
  outage only.
- **The member-switch half of `waitKey` was not staged** here either, and this hook only ever changes
  its key on a tap.
- **`dotnet build` and `dotnet test` were not run** — nothing here touches a `.cs` file. ⚠️ The
  `MultipleGlobalAnalyzerKeys` collision is live on this commit and announces itself loudly in the
  app's own build log, naming both `.globalconfig` copies.
- **What happens to a *command* during a hub outage was not tested.** Sign-in is a POST that never
  touches the hub, so the faces on a stale picker are still tappable — that is why the notice sits
  beside them rather than replacing them, and it was reasoned rather than measured.

**Done when:** ~~a live screen that has stopped being live says so, and a person can act on it.~~
✅ Done. **Verify by** blocking `*/.cratis/queries/sse*` — no trailing slash — stopping the server to
tear the live stream down, and watching a picker that has already drawn its faces for a minute.
⚠️ **Not by blocking alone**, which leaves the open stream running and stages no outage at all.
