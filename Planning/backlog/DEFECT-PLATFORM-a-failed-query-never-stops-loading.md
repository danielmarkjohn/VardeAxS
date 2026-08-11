# A query that fails at the transport reports itself as loading, and successful, for ever

🔴 **A library swallows the failure, and the app's own instrument then reads "successfully loading"
during a total network outage.** Every screen that branches on `isPerforming` branches the wrong way,
and there is no timeout anywhere underneath to end it.

Found 2026-08-11 by
[`../agent-reports/2026-08-11-when-the-lan-goes-down.md`](../agent-reports/2026-08-11-when-the-lan-goes-down.md)
§5.1 — by reading. **Closed for `Chores/Board` on 2026-08-11, and confirmed by running the outage in
a real browser** rather than by reasoning about it.

**A second pass on 2026-08-11 closed the provider and seven more screens**, six of them confirmed in
a browser under a real outage against its own positive control. See *What the second pass closed*.
Fifteen screens carry the mechanism and are still open; see *What is still open*.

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
*scope*, a separate aggregate; it never touches the result object's own `isPerforming`. The consumer
is left holding the generated default value, success = true, exceptions = none, performing = true,
permanently.

⚠️ **A failed *refresh* is the same defect with the information hidden instead of missing.** The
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

> *"a preferences query that came back refused would then hold the child's board on a loading state
> for good, so a query that has stopped performing lets the board through on the defaults. A board
> that is briefly wrong is recoverable; a board that never arrives is not."*

The escape hatch was `!shapeIsLoading`. It opens for a query that **came back** refused and is shut
for one that **never came back**, because on that path `isPerforming` never goes false. The guard is
correct and the layer beneath it defeated it. A seven-year-old on a wall tablet with a flaky access
point got «Et øyeblikk …» and no error, ever.

## What was built

No slice, no command, no event. Four files, and three of them are reusable by every other screen.

| File | What it is |
|---|---|
| `Source/Varde/queryReachState.ts` | pure. `QueryReach = 'answered' \| 'waiting' \| 'unreachable'`, `reachOf(isWaiting, waitedMs, deadlineMs)`, `unreachableAfterMs = 8_000`. Specced under `for_queryReachState/` |
| `Source/Varde/useQueryReach.ts` | the timer. One `setTimeout`, no interval; takes the screen's own "am I still short of something" boolean |
| `Source/Varde/Components/NoAnswerNotice.tsx` | the banner — `common.noAnswer.line`, optional *Try again*, `role='status'` |
| `Chores/Board/boardState.ts` | `boardGate()` and `mayClaimNothingToday()`, both specced |

It is the query half of `commandProblems.ts`, and it draws the same line `payoutQueueState.ts`'s
`classifySettlement` draws for a command: **an answer and no answer are different facts**, and it
never classifies a server verdict. A refused query has answered; what it said is the server's to say.

### Where the fix belongs — the decision, and what was rejected

**A wrapper hook replacing the generated `.use()` at every call site was rejected**, and the reason
is not only blast radius. A wrapper gets the same one bit of information this does — how long
`isPerforming` has been true — so it cannot fix anything the library does; it can only add a
deadline. Each of the twenty-five screens would *still* need its own decision about what to draw for
`unreachable`, which is the actual work. Twenty-five changed call sites plus twenty-five unchanged
screens is the worst of both. `useQueryReach` is additive and opt-in: one line at a call site, and
the screen keeps its own idea of what "arrived" means.

**A provider-level fix was not taken because the provider is not this agent's file.** See *A change
that was not made*.

### What the board does now

| State | What she sees |
|---|---|
| Everything answered | exactly what it always drew |
| Waiting, under 8 s | «Et øyeblikk …» — unchanged |
| Past 8 s, her standing never arrived | «Tavla får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.» and a kiosk-sized *Prøv igjen* |
| Past 8 s, standing arrived but her settings did not | the board, on household defaults, with the notice above it — **the original ruling, now actually reachable** |
| Past 8 s, the board query is the one that failed | the board, with the notice, and **no** "nothing on the board today" |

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

