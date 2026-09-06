# A query that fails at the transport reports itself as loading, and successful, for ever

✅ **Current status:** application-level deadlines and keyed retries are implemented on every surface
covered by this record. The fifth pass still needs staged outage and retry-during-outage verification.

**Original finding:** a library swallowed the failure, and the app's own instrument then read
"successfully loading" during a total network outage. Every screen that branched on `isPerforming`
branched the wrong way, and there was no timeout underneath to end it.

Found 2026-08-11 by
`../agent-reports/2026-08-11-when-the-lan-goes-down.md`
§5.1 — by reading. **Closed for `Chores/Board` on 2026-08-11, and confirmed by running the outage in
a real browser** rather than by reasoning about it.

**A second pass on 2026-08-11 closed the provider and seven more screens**, six of them confirmed in
a browser under a real outage against its own positive control. See _What the second pass closed_.

**A third pass on 2026-08-11 closed the sign-in screen and seven more**, every one confirmed in a
browser, and closed the two evidence gaps the second pass left. See _What the third pass closed_.
It also found that **the premise behind five source comments was false** — see
_The observable-query claim was stale, and four screens had already been rewritten for it_.

**A fourth pass on 2026-08-11 retrofitted `waitKey` to every surface that lacked one — there were
ten, not eight — staged the wedged server for the first time, and found the parent home lying under
a partial failure.** See _What the fourth pass closed_.

**A fifth implementation pass on 2026-09-06 closed the remaining five source sites:**
`Progression/Profile/FamilyPage`, `Household/Members/HouseholdPage`,
`Rewards/Queue/PayoutQueuePage`, `Household/Periods/Register/PeriodsPanel` and
`Kitchen/Usually/UsuallyPage`. Chores and Rewards catalogues were already guarded; the inherited
seven-file brief was stale. Compile, lint, 1449 frontend specs and the production build pass.
Household and profile now retain member-scoped successful answers across failed envelopes. A live
failed payout refresh kept its rows and recorded outcome visible, drew the stale notice, and kept the
confirm disabled across an SPA route remount. The wire proved the one request carried a partial 1 kr
amount; a forced second click sent nothing. ⚠️ The full outage/retry matrix has not yet
been staged on all five surfaces.

## The mechanism

`node_modules/@cratis/arc.react/queries/useQuery.ts:73`–`87`:

```ts
try {
    const queryResult = await performer(queryInstance, args);
    const withState = QueryResultWithState.fromQueryResult(queryResult, false);
    queryCache.setLastResult(cacheKeyRef.current, withState);
    setResult(withState);
} catch {
    // Ignore
} finally {
    queryScope.notifyPerformingCompleted();
}
```

`setResult` sits inside the `try`. On a rejection nothing replaces the hook's state, which stays at
`QueryResultWithState.initial(defaultValue)` — positionally `isSuccess: true`, `isAuthorized: true`,
`isValid: true`, `validationResults: []`, `hasExceptions: false`, `exceptionMessages: []`,
**`isPerforming: true`** (`node_modules/@cratis/arc/queries/QueryResultWithState.ts:29`–`41`).

⚠️ **The `finally` does not rescue it.** `queryScope.notifyPerformingCompleted()` updates the query
_scope_, a separate aggregate; it never touches the result object's own `isPerforming`. The consumer
is left holding the generated default value, success = true, exceptions = none, performing = true,
permanently.

⚠️ **A failed _refresh_ is the same defect with the information hidden instead of missing.** The
`perform` closure (`:110`–`113`) calls `setResult(fromQueryResult(result, true))` before re-running,
so a refresh that rejects leaves the **previous data** on screen with `isPerforming` stuck true. The
screen looks fully loaded and current, and is neither.

**Nothing distinguishable reaches the app on this path** — no rejected promise, no flag, no
diagnostic. The only observable difference between a slow answer and no answer is how long
`isPerforming` has been true, so a deadline is the only instrument available. That is what
`Source/Varde/queryReachState.ts` is.

## Why the board was the urgent one, and why its own guard did not hold

`BoardPage.tsx` gated the child's board on exactly those flags, behind a guard whose author had
predicted this hazard and written the reasoning out:

> _"a preferences query that came back refused would then hold the child's board on a loading state
> for good, so a query that has stopped performing lets the board through on the defaults. A board
> that is briefly wrong is recoverable; a board that never arrives is not."_

The escape hatch was `!shapeIsLoading`. It opens for a query that **came back** refused and is shut
for one that **never came back**, because on that path `isPerforming` never goes false. The guard is
correct and the layer beneath it defeated it. A seven-year-old on a wall tablet with a flaky access
point got «Et øyeblikk …» and no error, ever.

## What was built

No slice, no command, no event. Four files, and three of them are reusable by every other screen.

| File                                         | What it is                                                                                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Source/Varde/queryReachState.ts`            | pure. `QueryReach = 'answered' \| 'waiting' \| 'unreachable'`, `reachOf(isWaiting, waitedMs, deadlineMs)`, `unreachableAfterMs = 8_000`. Specced under `for_queryReachState/` |
| `Source/Varde/useQueryReach.ts`              | the timer. One `setTimeout`, no interval; takes the screen's own "am I still short of something" boolean                                                                      |
| `Source/Varde/Components/NoAnswerNotice.tsx` | the banner — `common.noAnswer.line`, optional _Try again_, `role='status'`                                                                                                    |
| `Chores/Board/boardState.ts`                 | `boardGate()` and `mayClaimNothingToday()`, both specced                                                                                                                      |

It is the query half of `commandProblems.ts`, and it draws the same line `payoutQueueState.ts`'s
`classifySettlement` draws for a command: **an answer and no answer are different facts**, and it
never classifies a server verdict. A refused query has answered; what it said is the server's to say.

### Where the fix belongs — the decision, and what was rejected

**A wrapper hook replacing the generated `.use()` at every call site was rejected**, and the reason
is not only blast radius. A wrapper gets the same one bit of information this does — how long
`isPerforming` has been true — so it cannot fix anything the library does; it can only add a
deadline. Each of the twenty-five screens would _still_ need its own decision about what to draw for
`unreachable`, which is the actual work. Twenty-five changed call sites plus twenty-five unchanged
screens is the worst of both. `useQueryReach` is additive and opt-in: one line at a call site, and
the screen keeps its own idea of what "arrived" means.

**A provider-level fix was not taken because the provider is not this agent's file.** See _A change
that was not made_.

### What the board does now

| State                                               | What she sees                                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Everything answered                                 | exactly what it always drew                                                                                  |
| Waiting, under 8 s                                  | «Et øyeblikk …» — unchanged                                                                                  |
| Past 8 s, her standing never arrived                | «Tavla får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.» and a kiosk-sized _Prøv igjen_     |
| Past 8 s, standing arrived but her settings did not | the board, on household defaults, with the notice above it — **the original ruling, now actually reachable** |
| Past 8 s, the board query is the one that failed    | the board, with the notice, and **no** "nothing on the board today"                                          |

The profile is treated differently from the preferences on purpose. Falling through on defaults is
honest where a default is a real answer — every preference has a household default. `MemberProfile`'s
default value is `{}`, so there is no level, no experience and no balance: `BoardView` would draw a
header made of `undefined`. A wrong board is recoverable; an invented one is not.

⚠️ **The recovery is a person tapping, deliberately, and not a retry loop.** A board that re-queries
on a timer looks identical whether it is working or not, which is how this defect survived.

### The sharpest half was found by running it, not by reading it

With only the board query blocked and the other two answering, the tablet drew a complete header —
name, 55 kr, level 6, XP bar — over **«Ingenting står på tavla i dag. Tavla fylles på igjen i
morgen.»** Nothing on the screen suggested anything was wrong.

`BoardEntry.ForMember`'s generated default value is `[]`, so a query in flight, a query that failed,
and a Saturday with nothing scheduled are **the same array**. The board was reading that silence as a
fact and telling a child she had no chores. `mayClaimNothingToday` now requires that the board query
has come back at least once for this member — `isPerforming` having gone false is the only evidence
such an answer exists — which also removes the same false claim from the first frames of every
ordinary load. It is `weeklyCeilingState`'s refusal to report an unanswered query as a zero, applied
to the count of a child's work.

This was not in the research report and no gate can see it. It took a browser.

## What the second pass closed, 2026-08-11

**The provider first, because it sits above the router.** `MemberPresentationContext` paints motion,
celebration and palette for the whole app, so whatever it does on failure it does everywhere.

⚠️ **The patch written into this record below was right and incomplete, and the incompleteness was
only visible by following it downstream.** Applied exactly as written it makes `isLoading` bounded —
which is correct, and is what re-opens `BoardPage`'s hatch — but `MemberPreferencesView` draws
`isLoading ? copy.loading : copy.failed`, so the permanent spinner became **«Det ble ikke lagret»**:
a sentence about a save nobody made, during an outage in which nothing was ever saved. Turning an
honest spinner into a confident false statement is a worse trade than leaving it, and no gate can see
it. The provider therefore also exposes `isUnreachable`, which is the third state: `isLoading` false
because an answer came, against `isLoading` false because none is coming.

**The lesson is the one this file already teaches about greps, applied to a patch.** A change written
and never compiled is a hypothesis about a file, and the compiler was the least of what it had not
met — the thing it had not met was its own callers.

| Screen                                                        | Shape it had                                        | What it does now                                                                                                                     |
| ------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Household/Members/Preferences/MemberPresentationContext.tsx` | provider, raw `isPerforming`                        | `useQueryReach`; `isLoading` bounded, `isUnreachable` added                                                                          |
| `Routines/Today/RoutineTodayPage.tsx`                         | whole-page stall **+** a false "nothing runs today" | `routineDayGate`, `mayClaimDayIsBare`, both pure and specced; `NoAnswerScreen`, or the plan kept with `NoAnswerNotice stale` over it |
| `Calendar/Agenda/AgendaPage.tsx`                              | whole-page stall at `/house/today`                  | deadline, then `NoAnswerScreen`                                                                                                      |
| `Calendar/Week/CalendarWeekPage.tsx`                          | whole-page stall                                    | deadline, then `NoAnswerScreen`                                                                                                      |
| `Calendar/Events/Detail/EventDetailPage.tsx`                  | whole-page stall                                    | deadline, then `NoAnswerScreen`, **before** the "no such entry" screen                                                               |
| `Planning/Lists/Detail/ListDetailPage.tsx`                    | whole-page stall                                    | same, and a deadline alone would have said _"this list does not exist"_                                                              |
| `Planning/Lists/Detail/ListsPage.tsx`                         | panel stall                                         | `NoAnswerNotice`, and the "no lists yet" state suppressed                                                                            |
| `Rewards/Showcase/ShowcasePage.tsx`                           | **«Du har 0 kr»**                                   | no figure at all until the query answers                                                                                             |

