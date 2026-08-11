# When the LAN goes down

What Varde does when the household network, the home server, or one of its two databases stops
answering — and what a person standing in the kitchen sees while it happens.

> **Nothing in this document is verified by execution.** No build, no `dotnet test`, no `yarn` gate,
> no browser, no container, no cable pulled. Five agents were building in worktrees off this
> checkout while it was written, and the standing instruction was read-and-grep only.
>
> That caveat is heavier here than in most reports, because **every question asked is about runtime
> behaviour under a condition nobody has ever produced.** So the document keeps two claim types
> strictly apart:
>
> - **Read-verified** — "the code has no branch for this", "this function returns X on this path",
>   "this string is what the fallback resolves to". Cited to file and line. These are as good as a
>   careful reading gets.
> - **Predicted** — "so the tablet shows Y". Marked as such wherever it appears. A prediction that
>   two read-verified facts compose is still a prediction: it assumes the browser, the runtime and
>   the server behave as the code says they will, which is exactly the assumption this project has
>   been wrong about three times (`SESSION_HANDOVER.md` §2d).
>
> Section 11 lists every claim that can only be settled by pulling a cable, so the next agent knows
> which experiment to run rather than re-deriving this.
>
> Verified against **`749d95e`**. ⚠️ The tree moved twice during the pass — `09fdea8`, `859cc76` and
> `749d95e` all landed mid-read, and `BoardPage.tsx` changed underneath one of my citations. Every
> line number below was re-checked at `749d95e` after the last merge.

---

## 0. The short version

Six things are true today, and the first three are the report.

1. **A one-shot query that fails at the network layer is swallowed and never reported.**
   `useQuery`'s executor catches the rejection and does nothing — `catch { // Ignore }`
   (`node_modules/@cratis/arc.react/queries/useQuery.ts:81`–`82`). On a first mount the hook's state
   stays at `QueryResultWithState.initial(defaultValue)`, which declares
   **`isSuccess: true`, `hasExceptions: false`, `isPerforming: true`**
   (`node_modules/@cratis/arc/queries/QueryResultWithState.ts:29`–`41`). So the app's own reading of
   a hard network failure is *"still loading, and successful so far"*, permanently.

2. **The child's board is gated on exactly those two flags, and the guard written to stop it hanging
   does not cover this case.** `BoardPage.tsx:329`–`342` holds the board on a loading screen until
   the profile has a level and the preferences have settled, where "settled" means
   `hasResolved(shape) || !shapeIsLoading`. Both halves stay false forever on a swallowed failure.
   *Predicted:* the wall tablet shows **«Et øyeblikk …»** — *"Just a moment…"*
   (`Locales/en/app.ts:16`) — with a clock icon, until somebody reloads it.

3. **The live screens reconnect for about fifteen minutes and then stop, silently and permanently.**
   The observable transport retries on a shared policy capped at 100 attempts with a 10-second
   ceiling (`node_modules/@cratis/arc/queries/ReconnectPolicy.ts:29`–`57`); the abandonment is a
   `console.log` and nothing else (line 44). Nothing in the tree reads connection state. *Predicted:*
   the member picker sits on **«Finner alle …»** forever after that, and a reload is the only cure.

4. **The one string in the whole app that says the server is unreachable is on the sign-in screen**
   — `identity.signIn.unavailable`, *"Cannot reach the house server."* /
   «Får ikke kontakt med hjemmeserveren.» (`Locales/en/identity.ts:46`). Everywhere else a dropped
   LAN wears the same words as a rule the server refused.

5. **Two things in this codebase already get it right**, and they are the pattern to copy rather than
   invent: `payoutQueueState.ts`'s `classifySettlement` (`:299`–`325`) is the only code in the app
   that distinguishes *refused* from *no answer*, and it does it where money is; and
   `BoardPage.tsx:69`–`81` deliberately suppresses `TypeError: Failed to fetch` from a
   seven-year-old, which is the right instinct applied to the wrong half of the problem.

6. **The restore is more nearly possible than the roadmap implies, and is missing one specific
   thing.** The archive, the flags, the procedure and the failure-mode notes are all written and all
   correct (`deploy/README.md:501`–`557`). What is missing is not documentation: it is **an off-box
   copy that runs**, and **one recorded rehearsal**. Section 8.

**The recommendation is not offline-first.** It is *fail visibly and recover cleanly* — five small
changes, none of them a service worker, none of them a queue. Section 9 argues it, including the case
against the thing that sounds strictly better.

---

## 1. What actually connects to what

Three facts about the wiring decide almost everything below, and two of them contradict what the
corpus currently says.

### 1.1 The observable transport is Server-Sent Events, not a WebSocket