| Screen | Shape it had | What it does now |
|---|---|---|
| `Household/Members/Preferences/MemberPresentationContext.tsx` | provider, raw `isPerforming` | `useQueryReach`; `isLoading` bounded, `isUnreachable` added |
| `Routines/Today/RoutineTodayPage.tsx` | whole-page stall **+** a false "nothing runs today" | `routineDayGate`, `mayClaimDayIsBare`, both pure and specced; `NoAnswerScreen`, or the plan kept with `NoAnswerNotice stale` over it |
| `Calendar/Agenda/AgendaPage.tsx` | whole-page stall at `/house/today` | deadline, then `NoAnswerScreen` |
| `Calendar/Week/CalendarWeekPage.tsx` | whole-page stall | deadline, then `NoAnswerScreen` |
| `Calendar/Events/Detail/EventDetailPage.tsx` | whole-page stall | deadline, then `NoAnswerScreen`, **before** the "no such entry" screen |
| `Planning/Lists/Detail/ListDetailPage.tsx` | whole-page stall | same, and a deadline alone would have said *"this list does not exist"* |
| `Planning/Lists/Detail/ListsPage.tsx` | panel stall | `NoAnswerNotice`, and the "no lists yet" state suppressed |
| `Rewards/Showcase/ShowcasePage.tsx` | **«Du har 0 kr»** | no figure at all until the query answers |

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
the board: the shared `common.noAnswer.line` names a *server*, and every screen these appear on is one
a seven-year-old reaches.

## What is still open

**Fifteen screens still read `isPerforming` with no deadline.** Counted by
`grep -rn 'isPerforming'` over `Source/Varde` excluding `for_*`: **38 hits across 25 files before
`grep -rn 'isPerforming'` over `Source/Varde` excluding `for_*`: **38 hits across 25 files before the
first change, 50 across 28 after.** Re-measured independently at the start of the second pass: **50
across 28**, matching. Of the 28, two are the machinery, two are the fixed board, one is
`Chores/Ceiling/weeklyCeilingState.ts` (a state module, not a screen) and one is
`MemberPresentationContext.tsx` (the provider). That left **22 screens**, of which the second pass
closed seven.

The pattern is proven to match, twice over: it found the board's own consumers while they were still
broken, and it found `RoutineTodayPage.tsx:213` while that screen was still stalling — the stall was
then reproduced in a browser before it was touched.

**All five whole-page stalls are closed.** What remains is the two milder shapes:

| Shape | Screens still open | What an outage does |
|---|---|---|
| **`isLoading` passed to a view** | `Progression/Profile/FamilyPage.tsx`, `Household/Members/HouseholdPage.tsx`, `Rewards/Catalog/RewardsPage.tsx`, `Rewards/Queue/PayoutQueuePage.tsx`, `Notifications/Inbox/InboxPage.tsx`, `Notifications/Preferences/NotificationSettingsPage.tsx`, `Chores/Catalog/ChoresPage.tsx`, `Kitchen/Planner/MealPlannerPage.tsx`, `Kitchen/Calendar/MealWeekPage.tsx`, `Kitchen/Usually/UsuallyPage.tsx`, `Planning/Tasks/Board/TaskBoardPage.tsx`, `ParentHomePage.tsx` | a panel that spins for ever inside working chrome. Less trapping, equally permanent |
| **`isPerforming` guarding an empty state** | `Household/Periods/Register/PeriodsPanel.tsx`, `Household/Members/Listing/MemberPicker.tsx`, `Chores/Ceiling/WeeklyCeilingNote.tsx` | never falsely empty — the guard is the right way round — but stalls on the spinner instead |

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

- **§10.3 — the observable screens die at ~15 minutes and look identical.** SSE, one shared hub, one
  shared reconnect counter, 100 attempts with a 10 s ceiling, abandonment announced by a
  `console.log`. `<Arc>` accepts an `observableQueryDiagnostics` prop carrying `isConnected` and
  nothing in `Source/Varde` subscribes. **Untouched by both passes** — `useQueryReach` watches
  one-shot queries, and an observable that has delivered once and gone stale is not "still
  performing".

  ⚠️ The second pass adds one observation that sharpens it rather than solving it: three separate
  screens now carry a comment saying *"every observable query in this application currently resolves
  to an empty set, a live platform defect tracked separately"*, and each has already been rewritten
  to use a snapshot query instead. So the observable transport is not merely at risk of dying quietly
  in fifteen minutes — **it is being routed around by hand, screen by screen, in comments that each
  describe the workaround as local.** Whatever that defect is, it is being paid for repeatedly, and
  nothing counts how often.