⚠️ **`ShowcasePage` is the sharpest one and it was not on the whole-page list.** `data.spendable ?? 0`
renders an unanswered query as **nought kroner** in the header of the screen a child opens to check
her savings — 55 kr shown as 0. It is `BoardEntry.ForMember`'s empty array again in a different type:
a default indistinguishable from a real, ordinary answer. Its empty state was already guarded the
right way round, which is exactly why nobody looked at the header above it.

⚠️ **`ListsPage` is the app's only reader of a query's error state and it could not see this.** It
passes `lists.exceptionMessages` to its view, which looks like a defended screen and is not: the
`catch` that swallows the rejection runs before anything fills that array, so it is empty on precisely
the failure it appears to cover. A screen can carry the right instrument and still be blind.

`Components/NoAnswerScreen.tsx` was added as the whole-page sibling of `NoAnswerNotice` rather than
copying the board's inline block five times — five hand-written error screens drift, and the first
thing one of them loses is `headingLevel='h1'`, which leaves a screen-reader member on a page with
nothing to land on. `common.noAnswer.child` carries `chores.board.noAnswer`'s words generalized off
the board: the shared `common.noAnswer.line` names a _server_, and every screen these appear on is one
a seven-year-old reaches.

## What the third pass closed, 2026-08-11

**The sign-in screen first, because it is the door.** Every other screen's failure strands one person
on one page; `MemberPicker`'s strands the whole household, everywhere, on a wall tablet with no
address bar and no browser chrome.

### The picker is an observable query, and that turned out to matter less than expected

⚠️ **`AllMembers` does not ride the one-shot path this record was written against.** It is an
`ObservableQueryFor` and it rides the shared SSE hub at `/.cratis/queries/sse` — a different transport
and, on the face of it, a different failure. It was worth establishing rather than assuming, and the
answer is that **`useQueryReach` covers it**, for a reason that is structural rather than lucky:

`useObservableQuery` leaves `QueryResultWithState.initial(defaultValue)` in exactly one place — inside
its subscription callback (`node_modules/@cratis/arc.react/queries/useObservableQuery.ts`). There is
no `catch` here at all, because there is no error path at all. A stream whose first message never
arrives therefore latches `isSuccess: true, hasExceptions: false, isPerforming: true` **by the same
mechanism as a swallowed rejection: the state has one writer and no else.**

⚠️ **What a deadline cannot see is the other observable failure — a stream that delivered once and
died afterwards.** `isPerforming` is already false by then and no clock reaches it. That is §10.3 and
it stays open. On this screen it happens to be the benign half: the faces are drawn, they do not
change, and signing in is a separate POST that never touches the hub.

### The second failure, which was the crueller one

⚠️ **A member with no code met a PIN keypad with nothing written on it.** `MemberPicker.tsx:183` set
the error to `undefined` for everything that was not a lockout, so a `postSignIn` that never reached
the server — `{ kind: 'unavailable' }` — fell through into "draw the keypad and say nothing". A
seven-year-old with no PIN, asked for a PIN, by a server nobody had managed to ask. **Staged and
reproduced**: Emily's credential really was cleared through `Household/Members/SetPin` first, so this
is D12's member at D12's wall rather than a hypothetical.

The distinction the screen now makes is the one `commandProblems` already draws: `wrong-pin` (401) and
`locked-out` (429) are the **server's verdicts** and are rendered exactly as they arrived; only
`unavailable` speaks in the app's voice. Nothing is reclassified and no message is rewritten.

⚠️ **And the keypad has to go, not merely gain a sentence.** A live keypad over a dead network is a
control that looks like a way in and is not. Both paths — the code-less tap and a typed PIN — now
land on the same no-answer screen with the same `common.noAnswer.child` words and one _Prøv igjen_.

### Recovery for an observable, and the edge that would have made it useless

`AllMembers.use()` hands back **no re-perform** — a subscription is not something you call again — so
the recovery is Arc's own `reconnectQueries()` from `ArcContext`: it tears down every subscription,
drops the shared multiplexer and bumps the version the hooks' effects depend on.

⚠️ **That control could not have worked without settling the `useQueryReach` edge below it**, which is
how the first of the two known issues got settled rather than recorded. The subscription is still out
when she taps, so `isWaiting` never goes false, so `waitedMs` was never reset, so the notice she
tapped to clear would have redrawn itself in the same frame. **Every _Try again_ verified by the
first two passes was tapped after the outage had been lifted** — the query answered, `isWaiting` went
false, and this path was never taken. The member-switch case in _What is not verified_ is the same
mechanism under another name.

`useQueryReach` now takes an optional third argument, `waitKey`: whatever names _which_ wait this is —
a member id, a retry counter, a scope toggle, a week anchor. Change it and the clock restarts. Omit it
and the behaviour is exactly what it was, so the eight existing surfaces are untouched.

### The screens

| Screen                                               | What an outage did                                         | What it does now                                                             |
| ---------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `Household/Members/Listing/MemberPicker`             | **«Finner alle …» for ever, no tiles, nobody can sign in** | `NoAnswerScreen` at `headingLevel='h2'`, _Prøv igjen_ → `reconnectQueries()` |
| `MemberPicker`, code-less sign-in                    | **a blank PIN keypad**                                     | the same no-answer screen; the keypad is withdrawn                           |
| `Notifications/Inbox/InboxPage`                      | «Ser etter …» for ever                                     | `NoAnswerNotice`, and the **celebration** suppressed                         |
| `Notifications/Preferences/NotificationSettingsPage` | «Ser etter …» in both panels                               | notice, and both panels fall to their own `unanswered` line                  |
| `Planning/Tasks/Board/TaskBoardPage`                 | «Henter tavla …» for ever                                  | notice, and the **celebration** suppressed; scope toggle is the wait key     |
| `Kitchen/Planner/MealPlannerPage`                    | **seven days of «Ingenting planlagt»**                     | no claim per day until the plans land; notice with recovery                  |
| `Kitchen/Calendar/MealWeekPage`                      | «Henter uka» for ever, **and «Så langt: 0»**               | notice; `balanceStripOf` gains an `unanswered` state                         |
| `Chores/Catalog/ChoresView`                          | **«0 på tavla»** over a board of nine                      | no count until the catalogue answers                                         |
| `Rewards/Catalog/RewardsView`                        | **«0 i katalogen»** over a catalogue of five               | same                                                                         |

