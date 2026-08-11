# A query that fails at the transport reports itself as loading, and successful, for ever

🔴 **A library swallows the failure, and the app's own instrument then reads "successfully loading"
during a total network outage.** Every screen that branches on `isPerforming` branches the wrong way,
and there is no timeout anywhere underneath to end it.

Found 2026-08-11 by
[`../agent-reports/2026-08-11-when-the-lan-goes-down.md`](../agent-reports/2026-08-11-when-the-lan-goes-down.md)
§5.1 — by reading. **Closed for `Chores/Board` on 2026-08-11, and confirmed by running the outage in
a real browser** rather than by reasoning about it. Twenty-four other screens carry the same
mechanism and are open; see *What is still open*.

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

## What is still open

**Twenty-two other screens read `isPerforming` and none has a deadline.** Counted by
`grep -rn 'isPerforming'` over `Source/Varde` excluding `for_*`: **38 hits across 25 files before
this change, 50 across 28 after.** Of the 28, three are the new machinery, one is the fixed board,
one is `Chores/Ceiling/weeklyCeilingState.ts` (a state module, not a screen) and one is
`MemberPresentationContext.tsx` (a provider — see *A change that was not made*). The remaining
**22 are screens**. The pattern is proven to match: it found the board's own consumers while they
were still broken.

Three shapes, and only the first is as bad as the board was:

| Shape | Screens | What an outage does |
|---|---|---|
| **Whole-page early return** gated on `isPerforming` | `Calendar/Week/CalendarWeekPage.tsx:94`, `Calendar/Agenda/AgendaPage.tsx:78`, `Routines/Today/RoutineTodayPage.tsx:172`, `Calendar/Events/Detail/EventDetailPage.tsx:97`, `Planning/Lists/Detail/ListDetailPage.tsx:201`–`210` | a permanent loading screen with no error and no way out — the board's defect, unfixed |
| **`isLoading` passed to a view** | `Progression/Profile/FamilyPage.tsx`, `Household/Members/HouseholdPage.tsx`, `Rewards/Catalog/RewardsPage.tsx`, `Rewards/Queue/PayoutQueuePage.tsx`, `Notifications/Inbox/InboxPage.tsx`, `Notifications/Preferences/NotificationSettingsPage.tsx`, `Chores/Catalog/ChoresPage.tsx`, `Kitchen/Planner/MealPlannerPage.tsx`, `Kitchen/Calendar/MealWeekPage.tsx`, `Kitchen/Usually/UsuallyPage.tsx`, `Planning/Tasks/Board/TaskBoardPage.tsx`, `Planning/Lists/Detail/ListsPage.tsx`, `ParentHomePage.tsx` | a panel that spins for ever inside working chrome. Less trapping, equally permanent |
| **`isPerforming` guarding an empty state** | `Household/Periods/Register/PeriodsPanel.tsx:104`–`108`, `Rewards/Showcase/ShowcasePage.tsx:89`, `Household/Members/Listing/MemberPicker.tsx:197`, `Chores/Ceiling/WeeklyCeilingNote.tsx` | never falsely empty — the guard is the right way round — but stalls on the spinner instead |

⚠️ **`Routines/Today/RoutineTodayPage.tsx` is the one to do next.** It is the morning routine, it is
under `/house/*` and therefore a screen [D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)
makes a seven-year-old a first-class reader of, and its gate is the whole-page shape. Its own comment
already reasons about first-fetch versus refetch and is right about everything except that the first
fetch may never end.

Each is now a small change: `const reach = useQueryReach(<the screen's own waiting expression>)`,
then draw `<NoAnswerNotice onTryAgain={…} />` and stop claiming an empty result. The words exist in
both languages already (`common.noAnswer`).

**The other two open items from the research are separate records and were not started here:**

- **§10.3 — the observable screens die at ~15 minutes and look identical.** SSE, one shared hub, one
  shared reconnect counter, 100 attempts with a 10 s ceiling, abandonment announced by a
  `console.log`. `<Arc>` accepts an `observableQueryDiagnostics` prop carrying `isConnected` and
  nothing in `Source/Varde` subscribes. **Untouched by this change** — `useQueryReach` watches
  one-shot queries, and an observable that has delivered once and gone stale is not "still
  performing".
- **§10.1 — a refused command and an outage are the same four words on the board.** Deliberately out
  of scope: that is a *command* result, it already flows through `commandProblems`, and reclassifying
  it here would be re-implementing a server rule in the browser. ⚠️ It has a visible consequence
  today: a tap into a dropped LAN does **not** raise the no-answer notice, because a failed
  `Complete` never reaches the refresh that would set `isPerforming`. She gets «Det gikk ikke. Prøv en
  gang til.» and nothing about the house.

## A change that was not made, and the exact patch if the owner wants it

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

## What is not verified

- **No screen other than the board was run**, fixed or unfixed. The table of twenty-four is a grep
  with a proven pattern and a reading of five gates; it is not twenty-four observations.
- **The 8-second deadline is a judgement, not a measurement.** Nobody has timed a real one-shot query
  on the household's actual LAN under load, so whether 8 s ever cries wolf on the real wall tablet is
  unknown. It is a constant in one place.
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