- **§10.1 — a refused command and an outage are the same four words on the board.** Deliberately out
  of scope: that is a *command* result, it already flows through `commandProblems`, and reclassifying
  it here would be re-implementing a server rule in the browser. ⚠️ It has a visible consequence
  today: a tap into a dropped LAN does **not** raise the no-answer notice, because a failed
  `Complete` never reaches the refresh that would set `isPerforming`. She gets «Det gikk ikke. Prøv en
  gang til.» and nothing about the house.

## A change that was not made, and the exact patch if the owner wants it

✅ **Applied 2026-08-11 by the second pass, with one addition.** The patch below compiled unchanged
and behaved as its author predicted; what it did not survive was its own caller. See *What the second
pass closed* — `isUnreachable` had to be added beside `isLoading`, because
`MemberPreferencesView` reads the falsy `isLoading` as *"the save was refused"* and said so, in
Norwegian, during an outage in which nothing had been saved. Measured on `/progress` at t+14 s.

The paragraph is kept rather than deleted, and the reason is the one this project keeps re-learning:
a proposal written carefully by somebody who could not run it was **right about the file it named and
wrong about the file next to it**, and deleting the record resets the clock on believing the next
one. Everything below is the original note.

`Household/Members/Preferences/MemberPresentationContext.tsx` was excluded from this agent's files on
purpose. A provider-level fix is the natural home for the preferences half, and it would let *every*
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
    [answered, reach, refresh]
);
```

`isLoading` then goes false when the query answers **or** when it has plainly stopped answering, so
`BoardPage`'s original `!shapeIsLoading` hatch would work unaided for the preferences. It is not a
replacement for what was built — the profile and board queries are still unguarded, and the board
still needs something to *say* — but it would make the fix reach every consumer of that provider at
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

| Claim | Evidence |
|---|---|
| **Positive control — the harness can see the defect** | with `unreachableAfterMs` raised to 10 minutes and the bundle rebuilt, the board sat on **«Et øyeblikk …»** at t+3 s, t+10 s and t+30 s, with **zero buttons in the DOM**, no error, and **no recovery even after the block was lifted** — nothing re-queries. The report's §5.1 prediction, observed rather than derived |
| The fix, Norwegian | t+3 s «Et øyeblikk …»; t+10 s **«Tavla får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.»** and a *Prøv igjen* button; t+30 s unchanged |
| The fix, English | **"The board cannot reach the house." / "Try again, or ask a grown-up." / "Try again"**, `lang=en` |
| Recovery is one tap | block lifted, *Prøv igjen* clicked: the full board drew — «Hei, Emily!», 55 kr, nivå 6, four chores with «Ikke i dag» on each |
| The false empty board, before | board query alone blocked: a complete header over «Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.» |
| The false empty board, after | same run on the fixed build: **nothing claimed at t+3 s**; at t+10 s the inline notice and *Prøv igjen*; one tap drew the real board |
| "No answer" stays distinguishable from "answered, and empty" | the board response intercepted with CDP `Fetch.fulfillRequest` and replaced by a **successful, empty** envelope: «Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.» and **no** notice |
| No uncaught exceptions on any path | `Runtime.exceptionThrown` count 0 across every run |
| The specs can fail | reverting `boardGate` to its pre-fix body reddened **exactly the four** intended specs and nothing else; a second probe inverting `reachOf`'s order reddened exactly one. Both edited back by hand |
| Gates | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. 184 files / 1107 tests before, **187 / 1126** after, so all three new spec files load (the barrel-import trap that silently drops spec files did not fire) |

## What the second pass verified, and how

Its own stack, its own ports (`varde-a54893e6`, app 5893, Chronicle 35893, Mongo 27893, CDP 9893),
signed in as Emily, kiosk surface, **Norwegian** — `home-locale` seeded into `localStorage` before the
document runs, because headless Chrome reports `en-US` and every run left alone is in a language this
household does not use. `document.documentElement.lang` read back `nb-NO` on every observation below.

The outage is CDP `Network.setBlockedURLs` on the screen's own query routes, started **after** the app
is past `IdentityProvider`, so what is measured is that screen's query failing rather than the app
failing to start.

| Claim | Evidence |
|---|---|
| **Positive control — the harness can see the defect** | `unreachableAfterMs` raised to 10 minutes and the bundle rebuilt: `/house/routines` sat on **«Et øyeblikk …»** at t+3 s and t+20 s with **zero** recovery controls; `/house/today` and `/house/calendar` on **«Sjekker …»**; `/house/lists` on **«Henter listene …»**. No error, no exception, no way out. Edited back by hand |
| `Routines/Today` | t+3 s «Et øyeblikk …» → t+14 s **«Får ikke kontakt med huset.» / «Prøv igjen, eller spør en voksen.»** + *Prøv igjen*. One tap drew the real day — «Morgenrutine», «Når jeg våkner», «6 igjen», two *Gjort* controls |
| `Calendar/Agenda` (`/house/today`) | same three states; recovery drew the whole week — Taco, Fotballtrening 17:00–18:00, Svømming, Handle til helga |
| `Calendar/Week` | same three states; recovery drew the week grid and its day strip |
| `Planning/Lists` (`ListsPage`) | notice with `role='status'` confirmed in the DOM; recovery drew «Handleliste 4 igjen» and «Ting å fikse 2 igjen» |
| `Rewards/Showcase` — **the false zero is gone** | during the outage the header carries **no figure at all**; recovery drew «Du har 55 kr» and the full catalogue. Before the change this screen would have read «Du har 0 kr» |
| The provider, and the false sentence it would have caused | `/progress` under a preferences outage: t+3 s «Henter innstillingene dine …» → t+14 s the no-answer line and *Prøv igjen* — **not** «Det ble ikke lagret», which is what the unmodified patch produces |
| Both panels on `/progress` recover | `BoardShapingSection` also said «Et øyeblikk …» for ever; it now says the same no-answer line as the panel above it |
| Recovery is a person tapping, never a loop | every recovery above required the *Prøv igjen* click; nothing re-queried on its own |
| No uncaught exceptions on any path | `Runtime.exceptionThrown` count **0** across every run, control and fixed |
| The new specs can fail | removing `hasAnswered` from `mayClaimDayIsBare` reddened **exactly one** spec; making `routineDayGate` unable to leave `'waiting'` reddened **exactly two**. Both edited back by hand, and the state module's diff against the commit is empty |
| Gates | `yarn compile`, `yarn lint`, `yarn test`, `yarn build` — clean. **193 files / 1171 tests**, so the new spec file loads and the barrel-import trap did not fire |

## What is not verified

- **`Calendar/Events/Detail/EventDetailPage` and `Planning/Lists/Detail/ListDetailPage` were changed
  but never run.** Both are the whole-page shape and both take the same three lines as the three that
  were observed, but neither was opened in a browser under an outage. They are the two entries in the
  table above with no evidence row, and that is deliberate rather than an omission of writing.
- **No screen other than the board was run** by the first pass, fixed or unfixed. The table of
  twenty-four was a grep with a proven pattern and a reading of five gates; it is not twenty-four
  observations.
- **The 8-second deadline is a judgement, not a measurement, and the second pass kept it unchanged
  and still has not measured it.** Nobody has timed a real one-shot query on the household's actual
  LAN under load, so whether 8 s ever cries wolf on the real wall tablet is unknown. It is kept
  because it is now load-bearing on eight surfaces rather than one, and changing a number that
  governs all of them on no more evidence than the last agent had would be motion rather than
  progress. It is a constant in one place.
- **The member-switch edge of `useQueryReach` was not staged.** If `isWaiting` never goes false —
  a member switch while the first query is still out — `waitedMs` is not reset, so the new wait
  inherits the old one's elapsed time and can report `unreachable` immediately. It would show the
  notice one moment too early rather than hide it, which is the safe direction, and it is not a
  reason to leave it unexamined.
- **The stale-refresh path was observed on no screen.** `RoutineTodayView` draws
  `NoAnswerNotice stale` when a refresh dies with a day already on screen, and `routineDayGate` has a
  spec for it, but no browser run produced a failed refetch over live data.
- **The wedged-server case was not produced.** Every run here made `fetch` *reject*; a server that
  accepts the socket and never answers is the case the deadline is really for, and it was not staged.
- **Not tested on the real tablet, and not as an installed PWA.** The installed app has no address
  bar, which is exactly why the in-page *Try again* exists — and that control has only been tapped in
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
  an agent worktree nested in the checkout cancels the zero-warning gate anyway.

**Done when:** every screen that can hold a person on a loading state has a bounded one — a named
outcome and a control — and no screen reports an unanswered query as an empty result.

**Verify by:** blocking that screen's query routes in a browser and watching for two minutes. ⚠️ **Not
by grep, and not by a unit test alone.** A test that stubs a rejection proves the handler works; it
says nothing about whether the app reaches the handler, and the reaching is the half that was broken
here for every screen at once.