⚠️ **Two of those are celebrations, which is worse than an empty state and was nearly missed.** The
emptied inbox and the cleared task board do not merely say they are empty — they render
`tone='celebrate'`, a tick and a sparkle. Congratulating somebody on having read everything, or on
having finished everything, on the strength of a query that never came back, is the confident false
statement in its most cheerful form. Both were held back only by `isPerforming` never going false —
**the defect propping up the guard rather than the guard working.**

⚠️ **`NotificationSettingsPage` needed no new words at all**, and that is the shape worth remembering.
Both panels already carried an honest line for exactly this moment — «Ingenting kom tilbake å velge
mellom.», «Huset har ikke sagt når det vil være i fred.» — each with a comment from its author saying
_"this is the shape of a read that failed"_. Neither could ever be reached, because each was gated on
a loading flag that never cleared. The fix was a deadline; the copy had been waiting there all along.

### The two evidence gaps are closed

`Calendar/Events/Detail/EventDetailPage` and `Planning/Lists/Detail/ListDetailPage` were changed by
the second pass and never run. Both staged here, signed in as Emily, Norwegian, kiosk:

| Screen                                     | t+3 s            | t+14 s                                                                             |
| ------------------------------------------ | ---------------- | ---------------------------------------------------------------------------------- |
| `EventDetailPage` (`/house/calendar/<id>`) | «Sjekker …»      | «Får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.» + _Prøv igjen_ |
| `ListDetailPage` (`/house/lists/<id>`)     | «Henter lista …» | the same, and **never** "this list does not exist"                                 |

## What the fourth pass closed, 2026-08-11

### The eight surfaces were ten, and the count was stale in two different ways

⚠️ **"The eight surfaces closed by the first two passes" is a count of that pass's own table, and it
was never a count of the tree.** Measured by reading every `useQueryReach` call site and checking its
arity: **sixteen call sites, ten of them with no `waitKey`.**