[`../../.ai/rules/general.md`](../../.ai/rules/general.md) says an observable query *"delivers its
rows over a websocket"*, and
[`../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md)
repeats it. **On this app's configuration it is SSE.**

| Where | What it says |
|---|---|
| `node_modules/@cratis/arc/Globals.ts:98` | library default is `QueryTransportMethod.WebSocket` |
| `node_modules/@cratis/arc.react/Arc.tsx:90`, `:110` | `<Arc>` overrides it: `props.queryTransportMethod ?? QueryTransportMethod.ServerSentEvents` |
| `Source/Varde/.frontend/App.tsx:207`–`211` | `<Arc>` is mounted with `development` and `httpHeadersCallback` and **no transport prop** |
| `node_modules/@cratis/arc/queries/ObservableQueryConnectionFactory.ts:61`, `:99`–`139` | `isSSE` therefore true; `queryDirectMode` is `false` and `queryConnectionCount` is `1` (`Globals.ts:100`–`101`), so every observable query in the app shares **one** multiplexed `ServerSentEventHubConnection` |

This is not pedantry. It changes the failure shape: one hub connection, one shared reconnect counter,
one abandonment event that kills every live screen in the app at the same moment. It also means
`deploy/Caddyfile:49`–`53` is doing real work — `flush_interval -1` is what SSE needs, and its own
comment already names both transports correctly. The corpus is the thing that is out of date, not the
deployment.

⚠️ `Program.cs:244` really does call `app.UseWebSockets()`, which is what makes the corpus claim look
confirmed. The server supports both; the client picks SSE.

### 1.2 The app has two independent paths to its data, and they fail separately

This is [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) invariant 11, and it is the single
most consequential thing in this report after §2. Restated only as far as this document needs:
`IReadModels.GetInstances` rides the **Chronicle gRPC connection**; an injected
`IMongoCollection<T>.Observe()` opens its **own MongoDB connection**. `deploy/docker-compose.yml:151`
and `:165` configure them separately.

Ten slices return `ISubject` and therefore travel the Mongo path:

`Chores/Catalog` · `Chores/Describe` · `Household/Members/Listing` · `Rewards/Catalog` ·
`Routines/Catalog` · `Planning/Tasks/Register` · `Calendar/Events/Detail` · `Kitchen/Planner` ·
`Kitchen/Make` · `Kitchen/Registry`

Everything else — including `Identity`'s `/me` and sign-in, which read `MemberCredential` and
`Member` through `IReadModels` (`Identity/IdentityEndpoints.cs:124`–`125`, `:194`) — travels the
Chronicle path.

**Consequence, predicted:** with Chronicle down and Mongo up, the sign-in picker paints perfectly —
clock, date, every face — and *nobody can sign in*, because the picker's data comes down one
connection and the sign-in comes down the other. §5.3.

### 1.3 There is a manifest and no service worker

`Source/Varde/.frontend/index.html:41`–`46` links `/manifest.webmanifest` and declares the app
installable; `Source/Varde/public/manifest.webmanifest:7` sets `"display": "standalone"`. There is no
service worker anywhere — no registration in `index.tsx`, no `vite-plugin-pwa` or `workbox` in either
`package.json`, and nothing under `public/` that could be one.

*Predicted, and it matters:* the wall tablet installed as a PWA has **no address bar and no reload
button**. Every recovery path in this document that ends in "reload the page" ends, on that device,
in a gesture nobody in the household has been taught.

---

## 2. The table

Severity uses the backlog's scale. "What she sees" is **predicted** throughout — see the provenance
note.

| # | Failure mode | What happens today (read-verified) | What a person in the kitchen sees (predicted) | Sev |
|---|---|---|---|---|
| 1 | **Wi-Fi drops; board already on screen, nobody touches it** | Nothing re-queries. There is no `setInterval`, no `visibilitychange` refetch, no polling anywhere in `Source/Varde` — the only `visibilitychange` listener is `AmbientClock.tsx:75`, which resyncs the *clock*. The SSE hub retries and eventually abandons (§3) | The board she was looking at, unchanged and indefinitely. On the picker, **a correct clock above frozen data** — the one thing that keeps updating is the one thing that needs no server | 🔴 |
| 2 | **Wi-Fi drops; child taps a chore** | `complete.execute()` resolves to `CommandResult.failed(['Error during server call: …'])` (`Command.ts:211`–`226`). `BoardPage.tsx:242` sees `isSuccess: false`, reverts the card and sets the message. `failureMessage` (`:69`–`81`) passes an **empty** exception list on purpose, so the fallback wins | The green tick un-draws, the card shakes back into place, and one line appears: **«Det gikk ikke. Prøv en gang til.»** — *"That did not work. Try again."* (`Locales/en/chores.ts:113`). She taps again. It says the same thing. Nothing tells her the house is unreachable | 🔴 |
| 3 | **Wi-Fi drops; child taps «ikke i dag»** | Same path via `Decline`; `BoardPage.tsx:295` puts the card back | **«Det gikk ikke. Kortet står der fortsatt.»** (`:157`). This one is *correct copy for the wrong reason* — its own comment says a decline can only fail on "a flat network, in practice, since no rule can refuse it", and it deliberately does not say *try again*. It is the most honest failure message in the app | 🟡 |
| 4 | **Tablet reloads / wakes into a reload while the server is unreachable** | The bundle is not in a service worker. The browser cannot fetch `index.html` | The platform's own offline page. In the installed PWA that is a chromeless error screen with no address bar — see §1.3 | 🟠 |
| 5 | **Server reachable, but a one-shot query fails at the network layer on first mount** | `QueryFor.perform()` does not wrap the request (`QueryFor.ts:120`–`137`) so the rejection escapes; `useQuery`'s `catch { // Ignore }` (`useQuery.ts:81`–`82`) drops it; state stays at `initial()` — `isPerforming: true`, `isSuccess: true` | Whatever that screen draws while loading, forever. On the board that is **«Et øyeblikk …»** (§2.2). This is the report's core finding | 🔴 |
| 6 | **Same, but the screen had data 30 seconds ago** | `QueryInstanceCache` retains a released entry for 30 s (`QueryInstanceCache.ts:81`) and re-seeds the hook from it (`useQuery.ts:65`–`69`) | The previous data, with `isPerforming: false` — a screen that looks fully loaded and current, and is not | 🔴 |
| 7 | **The SSE hub gives up** (~15 min, §3) | `ReconnectPolicy.schedule` returns `false` and logs `Reconnect: abandoned after 100 attempts` (`ReconnectPolicy.ts:43`–`45`). No subscriber callback fires; nothing reads `ObservableQueryDiagnostics` | No change on screen at all. The chore catalogue, the member picker, the rewards list and the meal planner stop being live and keep looking live | 🔴 |
| 8 | **The `/me` call fails on boot** | `fetchCurrentMember` catches and returns `undefined` (`identityApi.ts:169`–`180`); `IdentityContext.tsx:66`–`69` maps `undefined` to `'anonymous'` | The member picker, on a tablet that was signed in. Indistinguishable from a real sign-out. No retry | 🟠 |
| 9 | **`/me` hangs rather than failing** (server accepting sockets, dependency wedged) | There is no `AbortController` and no timeout on any fetch in `Source/Varde` or in Arc's command or query paths | `status` stays `'checking'` and `App.tsx` renders `strings.app.loading` — **«Et øyeblikk …»** — indefinitely | 🟠 |
| 10 | **A member with no PIN taps her face while sign-in fails** | `MemberPicker.tsx:174` skips the keypad only for `requiresPin`; the code-less path attempts a sign-in, and on any non-lockout failure sets the error to **`undefined`** (`:183`) while `selected` is already set | A PIN keypad, for a code she was never given, with no explanation. She has to invent four digits before the app will tell her it cannot reach the server. This is [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s member meeting the exact wall D12 removed | 🟠 |
| 11 | **Chronicle down, Mongo up, host serving** | `/health/ready` answers 503 (`Health/HealthEndpoints.cs:110`–`117`); Caddy is deliberately not gated on health (`deploy/docker-compose.yml:69`–`76`) so the app still serves. Observables keep working (§1.2); `IReadModels` does not | **The picker paints normally and every face is a dead end.** The most convincing-looking total failure in the system | 🔴 |
| 12 | **Mongo down** | Both paths are gone; `/health/ready` 503; the Chronicle kernel's own storage is that Mongo (`deploy/docker-compose.yml:230`–`231`) | Whatever §2.5/§2.7 produce on each screen, everywhere at once | 🟠 |
| 13 | **Power cut** | Chronicle's log and the read models are both in `mongo-data`, so both survive as far as the disk does. `restart: unless-stopped` restarts containers independently and **does not replay `depends_on`** — `deploy/README.md:348`–`358` says so plainly, and the `varde.service` unit that fixes it is written out but not installed (`README.md:834`–`836`, item 11) | Usually the app comes back after a few restart cycles. Sometimes it does not, and the household finds an app that never returned — with no page to read, because Caddy is up and `home` is not: a **502** (`deploy/README.md:30`–`32`) | 🟠 |
| 14 | **A half-filled form interrupted by an outage** | Drafts land in `localStorage`, member-scoped, 24-hour lifetime, six forms (`Components/formDrafts.ts:49`–`98`). They are cleared on a successful save, not on a failed one | The parent's half-typed chore is still there when the server comes back. **This works, and it is the only part of the system that does.** §7 | 🟢 |

---

## 3. The fifteen minutes, derived

`ServerSentEventHubConnection` is constructed with the default policy
(`ServerSentEventHubConnection.ts:71` → `new ReconnectPolicy()`), whose defaults are
`maxAttempts = 100`, `initialDelayMs = 500`, `delayStepMs = 500`, `maxDelayMs = 10_000`
(`ReconnectPolicy.ts:29`–`34`). The delay before attempt *n* is
`min(500 + 500n, 10000)` (`:53`).

| Attempts | Delay each | Subtotal |
|---|---|---|
| 1–19 | 1 000 ms → 10 000 ms, +500 ms per step | 104 500 ms |
| 20–100 | 10 000 ms (capped) | 810 000 ms |
| | | **914 500 ms ≈ 15 min 15 s** |

`reset()` zeroes the counter (`:60`–`63`), and it is called from **`onopen`**
(`ServerSentEventHubConnection.ts:200`) — that is, only when a connection is actually established. A
sustained outage produces `onerror` and never `onopen`, so the counter climbs monotonically and the
budget is for the outage as a whole, not per attempt.

Three separate detectors feed the same policy, which is good engineering and makes no difference to
what anyone sees: `onerror` (`:220`–`224`), a keep-alive idle threshold of twice the server's
advertised interval, defaulting to 2 × 30 s (`:69`, `:85`–`90`, `:27`), and a 15-second
"no `Connected` message" timeout (`:70`, `:206`–`211`).

**What arrives at the app: nothing.** Every failure branch in that file is a `console.warn` or
`console.error`. The only two message types that reach a subscriber's callback are `QueryResult` and
`Unauthorized` (`:322`–`341`). The React hook's return tuple carries no connection state at all —
`QueryResultWithState` has `isPerforming` and `hasExceptions` and nothing about the socket
(`QueryResultWithState.ts:57`–`68`). There *is* an opt-in diagnostics stream carrying
`isConnected` (`node_modules/@cratis/arc/queries/ObservableQueryDiagnostics.ts`), threaded through
`<Arc>`'s `observableQueryDiagnostics` prop; `Source/Varde` never touches it.

> **Method note.** "Nothing reads connection state" was settled by searching for
> `observableQueryDiagnostics|ObservableQueryDiagnostics|snapshots$` across `Source/Varde` → zero.
> The **positive control** is that the same pattern set finds the symbols in `node_modules/@cratis/`,
> proving the strings are real and greppable; and that the sibling search for `isPerforming` over the
> identical file set returns 20 hits in app code (§4), proving the file set and the invocation work.

---

## 4. What the app reads off a query result, and what it does not

`isPerforming` is consulted on 20 screens. `exceptionMessages` is read off a **query** result on
exactly one.

That one is `Planning/Lists/Detail/ListsPage.tsx:33` — `problems={lists.exceptionMessages}` — rendered
by `ListsView.tsx:66`–`74` as a `role='alert'` block of the raw strings. It is simultaneously the
only screen in Varde that would say anything at all about a broken query, and the only screen that
would show a Norwegian household `Error during server call: TypeError: Failed to fetch` in English.

> **Method note, and this is the claim the rules warn hardest about.** The denominator was
> established by grepping `Source/Varde` for `hasError`, `hasExceptions` and `exceptionMessages`,
> excluding `for_*`. The **positive control** is that the same invocation returns 31 hits, all of
> them `commandResult.exceptionMessages` / `result.exceptionMessages` on *command* results, plus the
> one query hit above. A pattern that finds 31 true positives and one needle is a pattern that can
> match. The zero results are `hasError` and `hasExceptions`, and those are only meaningful because
> `exceptionMessages` — the sibling property on the same type — was proven findable in the same run.

The asymmetry is the point. `commandProblemsOrFallback` exists precisely because *"a transport
failure may answer with none at all"* (`commandProblems.ts:34`–`36`), and **26 command call sites
use it**. The equivalent thought was never had about queries, and queries are what draw every screen.

---

## 5. The modes where it looks fine and is not

These are the report's reason for existing. All three have the shape this project's two real
production defects had — a green everything and a household staring at a wrong screen
([`../SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) §3).

### 5.1 A failed query reports itself as loading *and* successful

`QueryResultWithState.initial(defaultValue)` is constructed with
`isSuccess: true, isAuthorized: true, isValid: true, validationResults: [], hasExceptions: false,
exceptionMessages: [], isPerforming: true` (`QueryResultWithState.ts:29`–`41`). That object is the
hook's state until a result replaces it (`useQuery.ts:67`–`69`), and on a rejected fetch nothing ever
replaces it, because `setResult` is inside the `try` and the `catch` is empty (`:76`–`85`).

So the app's own instrument reads *"successfully loading"* during a total network failure. Every
screen that branches on `isPerforming` therefore branches the wrong way, and every screen that
branches on `isSuccess` — none do, but the shape invites it — would branch the wrong way too.

**The sharpest instance is a guard written to prevent exactly this.** `BoardPage.tsx:321`–`329`
carries a comment reasoning about it explicitly:

> *"a preferences query that came back refused would then hold the child's board on a loading state
> for good, so a query that has stopped performing lets the board through on the defaults. A board
> that is briefly wrong is recoverable; a board that never arrives is not."*

The escape hatch is `!shapeIsLoading`, and `shapeIsLoading` is
`preferences.isPerforming` (`MemberPresentationContext.tsx:208`). A query that *came back* refused
does stop performing, so the hatch works for the case it was written for. A query that **never came
back** never stops performing, so the hatch is closed for the case that matters more. The author
predicted the failure, built the guard, and the guard is defeated one layer down in a library.

*Predicted:* the child's board is a clock icon and «Et øyeblikk …», with no timeout and no retry.

### 5.2 The live screens die silently, and the dead state is visually identical to the live one

§3 has the mechanism. The consequence deserves stating in the room rather than in a table.

`Chores/Catalog` is the chore catalogue a parent authors from. `Household/Members/Listing` paints
the sign-in picker — the screen the wall tablet shows for roughly sixteen hours a day
([`2026-08-11-the-tablet-when-nobody-is-touching-it.md`](2026-08-11-the-tablet-when-nobody-is-touching-it.md)).
Both are subscriptions on one shared hub connection with one shared reconnect counter.

Fifteen minutes into an outage that counter reaches 100 and the hub stops. There is no visual change
at that moment and there is no visual change afterwards. A parent who opens the catalogue, adds a
chore from a phone, and looks at the tablet sees the old catalogue and concludes the save failed. A
parent who then re-adds it has added it twice, and the domain has no rule against that.

**This is worse than the board's stall, not better**, because a stall announces itself. The board
says *loading*, which is at least a claim the household can see is wrong. The picker says nothing —
it shows faces, and faces are what it shows when everything is fine.

⚠️ One qualifier, honestly: on a **short** drop the reconnect works, resubscribes every pending query
(`ServerSentEventHubConnection.ts:236`–`240`) and resets the counter on `onopen`. The library is not
naive. The failure is at the far end of the outage, and at the far end there is no signal at all.

### 5.3 With Chronicle down, the sign-in screen looks perfect and admits nobody

The split in §1.2 says the picker's `AllMembers` comes down the Mongo connection while `/me` and
`sign-in` come down the Chronicle connection. Put Chronicle alone on the floor — a kernel that
crashed, a client that lost its connection, `Cratis__Chronicle__ConnectionString` wrong after a
deploy — and:

- `/health/ready` answers **503** and the container goes `(unhealthy)`, correctly
  (`HealthEndpoints.cs:107`–`117`, `deploy/docker-compose.yml:206`–`211`).
- Caddy is **deliberately not gated on it** (`deploy/docker-compose.yml:69`–`76`), for a good
  reason — *"Caddy up in front of a sick app answers 502, which is a page a parent can photograph"*.
  Here it means the app serves the bundle and the picker paints.
- `AllMembers` is `[AllowAnonymous]` and rides Mongo (`Listing.cs:58`–`60`), so every face appears.
- `/me` throws or hangs; either way `fetchCurrentMember` yields `undefined` and the app decides
  nobody is signed in (`identityApi.ts:176`–`179`, `IdentityContext.tsx:66`–`69`).
- Tapping a face runs sign-in, which reads `MemberCredential` and `Member` through `IReadModels`
  (`IdentityEndpoints.cs:124`–`125`).

*Predicted, in two branches, and the branch matters:*

| If the Chronicle read **throws** | If it **hangs** |
|---|---|
| ASP.NET answers 500 → `readSignInOutcome` falls through to `unavailable` (`identityApi.ts:139`) → **«Får ikke kontakt med hjemmeserveren.»** The one honest message in the app, in the one place it exists | The fetch never resolves. The keypad's `busy` never clears, and nothing times out. A spinner that never stops |

The hang branch is the more likely one for a wedged gRPC client and it is the worse one. `/me` has
the same fork, and its hang branch parks the whole app on «Et øyeblikk …» (§2.9).

Note the compounding with §2.10: a code-less member on the throw branch does not even get the
message, because `MemberPicker.tsx:183` discards it for everything that is not a lockout.

---

## 6. What the code already gets right

Reporting only the holes would misdescribe the tree.

- **`Command.execute()` cannot throw at the call site.** The fetch is wrapped
  (`Command.ts:211`–`226`) and a transport failure arrives as an ordinary failed `CommandResult`
  with `isSuccess: false` and `hasExceptions: true`. Every one of the ~47 `.execute()` call sites can
  therefore branch on `isSuccess` without a `try`, which is why none of them has one. **Commands are
  the half of the wire that is safe.**
- **`commandProblemsOrFallback` exists for exactly this**, and its docstring says so:
  *"a transport failure may answer with none at all. Either way the button has to stop spinning and
  say something"* (`commandProblems.ts:34`–`36`). 26 call sites use it. The rule in
  [`../../.ai/rules/react.md`](../../.ai/rules/react.md) about a control that stops spinning and says
  nothing is **honoured for commands.**
- **`classifySettlement` is the correct model, already built and already specced.**
  `payoutQueueState.ts:299`–`325` sorts a command outcome into `recorded` / `refused` / `unrecorded`,
  on the argument that authorization and validation both run *ahead* of the handler so a refusal
  means nothing was appended, while a transport failure means *"the settlement may or may not
  exist"*. `retryable` excludes the third deliberately, because *"a retry that re-sends an
  `unrecorded` settlement is the one bug on this screen that costs real money out of a real wallet."*
  And the copy is finished: **«Disse fikk ikke svar»** with the note *"The app does not know whether
  these were written down… check one before recording it a second time"* (`Locales/en/rewards.ts:125`,
  `:143`, `:148`–`149`).

  **That is the whole answer to §2's problem, written in this repository, in the hardest place, and
  applied nowhere else.**
- **The board's suppression of `TypeError: Failed to fetch` is right.** `BoardPage.tsx:56`–`68`
  argues it: an exception message is not copy, and a seven-year-old reading a stack trace is worse
  than no explanation. The mistake is not the suppression; it is that nothing was put in its place
  for the outage case specifically.
- **`declineFailed` is the best failure copy in the app** and knows why (`Locales/en/chores.ts:150`–
  `157`): it refuses to say *try again*, because *"pressing a child to retry her way out of a chore
  turns the exit into one more task."*
- **The presentation cache.** `MemberPresentationContext.tsx:159`–`178` reads a member's palette,
  motion and celebration settings from `localStorage` before the first paint and never un-paints
  them. On a cold start with no server, the app's *appearance* is still hers. It is a small piece of
  genuine offline resilience, and it is pointed at the one thing that is not the record — which is
  the correct priority for its own purpose and a useful illustration of how narrow the cached surface
  is today.
- **The health probes are honest.** `/health/live` checks nothing on purpose and says why
  (`HealthEndpoints.cs:65`–`81`); `/health/ready` pings Mongo for real rather than trusting the
  driver's topology cache (`:193`–`204`), probes both dependencies even after the first fails, and
  writes the reason to the log and never to the wire (`:16`–`22`). The 204-while-wrong episode in
  [`../../.ai/rules/general.md`](../../.ai/rules/general.md) was an app pointed at the *wrong healthy
  server*, not a probe that lied — these endpoints would have answered 204 correctly about the
  neighbour's Chronicle. **That is a configuration failure the probe cannot see and should not try
  to**, and it is worth separating from "health checks here are unreliable", which they are not.

---

## 7. Do the drafts help here?

Partly, and by accident.

`Components/formDrafts.ts` is scoped to the ninety-second kiosk sign-out and a navigation —
[`../backlog/DEFECT-PEOPLE-a-half-filled-form-does-not-survive-being-interrupted.md`](../backlog/DEFECT-PEOPLE-a-half-filled-form-does-not-survive-being-interrupted.md)
is the record. It persists primitives only (`:66`), member-scoped in the key *and* re-checked on read
(`:14`–`19`), never `pin`/`code`/`password` (`:110`), for 24 hours (`:98`), on six named forms
(`:49`–`55`), wired into six sheets and dialogs.

**It helps for the case it was not written for**, because a draft is cleared on a successful save and
a save that failed is not a successful save. A parent typing a new chore when the LAN drops keeps the
typing. Within the day, the re-entry cost that record exists to remove is removed here too.

**It does not touch the record.** A draft is a form's contents, not a fact. Nothing a child taps —
a completion, a decline, a claim — goes anywhere near it, and §9 argues that is correct and should
stay correct: a completion queued locally at 23:55 and flushed at 07:00 is recorded on the wrong day
and cannot be corrected, because nothing in this app can decrease.

---

## 8. Restoring the household's record

[`../NEXT-WAVE.md`](../NEXT-WAVE.md) §3 says a backup has never been restored and calls it the one
unrecoverable omission on the plan. That is true and it is not the useful sentence. The useful
sentence is **what a restore would actually involve today**, which turns out to be much further along
than "never done" suggests — and short in exactly two places.

### 8.1 What state exists, and where

| State | Where it lives | Derived from | In the nightly archive? |
|---|---|---|---|
| The event log — 47 `[EventType]` records, the household's whole history | Chronicle's storage, inside `mongo-data` (`deploy/docker-compose.yml:230`–`231`) | **nothing. This is the asset** | **yes** |
| Read models | `mongo-data` (`:151`–`152`) | the event log; replayable (`../backlog/DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md`) | yes |
| Caddy's local CA root | `caddy-data` volume | nothing — a *new* root means re-trusting every device by hand (`:64`–`66`) | **no** |
| The app's Data Protection key ring | `varde-data-protection` volume | nothing — losing it signs the household out once (`:41`–`46`) | **no** |
| Chronicle's own key ring | `chronicle-data-protection` volume | nothing — losing it logs the operator out of the Workbench (`:235`–`240`) | **no** |
| `.env` — version, feed key, host settings | `/opt/varde/.env` | rebuildable by hand if remembered; holds secrets | **no** |
| The container image | GHCR, exact tags | rebuildable from the repo | n/a |
| The Vite bundle | inside the image | derived | n/a |

`deploy/README.md:408`–`418` already carries that table for the four items that must leave the
machine, and already says `mongo-data` deliberately is not among them because the dump is its copy —
*"the copy that can actually be restored into a different MongoDB version."* That reasoning is right.

### 8.2 What the recovery path is

It exists, in full, and it is good.

- **The archive.** `mongodump --host mongo --oplog --archive=… --gzip`, immediately on stack start
  and then every 86 400 s, `LAST-OK` written on success, a failed dump deleting its own partial file
  (`deploy/docker-compose.yml:417`–`434`). Retention defaults to **keep everything**, with the
  asymmetry argued in the file (`:365`–`381`).
- **`--oplog` is present**, and the compose comment explains that it is *"the difference between a
  dump and a restorable backup"* for a live server dumping the event log and the read models in
  sequence (`:391`–`398`).
  ⚠️ [`../backlog/IDEA-PLATFORM-the-restore-has-never-been-run.md`](../backlog/IDEA-PLATFORM-the-restore-has-never-been-run.md)
  §4 says the flag is absent and asks for it to be added; that record is **stale** — the flag is on
  the command line at `docker-compose.yml:423`, and its §1 default-retention claim (14 days) is stale
  too (`:381` is `:-0`). Both corrections belong beside those entries rather than as a deletion,
  per this project's own practice about decayed verification notes.
- **The restore.** Two commands, written out (`deploy/README.md:526`–`537`): stop `home` and
  `chronicle`, leave Mongo up, `mongorestore --archive --gzip --drop --oplogReplay`, then start the
  two back. With four notes underneath (`:545`–`557`) covering the thing that actually goes wrong: the
  archive holds every database so the log and the projections rewind together; `--drop` does not
  remove a collection created *after* the backup; the disk-failure case needs `mongo-data` removed
  and `mongo-init` re-run first.
- **The trap is named.** *"Restoring an `--oplog` archive without `--oplogReplay` silently gives back
  the inconsistent snapshot. No error, no warning."* (`:514`–`515`).
- **Staleness is visible.** `deploy.sh` prints `LAST-OK`'s age on every deploy and warns past 48
  hours (`deploy/README.md:451`–`460`) — put in front of the one person who can act, at the one
  moment they are already paying attention.

### 8.3 What is missing to make a restore possible

Three things, and only the first two are real.

1. **There is no off-box copy that runs.** `deploy/README.md:435`–`444` gives a `restic` and an
   `rclone` line and `:402`–`406` states the problem exactly — *"the nightly dump, the volumes and
   the host are the same piece of hardware; a failed SSD takes all three at once."* Those lines are
   **an instruction to a person, not a thing that executes.** Until one runs on a schedule, every
   word in §8.2 protects against a bad deploy and against nothing else. This is the single highest
   -value unfinished item in the entire deployment, and it is a cron line.

2. **Three volumes are outside the archive, and one of them costs a household evening.** §8.1's table.
   `caddy-data` is the sharp one: losing the CA root means re-trusting every phone, tablet and laptop
   by hand before anyone can open the app — *during* the incident, on a seven-year-old's device
   included. The two `docker run --rm … tar czf` lines that fix it are already written
   (`deploy/README.md:424`–`430`) and are not wired to anything. Note that this makes the restore
   *harder at exactly the moment it is needed*: the disk-failure scenario is the one where both the
   archive and the CA are gone together.

3. **Nobody has run it.** Which is the roadmap's point and, given §8.2, is now the *smallest* of the
   three — an evening, not a project. The procedure has one hand-typed timestamp, one shell redirect
   into `docker compose exec -T`, and one `docker compose stop`. Each is a plausible first-attempt
   mistake, and the first attempt is the one that counts. What the rehearsal buys is not confidence in
   the commands; it is the two or three things that are wrong in a way no reading finds —
   `deploy/README.md:791`–`797` already flags that `mongodump` in `mongo:8.0.28` and `--oplog`
   against this replica set are both *expected, not executed*.

**So the honest statement is not "there is no restore."** It is: *the restore is written, correct as
far as reading goes, and has never been run; its archive is missing three volumes; and the archive
lives on the disk it protects.* Fix the third and the second, then run the first, and the
unrecoverable item on the plan stops being unrecoverable.

⚠️ One asymmetry worth stating plainly, because it changes the priority order: **a bad restore
procedure discovered during a rehearsal costs an evening. A missing off-box copy discovered during a
disk failure costs the household's entire record.** The rehearsal is the famous item; the cron line
is the load-bearing one.

---

## 9. The recommendation, and its scope

### 9.1 Offline-first is the wrong answer here, and the argument is not about cost

It is tempting for a good reason — the wall tablet is the device in the house most likely to have a
marginal connection and its user is the person least able to interpret a failure. That case is made
well in
[`../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md)
and should not be re-litigated here. But *offline-first* specifically is refused on four grounds, and
only the last is about effort:

- **The board is a server-side computation.** Which chores are on it today, which are unlocked at her
  level, what a completion is worth, whether it is already done — every one of those is decided in
  C# with exactly one implementation, and
  [`../../.ai/rules/react.md`](../../.ai/rules/react.md) lists re-implementing a rule in the browser
  as an anti-pattern. A locally-rendered board is a second implementation of the domain that must
  agree with the first forever, and only one of them is localized.
- **A service worker would make failure mode 1 permanent.** Today a stale board is stale until
  something reloads. A cached shell plus a cached last-good response is a stale board that survives
  the reload, on a device with no address bar (§1.3). The brief's warning is right: caching is how
  the softest failure in the table becomes the hardest.
- **The day boundary belongs to the server.** `ChoreCompleted.CompletedOn` comes from
  `IHouseholdClock` ([`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) invariant 2), so a
  completion queued at 23:55 and flushed at 07:00 lands on the wrong day, breaks the streak it was
  meant to extend, and cannot be corrected — because nothing in this app can decrease
  ([`../../.ai/rules/domain.md`](../../.ai/rules/domain.md)). A queue measured in hours is a
  correctness bug, not a resilience feature.
- **And then the cost.** One household, one developer, one server in a cupboard on the same LAN as
  every client. If the LAN is down, the household has a different problem.

### 9.2 What to do instead: fail visibly, recover cleanly

The whole of it is five changes. None is a service worker, none is a queue, none touches a slice, and
three of them are a sentence and a branch.

| | Change | Why it is the right size |
|---|---|---|
| **A** | **Tell a refusal from an outage, everywhere a command reports.** Branch on whether the result carries validation results at all — `classifySettlement`'s exact test (`payoutQueueState.ts:320`–`325`), generalised out of `Rewards/Queue` | *"You already did that one today"* and *"the house is not answering"* are different sentences in every respect that matters: one means stop, the other means wait. Today they are the same four words on the board. The classifier exists and is specced; this is a move, not an invention |
| **B** | **Stop `useQuery`'s swallow from reading as success.** The app cannot patch a library, but it can stop trusting the flag: a screen holding a loading state must give up on a deadline and say so | §5.1. A board that never arrives is the failure the board's own author called out as the unrecoverable one, and the guard he built is the one this defeats |
| **C** | **One connection indicator, drawn from what already exists.** `<Arc>` accepts `observableQueryDiagnostics` and the stream carries `isConnected`; nothing subscribes | §3. The most expensive failure in the table is invisible *by construction*, and the instrument that would make it visible is already shipped and already opt-in. This is a subscription and a dot |
| **D** | **A bounded, in-memory retry for `Complete` only.** Two or three attempts over a few seconds, the card holding a sending state | Argued in full in the existing record, including why `Complete` and not the others: it is already idempotent per (member, chore, day), proven live by `smoke.sh`, while `PayOut` settles twice if sent twice. That record is the brief; this report adds only that the retry should be triggered by the *classification* in A |
| **E** | **The off-box copy, and the two volume tars.** §8.3 | Not a resilience feature. The other four decide how a bad evening reads; this one decides whether there is anything to come back to |

**Order:** E, then A, then C, then B, then D. E because it is the only irreversible one. A because it
is most of the value in the other four and unblocks D. C because it is nearly free and turns the
invisible failure into a visible one, which is the precondition for anyone ever debugging §5.2.

### 9.3 Two things this deliberately does not do

- **It does not add push, polling or a heartbeat to keep screens fresh.** A poll is a nudge on a
  timer, and [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md)'s reasoning is about the
  interruption rather than the transport. A refresh control a person taps is the pull-shaped answer.
- **It does not make the app usable offline.** After all five changes the household still cannot do
  anything while the LAN is down. What changes is that they *know* that, in words a seven-year-old
  can act on, and that the ten seconds of connectivity that come back are enough to land the tap she
  already made.

---

## 10. Follow-ups, shaped as backlog records

Each names what it touches and what it deliberately does not model. None is filed — this report only
proposes them.

### 10.1 A refusal and an outage are the same four words — 🔴

**Module / Feature / Slice:** `Chores/Board` (the `.tsx` and a new pure module beside it),
`Common` — the classifier lifted out of `Rewards/Queue/payoutQueueState.ts`. Locale keys in
`Locales/{en,no}/chores.ts` and `common.ts`. **No backend slice.**

Branch on `isAuthorized` / `isValid` / `validationResults.length` before falling back, exactly as
`classifySettlement` does. A refusal keeps the server's own localized sentence, verbatim. An outage
gets a new one that names the house rather than the tap.

**Deliberately does not model:** any retry (that is 10.4), any classification of the *exception
string*, or any client-side re-implementation of the rule that refused. The classifier reads the
envelope's shape and never its text.

**Done when:** a command whose fetch rejects and a command the server refused produce different
sentences on the board, and the difference is a spec under `for_<name>State/when_*/`.

### 10.2 A query that never comes back holds the screen forever — 🔴

**Module / Feature / Slice:** `Chores/Board/BoardPage.tsx` and its state module;
`Household/Members/Preferences/MemberPresentationContext.tsx`;
`Household/Members/Listing/MemberPicker.tsx`. Locale keys in `Locales/{en,no}/app.ts`.

`useQuery` reports a rejected fetch as `isPerforming: true, isSuccess: true` forever
(`useQuery.ts:81`–`82`, `QueryResultWithState.ts:29`–`41`). Any screen gated on those two flags stalls
permanently. Give a loading gate a deadline and an outcome: after *n* seconds, draw the "cannot reach
the house" state with a control that re-performs.

**Deliberately does not model:** patching or forking `@cratis/arc.react`; caching the last board;
and *any* automatic re-perform loop — the recovery is a person tapping, so the failure stays legible.

**Done when:** with the network down at first mount, the board reaches a named failure state on a
bounded clock, and the deadline logic is a pure function specced without a DOM.

### 10.3 The live screens die at fifteen minutes and look identical — 🔴

**Module / Feature / Slice:** `Source/Varde/.frontend/App.tsx` (the `<Arc>` element), a small
`Common` context, and one `Components/` indicator. Locale keys in `Locales/{en,no}/app.ts`.
**No backend slice.**

Subscribe `<Arc>`'s `observableQueryDiagnostics` and expose `isConnected`. Draw one quiet, always-in-
the-same-place mark when the hub is not connected, and a louder one once the policy has abandoned.
Sized for [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md)'s room: it says
something about the *house*, never about a person.

**Deliberately does not model:** raising `maxAttempts`, forcing a reconnect, or a "reconnecting…"
countdown on a wall screen — a counter in a kitchen is an anxiety generator. And it does not touch
the resting picker's composition, which
[`2026-08-11-the-tablet-when-nobody-is-touching-it.md`](2026-08-11-the-tablet-when-nobody-is-touching-it.md)
argues has room for one glyph run and one short sentence.

**Done when:** with the server stopped, the mark appears; when it returns, the mark clears without a
reload.

### 10.4 A tap into a dropped connection is lost — 🟠, and already filed

Not a new record. [`../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](../backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md)
holds it, with the safety argument (`Complete` is idempotent per member/chore/day, proven live) and
four rejected alternatives. **Two amendments this report can make to it:**

- Its transport paragraph says websocket; on this configuration it is SSE, and the SSE hub *does*
  reconnect with backoff — the record's *"Nothing in the frontend handles that socket dropping"* is
  right about the frontend and wrong about the transport. §1.1, §3.
- It should be sequenced **after** 10.1, because the retry's trigger is the classification.

### 10.5 A code-less member meets a keypad when the server is unreachable — 🟠

**Module / Feature / Slice:** `Household/Members/Listing/MemberPicker.tsx`. Locale key in
`Locales/{en,no}/identity.ts`. **No backend slice.**

`MemberPicker.tsx:174`–`183`: a member whose `requiresPin` is false attempts a code-less sign-in, and
on any non-lockout failure the error is set to `undefined` while `selected` is already set — so the
keypad appears with nothing above it. The comment's reasoning is right for the case it names (*"the
projection is behind, or her code was set from another device"* — a wrong-PIN message would accuse
her of mistyping one she never typed). It does not cover `unavailable`, which is not a disagreement
about her credential at all.

Show the outcome's own message for `unavailable` and do not draw the keypad.

**Deliberately does not model:** any retry of sign-in, or any client-side caching of `requiresPin`.

**Done when:** with sign-in failing at the transport, tapping a code-less member's face shows
«Får ikke kontakt med hjemmeserveren.» and no keypad.

### 10.6 The archives live on the disk they protect — 🔴

**Module / Feature / Slice:** none — `deploy/docker-compose.yml`, `deploy/README.md`, and one host
unit or cron line. **No code at all.**

§8.3 items 1 and 2: a scheduled off-box copy, and `caddy-data` + `varde-data-protection` tarred into
the same directory the archives already live in.

**Deliberately does not model:** a backup product — rotation schemes, per-scope archives, a restore
script with `--dry-run`. The existing record's *"What would make it a bad idea"* already settles that,
and the two-command restore is the right size.

**Done when:** `restic`/`rclone` runs on a timer to a destination named in `deploy/README.md`, and
`backups/` contains the two volume tars.

### 10.7 Correct three stale claims in the corpus — 🟡

**Module / Feature / Slice:** none — `.ai/rules/general.md`,
`Planning/backlog/IDEA-PLATFORM-the-restore-has-never-been-run.md`,
`Planning/backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`.

1. `general.md`'s observable-query warning says *websocket*; this app runs SSE (§1.1). The
   operational advice it carries — that `curl` cannot read one and only a browser can — is
   **unaffected and stays**.
2. The restore record says the dump carries no `--oplog`; it does (`docker-compose.yml:423`). Its
   default-retention figure (14 days) is also stale; the default is keep-everything (`:381`).
3. The dropped-tap record's transport paragraph, per 10.4.

**Deliberately does not model:** deleting the stale text. This project's practice is to record the
correction beside the claim, because the decay is the lesson.

---

## 11. What I did not check

### 11.1 Everything in this document that needs a cable pulled

This is the experiment list. Each row is a prediction in §2 or §5 that reading cannot settle, with
the observation that would settle it. The setup for all of them: `./scripts/dev.sh up`,
`./scripts/dev.sh run`, a signed-in member, and `CDP_PORT` set if anything else is running.

| # | The claim | The experiment | Why reading cannot settle it |
|---|---|---|---|
| 1 | The board stalls permanently on «Et øyeblikk …» when its queries fail at first mount | Load the board with the app stopped, or block the origin in DevTools, and watch for ~2 minutes | Depends on whether `fetch` rejects or the request is queued by the OS, and on whether React re-mounts the hook for any reason |
| 2 | A mounted board shows stale data indefinitely with no staleness signal | Load the board, stop the app, wait, do not touch the tablet | No code re-queries, but a browser may reload a backgrounded PWA tab on its own |
| 3 | The SSE hub abandons at ~15 min 15 s and the picker never recovers without a reload | Stop the app, leave the picker up for 20 minutes, then start the app and watch whether faces return | The arithmetic is read-verified; whether `EventSource` produces exactly one `onerror` per attempt on this platform is not |
| 4 | With Chronicle stopped and Mongo running, the picker paints every face and no face works | `docker compose stop chronicle`, reload, tap a face | Whether `IReadModels` **throws** or **hangs** decides which of the two branches in §5.3 the household gets, and they are very different screens |
| 5 | `/me` hanging parks the app on «Et øyeblikk …» forever | Same as 4, watching a cold load rather than a tap | Same fork |
| 6 | A code-less member gets a keypad and no message | Set up a member with no PIN, stop the app, tap her face | Requires a code-less member, which the seed does not create |
| 7 | The completion fallback really is what a `Failed to fetch` produces on the board | Complete a chore with the radio off; read the sentence | Read-verified through three files; one live confirmation is worth all three |
| 8 | An installed PWA shows a chromeless offline page with no obvious way back | Install to the home screen on the actual tablet, drop Wi-Fi, reload | Entirely platform behaviour |
| 9 | A short drop reconnects cleanly and resubscribes | Drop the radio for 20 s with the catalogue open, restore it, add a chore from a phone | The resubscribe path is read-verified; whether it produces a correct catalogue is not |
| 10 | Everything in §8 about the restore | The rehearsal in `deploy/README.md:523`–`524` | `deploy/README.md:767`–`840` already lists twelve unexecuted items, five of which are on this path |

### 11.2 What I did not attempt at all

- **No gate was run.** No build, no `dotnet test`, no `yarn compile`/`lint`/`test`/`build`, no
  `smoke.sh`, no `production-reachability.sh`, no `browser-check.mjs`, no Docker, no `dev.sh`. I ran
  `.ai/scripts/check-markdown-links.sh` on this file and nothing else.
- **I did not read every screen.** The census in §4 is a grep with a stated positive control, not a
  reading of all 33 files that touch `.data`. A screen that handles a failed query in a way my
  patterns miss would not appear. I searched for the *shape* (`hasError`, `hasExceptions`,
  `exceptionMessages`), and a screen that inferred failure some other way — from an empty array plus
  a timer, say — is exactly what that search cannot see.
- **I did not verify the server's behaviour under a dead dependency.** Whether
  `IReadModels.GetInstanceById` throws, hangs, or returns null when Chronicle's connection is gone is
  the single biggest unknown in this document, and rows 4 and 5 above turn on it. I found no code in
  `Source/Varde` that anticipates any of the three.
- **I did not check what Arc does with a 500 response to a query.** `QueryFor.perform()` never
  branches on the HTTP status (`QueryFor.ts:120`–`137`) — it parses the body and constructs a
  `QueryResult` from whatever shape came back. What an ASP.NET error body becomes when read as a
  query envelope, I did not determine.
- **I did not check the Caddy layer's own timeouts**, nor what a 502 looks like in an installed PWA.
- **I did not check whether the household's actual devices have the Caddy root installed**, which
  §8.1 says is the expensive half of losing `caddy-data`. Nothing in the repository records what was
  done per device — and the existing restore record already asks for that to be written down.
- **The tree moved three times while I read it.** Every citation was re-checked at `749d95e` after
  the last merge, but a claim about a *file's absence* — "nothing polls", "no error boundary" — is a
  claim about a moment, and three feature merges landed inside that moment.