| Missing the key                     | Why it was not in the eight                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Chores/Board/BoardPage.tsx`        | the **first** pass's screen. The "eight" is the second pass's table, and the board predates it                                                                           |
| `Chores/Board/HelpingBoardPage.tsx` | **did not exist when the record was last written.** It arrived with the accessibility caller sweep (`84c80ac`), and the word `HelpingBoard` appears nowhere in this file |

The other eight are the second pass's table exactly: the provider, `RoutineTodayPage`, `AgendaPage`,
`CalendarWeekPage`, `EventDetailPage`, `ListDetailPage`, `ListsPage`, `ShowcasePage`.

**Both misses are the same shape and it is the one this record keeps recording: a number written
down once, read afterwards as a fact about the tree.** The brief dispatching this pass said eight,
citing this file; this file said eight, counting its own table. Nobody re-derived it, and the newest
surface — a screen built for the _helping_ caller, which is to say the accessibility path — was the
one outside the count. ⚠️ **Settle "how many surfaces are there" by asking the tree, every time.**

### What names each wait

Each key is an attempt counter, plus the dimension that can swap one in-flight query for another
while it is still out — the second documented way in, and the one that does not need a person to tap
anything:

| Surface                                                             | Wait key                                                                                                                   |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `BoardPage`, `HelpingBoardPage`, `ShowcasePage`, `RoutineTodayPage` | member + attempt                                                                                                           |
| `AgendaPage`                                                        | scope (`mine` / the household's week) + attempt                                                                            |
| `CalendarWeekPage`                                                  | week anchor + attempt                                                                                                      |
| `EventDetailPage`                                                   | entry id + attempt                                                                                                         |
| `ListDetailPage`                                                    | list id + attempt                                                                                                          |
| `ListsPage`                                                         | attempt                                                                                                                    |
| `MemberPresentationContext`                                         | member + attempt, counted **inside `refresh`** — that is the one door every consumer's recovery control comes back through |

### The parent home was lying, and one blocked route was enough

`ParentHomePage` was recorded as _BLANK today, latent_ — honest only because all three inputs fail
together. **Staged, and the latent case is real and worse than the note predicted.**

With **only** `/api/notifications/inbox/count-for-member` blocked, signed in as Pappa, Norwegian:
the money row drew **75 kr** with both members and their oldest unsettled dates, exactly as on a
healthy server; the **«Venter i innboksen — 42 varsler venter.» row and the badge on the Home pill
both vanished**; and there was **no spinner, no notice and no error anywhere on the page**. Still
that way at t+16 s. A parent reads it as an empty inbox. Forty-two notices were waiting.

Two things had to be true at once, and each is defensible alone:

- **The unread query lives in `AppShell`**, so the page received a number rather than a result, and
  `unread.data?.count ?? 0` makes a dead query and an empty inbox the same number. `isLoading` was
  `owed.isPerforming || tasks.isPerforming` and could not mention it.
- ⚠️ **The screen's own rule — _a row with nothing in it is not drawn_ — is correct and is what makes
  the failure invisible.** Omitting empty rows is what stops the home being a demand with no off
  switch; it also makes a query that never answered pixel-identical to a loop that is closed. **The
  omit-empty design is what turns an outage into good news.** That is the sharpest form of this
  record's own warning yet: not a dangerous default value, but a dangerous _layout rule_.

`unreadHasAnswered` now travels beside the count, all three are watched through one `useQueryReach`,
and the notice is drawn **beside** the rows rather than instead of them — a partial failure still has
rows worth reading, and the honest sentence is "here is what I know, and one of these I could not ask
about". The celebration is suppressed while `unreachable`: «Ingenting venter» / «Ingen penger å gi
fra seg, ingen varsler, ingenting datert i dag eller før.» in the celebrate tone was reachable with
**one** blocked route on a household that had nothing owed.

### A spec was pinning it, exactly as one was on `MealWeekPage`

`for_parentHomeState/when_building_the_home/and_nothing_at_all_is_waiting.ts` asserted:

```ts
describe('when building the home and no query has answered yet', () => {
    const home = buildParentHome();
    it('should be clear rather than throwing', () => expect(home.isClear).toBe(true));
});
```

`isClear` is what `ParentHomeView` branches on to draw the celebration, so the spec said — in the one
place a reviewer would look — that a home which has heard from nobody should be congratulated.

⚠️ **The correction is not "assert the opposite", and that is what makes it worth recording.** The
assertion is not false; it is **empty**. `isClear` is arithmetic about an array with nothing in it,
not a verdict about the household, and `buildParentHome` is pure — it has no idea whether a query
answered or defaulted, and **should not**. The distinction belongs one layer up, where the queries
are. So the spec now pins the narrow true statement and names the dangerous reading rather than
asserting it, and the refusal lives in the view.

### The wedged server, staged for the first time

Every outage staged by every previous pass made the fetch or the subscribe **reject**. A server that
accepts the socket and never answers had never been produced, and it is the case the deadline is
actually for.

Produced with CDP `Fetch.requestPaused` and **no** matching `continueRequest` — the request is
issued, the connection held, and no response, no error and no rejection ever arrives. It is a
stronger failure than a rejection: `useQuery`'s `await performer(…)` never settles, so **not even its
`catch` runs**, and `isPerforming` stays true because nothing ever writes the state again.

Board queries wedged, signed in as Emily, Norwegian, kiosk:

| t      | What she saw                                                                             |
| ------ | ---------------------------------------------------------------------------------------- |
| t+3 s  | «Et øyeblikk …»                                                                          |
| t+9 s  | «Tavla får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.» + _Prøv igjen_ |
| t+20 s | unchanged                                                                                |
| t+45 s | unchanged, three requests still held open, never answered, never failed                  |

**The deadline is the only thing that ends it** — forty-five seconds in, nothing underneath had
timed out, and zero exceptions were thrown. Behaviour is indistinguishable from the rejection case,
which is the result worth having: the instrument does not care which shape the failure takes.

### The 8-second deadline is still unmeasured, and now has one datum against it

Healthy one-shot queries on this stack, `curl`, warm: **`board/for-member` 67 ms**,
`rewards/queue/outstanding` **193 ms** — two orders of magnitude under the deadline.

⚠️ **That is not grounds to change it and it is not the measurement that is missing.** It was taken
over loopback on the development machine, not over the household's LAN from the wall tablet, and not
under load. It bounds the false-alarm risk from below and says nothing about the upper tail, which is
the half the number is defending against. **It stays 8 s, and it stays unmeasured**, now
load-bearing on **eighteen** surfaces.

## The observable-query claim was stale, and four screens had already been rewritten for it

⚠️ **The second known issue turned out not to be "should these five become one decision". The premise
is false.** Five source comments asserted, in almost identical words, that _"every observable query in
this application currently resolves to an empty set — a live platform defect tracked separately"_:

`Calendar/Agenda/AgendaPage.tsx`, `Calendar/Week/CalendarWeekPage.tsx`,
`Calendar/Events/Detail/EventDetailPage.tsx`, `Calendar/Upcoming/UpcomingPage.tsx` and
`Kitchen/Planner/MealPlannerPage.tsx`.

The defect they cite is
[`DEFECT-PLATFORM-observable-queries-return-nothing.md`](DEFECT-PLATFORM-observable-queries-return-nothing.md),
and **that record opens with a ✅: root-caused and fixed on 2026-08-10** — the day before those
comments were written. The MongoDB driver was re-targeting away from the configured address without
`directConnection`; `appsettings.Development.json` has set it ever since.

**Re-measured in a real browser on this pass:**

| Observable query                       | What it delivered                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------------- |
| `Household/Members/Listing.AllMembers` | Emily, Pappa and Mamma — it is what paints the picker on every boot                 |
| `Kitchen/Planner.AllPlans`             | Taco, Kylling og ris, Fiskegrateng, Kjøttkaker i brun saus, Tomatsuppe med makaroni |
| `Kitchen/Registry.AllDishes`           | the whole kitchen book                                                              |
| `Chores/Catalog.AllChores`             | nine chores («9 på tavla»)                                                          |
| `Rewards/Catalog.AllRewards`           | five rewards («5 i katalogen»)                                                      |

⚠️ **`CalendarWeekPage`'s version is the sharpest, because it names `AllMembers` as its evidence** —
the one observable query anybody who had ever opened the app had watched working.

⚠️ **This is very likely a `curl` artifact promoted to a platform defect.** `curl` on an observable
route returns `{"totalItems":0,…,"isSuccess":false}` — measured again here — because the rows travel
the SSE stream and not the response body. This record already warns that `curl` cannot read an
observable; a diagnosis made with it reproduces perfectly and means nothing.

**Nothing was rewired.** Each of the four screens' choice of a snapshot query stands on its own merits
— `Everyone` already carries the name and avatar those screens want, and `EventById` genuinely is the
right shape for one entry — so only the _reasons_ are corrected, in place, with the old sentence
quoted. What is fixed is the sentence that was manufacturing the next one: four screens changed a
query on the strength of a claim nobody re-ran, and each new instance reviewed as correct because it
matched the others.

⚠️ **`WeeklyCeilingNote.tsx` does not exist.** The _What is still open_ table below names it; the
folder holds `Ceiling.ts`, `WeeklyCeilingView.tsx` and `weeklyCeilingState.ts`, and the ceiling is
already the best-defended query in the tree — `readCeiling`'s `isWaiting` refuses to print a week's
money as a zero, and `ChoresView` draws no card at all while it is true. Nothing to do; the row was a
filename that had never been checked against the tree.

## What the fifth pass closed, and the stale roster it inherited

The five remaining parent surfaces now use the shared deadline and a keyed retry. Family and payout
screens replace an unreachable empty first load with `NoAnswerScreen`, while preserving previously
loaded rows beside a stale notice. Household retries its observable through `reconnectQueries`.
Periods keeps its live controls and suppresses the false-empty claim. Usually times each of its five
snapshot reads separately, keeps lists that answered, omits empty claims for the ones that did not,
and offers one child-sized retry for the screen.

No new locale text was needed. `common.noAnswer` is used on parent surfaces and
`common.noAnswer.child.line` on the shared Kitchen surface. The implementation passed `yarn compile`,
`yarn lint`, all 1449 frontend specs and `yarn build`. The remaining browser mutation is to stage each
screen's actual transport, tap retry while the outage is still present, and prove the wait restarts.

Everything below this paragraph is the pre-fifth-pass roster and evidence, kept because its stale
counts are part of what this record documents; it is not a current work list.

### The inherited open roster

**Fifteen screens still read `isPerforming` with no deadline.** Counted by
`grep -rn 'isPerforming'` over `Source/Varde` excluding `for_*`: **38 hits across 25 files before
`grep -rn 'isPerforming'` over `Source/Varde` excluding `for_*`: **38 hits across 25 files before the
first change, 50 across 28 after.** Re-measured independently at the start of the second pass: **50
across 28**, matching. Of the 28, two are the machinery, two are the fixed board, one is
`Chores/Ceiling/weeklyCeilingState.ts` (a state module, not a screen) and one is
`MemberPresentationContext.tsx` (the provider). That left**22 screens\*\*, of which the second pass
closed seven.

The pattern is proven to match, twice over: it found the board's own consumers while they were still
broken, and it found `RoutineTodayPage.tsx:213` while that screen was still stalling — the stall was
then reproduced in a browser before it was touched.

**All five whole-page stalls are closed.** What remains is the two milder shapes:

| Shape                                      | Screens still open                                                                                                                                                                                                                                                                                                                                                                                                                                    | What an outage does                                                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **`isLoading` passed to a view**           | ~~`Rewards/Catalog/RewardsPage.tsx`~~_, `Progression/Profile/FamilyPage.tsx`, `Household/Members/HouseholdPage.tsx`, `Rewards/Queue/PayoutQueuePage.tsx`, ~~`Notifications/Inbox`~~, ~~`Notifications/Preferences`~~, ~~`Chores/Catalog/ChoresPage.tsx`~~_, ~~`Kitchen/Planner/MealPlannerPage.tsx`~~, ~~`Kitchen/Calendar/MealWeekPage.tsx`~~, `Kitchen/Usually/UsuallyPage.tsx`, ~~`Planning/Tasks/Board/TaskBoardPage.tsx`~~, `ParentHomePage.tsx` | a panel that spins for ever inside working chrome. Less trapping, equally permanent        |
| **`isPerforming` guarding an empty state** | `Household/Periods/Register/PeriodsPanel.tsx`, ~~`Household/Members/Listing/MemberPicker.tsx`~~, ~~`Chores/Ceiling/WeeklyCeilingNote.tsx`~~ — **no such file**                                                                                                                                                                                                                                                                                        | never falsely empty — the guard is the right way round — but stalls on the spinner instead |

Struck through by the third pass. **\* `ChoresPage` and `RewardsPage` had their false counts removed
but still stall on «Laster …»** — the lie is gone, the spinner is not, so they remain open in the row
above and are the two cheapest left.

**Four screens remain, and every one of them is a parent screen:**

| Screen                                        | Verdict from the third pass's survey                                                                                                             | ✅ Opened by the fourth pass                                                                                                                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Progression/Profile/FamilyPage.tsx`          | **BLANK.** Every figure sits inside a `members.length > 0` gate, so the "Skyldig til sammen" total cannot be drawn as 0 kr. Permanent «Laster …» | **Confirmed.** «Familien» / «Hvor alle står, sortert på rolle og navn.» over «Laster …», permanent at t+14 s. No total, no false empty                                                                                                         |
| `Household/Members/HouseholdPage.tsx`         | **BLANK.** The one field that would lie — a member's sign-in code as «Ingen kode» — is per row, and there are no rows                            | **Confirmed**, as Mamma, ⚠️ **with the SSE hub blocked** — `AllMembers` is observable and rode straight past a block on `/api/household/members/listing/*`, drawing all three members during what looked like an outage. «Laster …», permanent |
| `Rewards/Queue/PayoutQueuePage.tsx`           | **BLANK.** Both dangerous renders, a 0 kr grand total and «Alt som er tjent, er gjort opp», are already gated the right way round                | **Confirmed.** «Laster …» at t+14 s; the celebration never appears                                                                                                                                                                             |
| `Kitchen/Usually/UsuallyPage.tsx`             | **BLANK.** All four lists choose their own spinner over «Ingenting her ennå»                                                                     | **Confirmed** — four «Henter kjøkkenboka», no «Ingenting her ennå». See the correction below about its heading                                                                                                                                 |
| `ParentHomePage.tsx`                          | **BLANK today, latent.** Honest _only because all three of its inputs fail together_                                                             | ⚠️ **LIE, and worse than latent — see _The parent home was lying_.** Closed                                                                                                                                                                    |
| `Household/Periods/Register/PeriodsPanel.tsx` | **BLANK.** `data?.periods` plus the `isPerforming` gate keep «Ingenting meldt inn» off the screen during a påske the household really declared   | **Confirmed.** «Henter periodene …» under a live «Meld fra om en periode» button, permanent                                                                                                                                                    |

⚠️ **One claim about `UsuallyPage` was checked and does not hold, and the checking is the point.** A
survey of these six reported that during an outage `BalanceToday`'s `{}` default falls through to
the browser clock and heads the card **«Det vi pleier å ha — Jul»** — Christmas, on 11 August — and
offered it as an outage defect. The heading is real and was observed. **But it renders identically on
a fully healthy server**, measured immediately afterwards on the same screen with nothing blocked. So
it is not a query-default defect and nothing in this record's scope produces it; whatever
`occasionInFocus` does on a summer date is a separate question for whoever owns `Kitchen/Usually`.
**A wrong claim arrived attached to a correct and carefully-traced survey**, which is exactly the
shape that gets believed — and it cost one baseline run to settle.

⚠️ **Do the four a child reaches first.** `InboxPage`, `NotificationSettingsPage` and `TaskBoardPage`
are all `/house/*` and all `requires='member'`; `MemberPicker` is the sign-in screen, which is the
one surface whose failure locks the whole household out. The rest are parent screens, where the
reader has an address bar and knows what a network is.

⚠️ **Before wrapping any of them, ask what its default value LOOKS like.** The two worst findings
across both passes were not the stalls, they were the defaults: an empty board read as a quiet
Saturday, and `?? 0` read as a child having no money. Both screens looked entirely healthy. A default
that is indistinguishable from an ordinary answer outranks a spinner every time, and neither of them
was on the whole-page list.

Each is a small change: `const reach = useQueryReach(<the screen's own waiting expression>)`, then
draw `<NoAnswerNotice onTryAgain={…} />` — or `<NoAnswerScreen>` where the page has nothing else at
all — and stop claiming an empty result. The words exist in both languages already
(`common.noAnswer`, and `common.noAnswer.child` for anything a seven-year-old reads).

**The other two open items from the research are separate records and were not started here:**

- ✅ **§10.3 — the observable screens die at ~15 minutes and look identical. Filed and closed on
  2026-08-11 as
  [`DEFECT-PLATFORM-a-live-screen-dies-at-fifteen-minutes-and-looks-healthy.md`](DEFECT-PLATFORM-a-live-screen-dies-at-fifteen-minutes-and-looks-healthy.md)**,
  a sibling rather than another pass here: this record's defect is a wait that never ends, so a
  deadline on the wait is the instrument; that one is a wait that ended _correctly_ followed by
  silence, so there is nothing to time and the transport itself has to be read.

    **Three claims in the paragraph below were checked by running them, and two were wrong.** The
    original text is kept, because the decay is the lesson.

    ⚠️ **`<Arc>` does not accept an `observableQueryDiagnostics` prop** — `ArcProps` has no such field;
    `<Arc>` constructs the diagnostics itself and puts it on `ArcContext`. Minor.
    ⚠️ **And that diagnostics object cannot see the hub in this application at all.** Its multiplexer
    accessor closes over `@cratis/arc.react`'s module instance of `ObservableQueryMultiplexer.js` while
    the generated proxies populate a different one, so every snapshot reports `connections: []` and
    `isConnected: false` **on a perfectly healthy house**. Measured in the browser:
    `arcMux=0` beside `myMux=[{"index":0,"isConnected":true,"queryCount":1}]`. An indicator built on
    the instrument this record recommends would have said the house was unreachable, always — and its
    healthy-house control **passes**, because a stuck `false` draws nothing when the notice is drawn on
    `false` being wrong. The working reading is `getSharedMultiplexer()` imported directly.
    ✅ **The ~15-minute figure is right and is now measured**: `Reconnect: abandoned after 100 attempts`
    at **916.7 s**, against 914.5 s derived. The counter climbs monotonically, 1 → 100.

    The original paragraph: _SSE, one shared hub, one shared reconnect counter, 100 attempts with a 10 s
    ceiling, abandonment announced by a `console.log`. `<Arc>` accepts an `observableQueryDiagnostics`
    prop carrying `isConnected` and nothing in `Source/Varde` subscribes._ **Untouched by both passes** —
    `useQueryReach` watches one-shot queries, and an observable that has delivered once and gone stale is
    not "still performing".

    ⚠️ The second pass adds one observation that sharpens it rather than solving it: three separate
    screens now carry a comment saying _"every observable query in this application currently resolves
    to an empty set, a live platform defect tracked separately"_, and each has already been rewritten
    to use a snapshot query instead. So the observable transport is not merely at risk of dying quietly
    in fifteen minutes — **it is being routed around by hand, screen by screen, in comments that each
    describe the workaround as local.** Whatever that defect is, it is being paid for repeatedly, and
    nothing counts how often.

    ✅ **The third pass counted them — there were five, not three — and then found the claim is
    false.** See _The observable-query claim was stale_. The comments are corrected; the workarounds
    are left alone because each is defensible on other grounds. The observation above was right about
    the shape and wrong about the cause, and the shape is the part worth keeping: five copies of one
    sentence, each written by reading the last, none of them re-run.

    **What is genuinely still open here is the ~15-minute abandonment**, and the third pass sharpened
    the mechanism by watching it. Under a blocked hub the console repeats
    `SSE hub: subscribe POST failed for '<id>' after 4 attempt(s), reconnecting` followed by
    `Reconnect: attempt 1 in 1000ms for '…/.cratis/queries/sse'` — ⚠️ **the counter resets to 1 each
    cycle rather than climbing**, which is not the "100 attempts then abandon" the research describes.
    It may mean the retry never abandons at all, or that abandonment lives one layer up. Either way the
    ~15-minute figure is now doubly unverified, and it was already unverified.

    ⚠️ **That observation was real and its cause was not what it looked like — corrected 2026-08-11 by
    staging it.** The block pattern was `*/.cratis/queries/sse/*`, **with the trailing slash**, which
    matches `/subscribe` and `/unsubscribe` and **not the stream itself**. So the `EventSource` connected
    normally, `onopen` fired, `_policy.reset()` ran (`ServerSentEventHubConnection.ts:200`), and only the
    subscribe POST was blocked — which is exactly a counter that returns to 1 every cycle. Drop the
    trailing slash and it climbs 1 → 100 and abandons at **916.7 s**, measured. **The instrument was one
    character out**, and the reading it produced was the one that made a correct figure look doubtful. It is a `console.log`
    with no subscriber callback behind it, so **no deadline and no screen can see it** — `isPerforming`
    is long false by then. `<Arc>` accepts `observableQueryDiagnostics` carrying `isConnected` and
    nothing in `Source/Varde` subscribes; that remains the only instrument that would reach it.

- **§10.1 — a refused command and an outage are the same four words on the board.** Deliberately out
  of scope: that is a _command_ result, it already flows through `commandProblems`, and reclassifying
  it here would be re-implementing a server rule in the browser. ⚠️ It has a visible consequence
  today: a tap into a dropped LAN does **not** raise the no-answer notice, because a failed
  `Complete` never reaches the refresh that would set `isPerforming`. She gets «Det gikk ikke. Prøv en
  gang til.» and nothing about the house.

## A change that was not made, and the exact patch if the owner wants it

✅ **Applied 2026-08-11 by the second pass, with one addition.** The patch below compiled unchanged
and behaved as its author predicted; what it did not survive was its own caller. See _What the second
pass closed_ — `isUnreachable` had to be added beside `isLoading`, because
`MemberPreferencesView` reads the falsy `isLoading` as _"the save was refused"_ and said so, in
Norwegian, during an outage in which nothing had been saved. Measured on `/progress` at t+14 s.

The paragraph is kept rather than deleted, and the reason is the one this project keeps re-learning:
a proposal written carefully by somebody who could not run it was **right about the file it named and
wrong about the file next to it**, and deleting the record resets the clock on believing the next
one. Everything below is the original note.

`Household/Members/Preferences/MemberPresentationContext.tsx` was excluded from this agent's files on
purpose. A provider-level fix is the natural home for the preferences half, and it would let _every_
screen read `isLoading` and get a bounded answer rather than each screen re-deriving one. The change
is small and self-contained:

```tsx
// beside the existing imports
import { useQueryReach } from '../../../useQueryReach';

// replacing the memo at :207–:210
const reach = useQueryReach(preferences.isPerforming);
const value = useMemo<MemberPresentationState>(
    () => ({
        preferences: answered,
        isLoading: reach === 'waiting',
        refresh,
    }),
    [answered, reach, refresh],
);
```

`isLoading` then goes false when the query answers **or** when it has plainly stopped answering, so
`BoardPage`'s original `!shapeIsLoading` hatch would work unaided for the preferences. It is not a
replacement for what was built — the profile and board queries are still unguarded, and the board
still needs something to _say_ — but it would make the fix reach every consumer of that provider at
once.

⚠️ It also changes what `isLoading` means for `MemberPreferencesCard`, which is a different module's
screen, so it wants that owner's eye rather than a drive-by edit.

## What was verified, and how

A real headless Chrome against a real stack — this project's own port-shifted compose project
(`varde-a64fdef`, app on 5391, Chronicle 35391, Mongo 27391, CDP 9391), signed in as Emily, the
seeded seven-year-old, kiosk surface, both languages.

The outage is produced with CDP `Network.setBlockedURLs` on the board's three query routes, which
makes their `fetch` **reject** — the exact path `useQuery` swallows. The bundle keeps being served,
deliberately: stopping the server instead gives the browser's own offline page, which is a different
failure and would have masked this one. `/api/identity/me` is left reachable so the app gets past
`IdentityProvider`.

| Claim                                                        | Evidence                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Positive control — the harness can see the defect**        | with `unreachableAfterMs` raised to 10 minutes and the bundle rebuilt, the board sat on **«Et øyeblikk …»** at t+3 s, t+10 s and t+30 s, with **zero buttons in the DOM**, no error, and **no recovery even after the block was lifted** — nothing re-queries. The report's §5.1 prediction, observed rather than derived |
| The fix, Norwegian                                           | t+3 s «Et øyeblikk …»; t+10 s **«Tavla får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.»** and a _Prøv igjen_ button; t+30 s unchanged                                                                                                                                                                   |
| The fix, English                                             | **"The board cannot reach the house." / "Try again, or ask a grown-up." / "Try again"**, `lang=en`                                                                                                                                                                                                                        |
| Recovery is one tap                                          | block lifted, _Prøv igjen_ clicked: the full board drew — «Hei, Emily!», 55 kr, nivå 6, four chores with «Ikke i dag» on each                                                                                                                                                                                             |
| The false empty board, before                                | board query alone blocked: a complete header over «Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.»                                                                                                                                                                                                        |
| The false empty board, after                                 | same run on the fixed build: **nothing claimed at t+3 s**; at t+10 s the inline notice and _Prøv igjen_; one tap drew the real board                                                                                                                                                                                      |
| "No answer" stays distinguishable from "answered, and empty" | the board response intercepted with CDP `Fetch.fulfillRequest` and replaced by a **successful, empty** envelope: «Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.» and **no** notice                                                                                                                       |
| No uncaught exceptions on any path                           | `Runtime.exceptionThrown` count 0 across every run                                                                                                                                                                                                                                                                        |
| The specs can fail                                           | reverting `boardGate` to its pre-fix body reddened **exactly the four** intended specs and nothing else; a second probe inverting `reachOf`'s order reddened exactly one. Both edited back by hand                                                                                                                        |
| Gates                                                        | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. 184 files / 1107 tests before, **187 / 1126** after, so all three new spec files load (the barrel-import trap that silently drops spec files did not fire)                                                                                                |

## What the second pass verified, and how

Its own stack, its own ports (`varde-a54893e6`, app 5893, Chronicle 35893, Mongo 27893, CDP 9893),
signed in as Emily, kiosk surface, **Norwegian** — `home-locale` seeded into `localStorage` before the
document runs, because headless Chrome reports `en-US` and every run left alone is in a language this
household does not use. `document.documentElement.lang` read back `nb-NO` on every observation below.

The outage is CDP `Network.setBlockedURLs` on the screen's own query routes, started **after** the app
is past `IdentityProvider`, so what is measured is that screen's query failing rather than the app
failing to start.

| Claim                                                     | Evidence                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Positive control — the harness can see the defect**     | `unreachableAfterMs` raised to 10 minutes and the bundle rebuilt: `/house/routines` sat on **«Et øyeblikk …»** at t+3 s and t+20 s with **zero** recovery controls; `/house/today` and `/house/calendar` on **«Sjekker …»**; `/house/lists` on **«Henter listene …»**. No error, no exception, no way out. Edited back by hand |
| `Routines/Today`                                          | t+3 s «Et øyeblikk …» → t+14 s **«Får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.»** + _Prøv igjen_. One tap drew the real day — «Morgenrutine», «Når jeg våkner», «6 igjen», two _Gjort_ controls                                                                                                           |
| `Calendar/Agenda` (`/house/today`)                        | same three states; recovery drew the whole week — Taco, Fotballtrening 17:00–18:00, Svømming, Handle til helga                                                                                                                                                                                                                 |
| `Calendar/Week`                                           | same three states; recovery drew the week grid and its day strip                                                                                                                                                                                                                                                               |
| `Planning/Lists` (`ListsPage`)                            | notice with `role='status'` confirmed in the DOM; recovery drew «Handleliste 4 igjen» and «Ting å fikse 2 igjen»                                                                                                                                                                                                               |
| `Rewards/Showcase` — **the false zero is gone**           | during the outage the header carries **no figure at all**; recovery drew «Du har 55 kr» and the full catalogue. Before the change this screen would have read «Du har 0 kr»                                                                                                                                                    |
| The provider, and the false sentence it would have caused | `/progress` under a preferences outage: t+3 s «Henter innstillingene dine …» → t+14 s the no-answer line and _Prøv igjen_ — **not** «Det ble ikke lagret», which is what the unmodified patch produces                                                                                                                         |
| Both panels on `/progress` recover                        | `BoardShapingSection` also said «Et øyeblikk …» for ever; it now says the same no-answer line as the panel above it                                                                                                                                                                                                            |
| Recovery is a person tapping, never a loop                | every recovery above required the _Prøv igjen_ click; nothing re-queried on its own                                                                                                                                                                                                                                            |
| No uncaught exceptions on any path                        | `Runtime.exceptionThrown` count **0** across every run, control and fixed                                                                                                                                                                                                                                                      |
| The new specs can fail                                    | removing `hasAnswered` from `mayClaimDayIsBare` reddened **exactly one** spec; making `routineDayGate` unable to leave `'waiting'` reddened **exactly two**. Both edited back by hand, and the state module's diff against the commit is empty                                                                                 |
| Gates                                                     | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. **193 files / 1171 tests**, so the new spec file loads and the barrel-import trap did not fire                                                                                                                                                                 |

## What the third pass verified, and how

Its own stack and its own ports (`varde-af9f32f9`, app 5462, Chronicle 35462, Mongo 27462, CDP 9462,
OTLP 4462 — ⚠️ **4417 was already held**, which is the port `.env.example`'s worked example suggests,
so any agent copying that block collides). Norwegian seeded into `localStorage` before the document
runs; `document.documentElement.lang` read back `nb-NO` on every observation below.

Two outage shapes, because the screens use two transports:
`Network.setBlockedURLs` on `*/.cratis/queries/sse/*` for observable queries — that one hub carries
**all** of them — and on the screen's own `/api/...` prefix for snapshots.

| Claim                                                                | Evidence                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Positive control — the picker really does trap the household**     | unmodified build, hub blocked before navigation: **«Finner alle …» at t+3 s, t+10 s and t+25 s**, zero member tiles, and the only controls in the DOM the skip link and the settings gear. No error, no exception                                                                                      |
| **Positive control — the three `/house/*` screens**                  | `unreachableAfterMs` raised to 10 minutes and rebuilt: at t+20 s `/house/inbox` «Ser etter …», `/house/inbox/settings` «Ser etter …» in both panels, `/house/tasks` «Henter tavla …», **no recovery control on any of them**. Edited back by hand; `git diff` on `queryReachState.ts` empty afterwards |
| **Positive control — the planner's seven lies**                      | `plansHaveArrived` forced true (which is exactly the pre-fix code) and rebuilt: **seven** «Ingenting planlagt», one per weekday. **Zero** on the fixed build, same outage, same command — re-run against a live server after the first count was taken against one that had died                       |
| **Positive control — the two false counts**                          | healthy server, same probe: «**9** på tavla» and «**5** i katalogen», so the pattern is proven to match when the text is there. Under outage, after the fix, neither appears                                                                                                                           |
| The picker, fixed                                                    | t+3 s «Finner alle …» → t+10 s and t+20 s **«Får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.»** + _Prøv igjen_                                                                                                                                                                       |
| Recovery is one tap                                                  | block lifted, _Prøv igjen_ clicked: Emily, Pappa and Mamma drew within 1.5 s                                                                                                                                                                                                                           |
| **Recovery while the house is still down** — the case nobody had run | tap → «Finner alle …» → the notice again at ~t+8 s, control intact. Without `waitKey` this frame is where the notice would have redrawn instantly                                                                                                                                                      |
| The code-less sign-in, control                                       | Emily's credential cleared for real through `SetPin`, `/api/identity/sign-in` blocked: she taps her face and gets a **PIN keypad with two empty `role=status` regions and no message**                                                                                                                 |
| The code-less sign-in, fixed                                         | same setup: «Får ikke kontakt med huset.» + _Prøv igjen_, and **no keypad**                                                                                                                                                                                                                            |
| A refusal is still the server's to make                              | wrong PIN on a healthy server: **«Den PIN-koden var feil.»**, keypad intact. Correct PIN: signs in and draws the board                                                                                                                                                                                 |
| `InboxPage`                                                          | t+14 s notice with `role='status'` + _Prøv igjen_; **no celebration**. One tap on the lifted block drew Emily's three waiting notices                                                                                                                                                                  |
| `NotificationSettingsPage`                                           | notice, **and both panels' own `unanswered` lines appear for the first time** — «Ingenting kom tilbake å velge mellom.», «Huset har ikke sagt når det vil være i fred.»                                                                                                                                |
| `TaskBoardPage`                                                      | notice + _Prøv igjen_; **no celebration**                                                                                                                                                                                                                                                              |
| `MealPlannerPage`                                                    | notice in the **adult** register (`/parent/kitchen`), and no day claims anything                                                                                                                                                                                                                       |
| `MealWeekPage`                                                       | t+3 s «Henter uka» → t+14 s notice + _Prøv igjen_; the balance strip says nothing rather than «Så langt: 0»                                                                                                                                                                                            |
| `EventDetailPage`, `ListDetailPage`                                  | the second pass's two blank rows, now filled — see the table above                                                                                                                                                                                                                                     |
| The new spec can fail                                                | planting `?? 0` back into `balanceStripOf` reddened **exactly two** specs, both about the distinction, and left the "genuinely described nothing" one green. Two mutations in opposite directions. Edited back by hand                                                                                 |
| An existing spec was pinning the defect                              | `and_the_engine_has_not_started_yet.ts` asserted `balanceStripOf({})` is `'not-started'` — it went red on the fix, which is how it was found, and is corrected in place with the reasoning kept                                                                                                        |
| No uncaught exceptions on any path                                   | `Runtime.exceptionThrown` count **0** across every run, control and fixed                                                                                                                                                                                                                              |
| Gates                                                                | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. **198 files / 1191 tests**, so the new spec file loads and the barrel-import trap did not fire                                                                                                                                         |

⚠️ **One near-miss worth recording: the app died mid-session and a `grep -c` returned 0.** The count
was of «Ingenting planlagt» on the fixed build — the answer I wanted — and it was produced by a
browser that had reached `ERR_CONNECTION_REFUSED` and rendered Chrome's own error page. `children=0`
and `lang=en` in the same output are what gave it away. **A zero from a probe that never reached the
application is the shape this record already warns about**, and it agreed with me, which is why it was
nearly believed. Every count above was re-taken against a server confirmed by `/health/ready` first.

## What the fourth pass verified, and how

Its own stack and its own ports (`varde-a10a2af6`, app 5373, Chronicle 35373, Mongo 27373, OTLP
4373, CDP 9373–9398 — ⚠️ **4417 was held again**, by the very block `.env.example`'s worked example
prints, so that collision is not a one-off). Norwegian seeded into `localStorage` before the document
runs; `document.documentElement.lang` read back **`nb-NO` on every observation below**.

The instrument is the thing that was missing rather than the outage: a script that blocks the routes,
waits for the notice, **taps _Prøv igjen_ with the block still in place**, and then _times how long
the notice takes to come back_. Presence was never the question — every previous pass saw the notice.
The question is `0.0 s` against `~8 s`.

| Claim                                                        | Evidence                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Positive control — the defect, on the unmodified build**   | `BoardPage`, board+profile+preferences blocked: notice at **t+8.2 s**; tap; **the notice never cleared at all** (`cleared=false` 120 ms later) and was measured back at **t+0.0 s**. This is the defect observed rather than derived, and it was measured _by accident_ — the bundle predated the edits by 94 seconds, which is what proves the harness was reading the old code |
| **Positive control — on the fixed build, defect re-planted** | `waitKey` removed from `useQueryReach`'s dependency array and rebuilt: `RoutineTodayPage` and `HelpingBoardPage` both **`cleared=false`, notice back at t+0.0 s**. Edited back by hand; `git diff` on `useQueryReach.ts` **empty** afterwards                                                                                                                                    |
| All ten surfaces, tapped **during** the outage               | every one: notice at t+8.1–8.2 s → tap → **`cleared=true`** → notice back at **t+7.9–8.1 s**. `BoardPage`, `HelpingBoardPage`, `ShowcasePage`, `RoutineTodayPage`, `AgendaPage`, `CalendarWeekPage`, `EventDetailPage`, `ListsPage`, `ListDetailPage`, the provider on `/progress`                                                                                               |
| `HelpingBoardPage`, the tenth                                | `/parent/helping/<Emily>` as **Pappa**: «Tavla til Emily i dag» over «Får ikke kontakt med hjemmeserveren.» + _Prøv igjen_; tap during outage clears and returns at t+8.1 s                                                                                                                                                                                                      |
| **The parent home's partial failure**                        | **only** `count-for-member` blocked: money row 75 kr drawn normally, «42 varsler venter» row **and** the Home-pill badge both gone, **no spinner, no notice, no error**, permanent at t+16 s                                                                                                                                                                                     |
| The parent home, fixed                                       | same block: «Får ikke kontakt med hjemmeserveren.» + _Prøv igjen_ **above** the money row, which still draws 75 kr. Tap during outage clears and returns at t+7.9 s                                                                                                                                                                                                              |
| **The wedged server**                                        | `Fetch.requestPaused` with no `continueRequest`: «Et øyeblikk …» → notice at t+9 s → **unchanged at t+20 s and t+45 s**, three requests still held open. Nothing underneath ever timed out                                                                                                                                                                                       |
| The five remaining screens, opened                           | see the table above — all five BLANK verdicts confirmed by running, none of them lies                                                                                                                                                                                                                                                                                            |
| A claim from the survey that did not hold                    | `UsuallyPage`'s «— Jul» heading renders on a **healthy** server too. Not an outage defect                                                                                                                                                                                                                                                                                        |
| No uncaught exceptions on any path                           | `Runtime.exceptionThrown` count **0** across every run above, control and fixed                                                                                                                                                                                                                                                                                                  |
| Gates                                                        | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. **206 files / 1240 tests**                                                                                                                                                                                                                                                                                       |

## Current and historical verification gaps

Later passes supersede earlier gaps where explicitly recorded. Current unresolved checks include the
fifth-pass outage/retry exercise, stale refreshes, real-device timing and the accessibility checks
below.

- ~~**`Calendar/Events/Detail/EventDetailPage` and `Planning/Lists/Detail/ListDetailPage` were changed
  but never run.**~~ ✅ **Closed by the third pass** — both staged under a real outage, both behave as
  their authors predicted, and `ListDetailPage` never says the list does not exist. The original note
  is kept because it did its job: it named the gap precisely enough that closing it took ten minutes.
- **No screen other than the board was run** by the first pass, fixed or unfixed. The table of
  twenty-four was a grep with a proven pattern and a reading of five gates; it is not twenty-four
  observations.
- **The 8-second deadline is a judgement, not a measurement. The third pass kept it and still has not
  measured it**, so it is now load-bearing on **sixteen** surfaces on no more evidence than it had at
  one. Nobody has timed a real query on the household's LAN under load. Changing a number governing
  all sixteen on no new evidence would be motion rather than progress; it stays a constant in one
  place, and it stays unmeasured, which is the honest statement rather than a comfortable one.

    ⚠️ One thing the third pass can add is where it would bite _least_: `MemberPicker`'s waiting
    expression is `isPerforming && !hasData`, so once the faces have been drawn the notice can never
    appear again on that screen. The sixteen hours a day the picker spends as a thing in a kitchen
    cannot produce a false alarm. That is an argument about one screen, not about the number.

- ~~**The member-switch edge of `useQueryReach` was not staged.**~~ ✅ **Settled by the third pass,
  and it was not the safe direction after all.** The reasoning above is right about a member switch
  and stops one case short: the same mechanism disables **every _Try again_ on this record**, because
  a recovery control re-performs a query that is still out and `isWaiting` never goes false across
  the tap either. The notice would redraw in the frame it was cleared. It went unseen because every
  retry ever verified was tapped **after** the outage was lifted, so the query answered and the path
  was never taken — the one ordering that hides it.

    `useQueryReach(isWaiting, deadlineMs?, waitKey?)`: `waitKey` names _which_ wait this is, and
    changing it restarts the clock. Omitted, the behaviour is unchanged, so the eight earlier surfaces
    are untouched. Now carried by `MemberPicker` (a retry counter), `TaskBoardPage` (the scope toggle),
    `MealWeekPage` (the week anchor), `MealPlannerPage` (a retry counter) and the two `Notifications`
    screens (the member id).

    ⚠️ **The React half of this cannot be unit-tested here** — there is no renderer in the suite, and
    `for_queryReachState/` specs the pure `reachOf` only. It is verified by outage instead: tapping
    _Prøv igjen_ on the picker with the hub still blocked returns the screen to «Finner alle …» and
    the notice comes back ~8 s later. That is a stronger signal than a stubbed hook would have been,
    and it is the only one there is.

    ~~⚠️ **The eight surfaces closed by the first two passes were deliberately not retrofitted.**~~
    ✅ **Closed by the fourth pass, and there were ten of them.** Each was given a key naming its own
    wait and each was verified by tapping the control with the outage still on. The deferral was the
    right call — every one needed its own answer, and three of the ten (`AgendaPage`'s scope,
    `CalendarWeekPage`'s week anchor, the provider's `refresh`) would have been guessed wrong from
    reading. ⚠️ The _count_ was not right, and the note is kept because that is the lesson: it was a
    count of a table in this file, and `HelpingBoardPage` had landed since.

- ~~**The stale-refresh path was observed on no screen.**~~ ✅ A 1 kr partial payout followed by a
  blocked queue refresh retained the rows and recorded outcome, drew `NoAnswerNotice stale`, and kept
  the confirm disabled across an SPA route remount. A forced click left the wire at one request.
  Other fifth-pass surfaces
  still need the same failed-refresh exercise.
- ~~**The wedged-server case was not produced.**~~ ✅ **Staged by the fourth pass** — held open 45
  seconds with no timeout anywhere underneath, and the screen behaves exactly as it does under a
  rejection. See _The wedged server, staged for the first time_.
- **Not tested on the real tablet, and not as an installed PWA.** The installed app has no address
  bar, which is exactly why the in-page _Try again_ exists — and that control has only been tapped in
  headless Chrome at 1280×800.
- **The phone surface was not photographed.** `NoAnswerNotice` wraps with `flex-wrap` and the button
  is `child`-sized there, but no narrow-width run was made.
- **No screen-reader run.** The notice is `role='status'`, matching the board's existing failure line,
  and nobody has heard what VoiceOver does when it appears.
- **`board.isPerforming` is in the waiting expression on the strength of reading `useQuery`'s
  `perform` closure.** The failed-refresh-shows-stale-data case is therefore covered by argument; it
  was not staged in the browser.
- **The provider patch above was written and never compiled**, because the file belongs to another
  agent this wave.
- **`dotnet build` and `dotnet test` were not run.** Nothing in this change touches a `.cs` file, and
  an agent worktree nested in the checkout cancels the zero-warning gate anyway. ⚠️ The third pass
  confirms the collision is live on this commit and **announces itself**: the app's own build log is
  full of `warning MultipleGlobalAnalyzerKeys: … It has been unset`, naming both `.globalconfig`
  copies. Cheap detector, present this time.

The third pass adds:

- **The four remaining screens were surveyed by reading, not by running.** Their BLANK/LIE verdicts
  in the table above come from tracing each query's `defaultValue` into its view; none of the four was
  opened in a browser. `ParentHomePage`'s _latent_ verdict in particular is an argument about a
  partial failure that was never staged.
- **No `/parent/*` screen's recovery control was tapped.** `MealPlannerPage`'s _Prøv igjen_ calls
  `reconnectQueries`, which is proven to work on the picker, but it was not clicked on the planner.
- **`NotificationSettingsPage`'s recovery was not tapped either** — the notice and both `unanswered`
  lines were observed, the refetch was not.
- ~~**The wedged-server case is still not produced.**~~ ✅ **Closed by the fourth pass.**
- **`useQueryReach`'s `waitKey` has no unit spec**, because the suite has no renderer. See above.
- **Nothing was seen on a phone width, on a real tablet, as an installed PWA, or with a screen
  reader.** Every observation was headless Chrome at 1280×800, kiosk surface.
- **Emily's PIN was cleared and restored through the real command** to stage the code-less case. The
  household is back as it was — `requiresPin: true` — but her lockout counter carries one deliberate
  wrong-PIN attempt from the regression check.

The fourth pass adds:

- ~~**The stale-refresh path is still observed on no screen.**~~ ✅ Superseded by the live payout
  refresh check above. Its exact safety property — retained evidence without a second actionable
  partial settlement — was observed; the remaining fifth-pass surfaces are not thereby verified.
- **`waitKey` still has no unit spec** — no renderer in the suite — and now covers eighteen surfaces.
  It is verified by outage only, which is a stronger signal but a slower one, and nothing in the four
  gates would catch a nineteenth surface built without one.
- ⚠️ **The member-switch half of `waitKey` was still not staged**, on any surface, by any pass. Every
  key added here carries a member/scope/anchor dimension _by argument_: the retry half was measured
  and the switch half was reasoned. It is the same asymmetry that hid the retry defect for three
  passes — the untested ordering — and it is now written into ten call sites.
- **The five BLANK screens were opened but not retried.** None of them has a recovery control to tap;
  that is what "still open" means for them. They stall honestly and remain unbounded.
- **No `/parent/*` recovery was tapped except the parent home's.** `MealPlannerPage`'s and
  `NotificationSettingsPage`'s remain untapped, as the third pass left them.
- **Nothing was seen on a phone width, on a real tablet, as an installed PWA, or with a screen
  reader.** Every observation was headless Chrome at 1280×800, kiosk surface. Unchanged from three
  passes.
- **`dotnet build` and `dotnet test` were not run** — nothing here touches a `.cs` file.
- **The household is as it was found.** No command was executed against it by this pass; the only
  writes were `POST /api/identity/sign-in` for Emily, Pappa and Mamma.

**Done when:** every screen that can hold a person on a loading state has a bounded one — a named
outcome and a control — and no screen reports an unanswered query as an empty result.

**Verify by:** blocking that screen's query routes in a browser and watching for two minutes. ⚠️ **Not
by grep, and not by a unit test alone.** A test that stubs a rejection proves the handler works; it
says nothing about whether the app reaches the handler, and the reaching is the half that was broken
here for every screen at once.
