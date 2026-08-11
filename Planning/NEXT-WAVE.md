# The next wave — scoped, sequenced, not started

The brief outlives the agent that was going to do it. This file is rewritten each time a wave lands;
it is never a log of what happened, which is [`SESSION_HANDOVER.md`](SESSION_HANDOVER.md)'s job.

Every agent brief here needs the same preamble: the traps in
[`../.ai/rules/general.md`](../.ai/rules/general.md) — the machine section especially — the
invariants in [`../.ai/rules/slice.md`](../.ai/rules/slice.md), and **`isolation: "worktree"` for
anything that builds**, with the `.globalconfig` correction, or the warning gate measures nothing.

⚠️ **Open every brief with a version check.** Agent worktrees are cut from a commit ~185 behind
`main`, silently: clean `git status`, correct branch name, and every path in the brief missing. Four
agents hit it in one batch, and one of them nearly concluded its *task* was wrong rather than its
tree. The fix from inside is `git merge --ff-only main`.

⚠️ **Never start the app with bare `dotnet run`.** Use `./scripts/dev.sh up` then
`./scripts/dev.sh run`. The defaults reach another project's Chronicle on this machine and the app
reports itself healthy while doing it.

---

## The ordering principle

**Design before code, and the design is written down.** Phase 0 in `general.md` is not paperwork: name
the Module, Feature, Slice and slice type, decide what the *fact* is and whose stream it lands on,
and say what you are deliberately **not** modelling. Most of this project's expensive mistakes were
model mistakes wearing an implementation costume, and the deliberate absences are the load-bearing
half of the domain.

Everything below is ordered by *what unblocks the most other work*, not by size.

---

## In flight right now

Do not start any of these; take a brief from the next section instead.

### Wave three, dispatched 2026-08-11 off `70df063` — eleven agents

⚠️ **Landing a wave updates the ledger and not the brief. This section is the brief.** Written as the
wave ran rather than after it, because that is the failure §1 records twice in one day.

| | What | State |
|---|---|---|
| A | Drove the six `/parent/*` screens **nobody had ever opened**, Norwegian, three viewports, two themes, as Administrator *and* Parent | ✅ merged — [report](agent-reports/2026-08-11-the-parent-screens-nobody-has-opened.md) |
| B | Drove the child's three screens and the household shell, same matrix, as Emily | ✅ merged — [report](agent-reports/2026-08-11-the-child-and-household-screens-nobody-has-opened.md) |
| C | **D19's unbuilt half — the reader's voice.** `Components/choreUtterance.ts`, `speech.ts`, `useSpeech.ts`, a speaker on `CardWithAnswers`, and a structural gate that fails the build if a second module composes the sentence | ✅ merged |
| D | **The refusal is now one thing** — the `Notifications` four moved from 500-and-an-English-constant to a localized 400 | ✅ merged |
| E | **The first backup restore this project has ever run** | ✅ merged — [report](agent-reports/2026-08-11-the-restore-run-for-the-first-time.md) |
| F | Research: what the app owes a child who stops using it. **Recommends building nothing**, and earned it | ✅ merged — [report](agent-reports/2026-08-11-what-the-app-owes-a-child-who-stops.md) |
| G | Phase 0 design for the owner's theming request | ✅ merged — [`design/THEMES.md`](design/THEMES.md) |
| H | Six screens moved off `Progression/Profile.Everyone` onto `AllMembers` | ✅ merged; **browser verification still outstanding** |
| I | The wall-tablet board, which shows a child no whole card | ⏳ running |
| J | The reconnect that signs the household out permanently | ⏳ running |
| K | Building the `Look` axis from G's design | ⏳ running |

### What this wave found that no gate could see

Every one of these came from **running the app**, and none was visible to any of the seven gates.

| | Finding |
|---|---|
| 🔴 | **A Chronicle reconnect signs the household out and never recovers.** `/me` lets an `RpcException` escape → 500; the client collapses every non-2xx to `undefined`; that reads as `'anonymous'`. Measured **still signed out 20 s after the outage lifted, with no retry ever reaching the server** — the effect has `[]` deps. ⚠️ And the picker then reads **«Ingen bor her ennå»**, *the sentence this corpus flags as the wrong-database symptom*, produced by something else entirely |
| 🔴 | **The deployment stack cannot start Chronicle at all.** The image exits on boot — *"No TLS certificate is configured"* — and **crash-loops while `docker compose ps` reports `running`**, because it has no healthcheck. ⚠️ This disproves `deploy/README.md`'s own top suspect: it named the client connection string, and the client never gets the chance |
| 🔴 | **The wall tablet is unusable for the child it was designed for.** At 1024×600, chrome takes **475 px of 600 — 79%** — and the card region collapses to **110 px holding 2465 px**. Zero whole cards; *Premier* and *Jeg er ferdig* entirely below the fold. ⚠️ `BoardView.tsx:413–428` concludes 1280×800 is "unchanged", which is true of *whether the floor binds* and false of *whether a child can use the screen* |
| 🟠 | **The first backup on every fresh stack failed** — the one dump whose purpose is to prove the path works. `backup` waited on mongo *healthy*, which answers before `rs.initiate()`, so `--oplog` had no oplog. Then it slept 24 hours. Fixed, and **verified by mutation** |
| 🟠 | **Every Notifications 500 leaked an `exceptionStackTrace`**, and all four sent `Content-Language: nb-NO` while answering in English — the response *advertised* the household's language and delivered the other one |
| 🟠 | **Four of six parent screens spin for ever when a query dies**; `/parent/home` and `/parent/tasks` show a retry, which is the positive control proving it is a gap rather than a platform limit |
| 🟠 | **A restored store pays a child three times for one chore**, for about a minute — see [`backlog/DUPLICATE-COMPLETION-LIVE.md`](backlog/DUPLICATE-COMPLETION-LIVE.md), reopened |
| 🟡 | `/parent/household` renders member colours as **hardcoded English** on a `nb-NO` screen, and the hash **collides** — Mamma and Emily both read `Grass`. Settled by two-direction mutation: the lint gate *can* catch the JSX-literal form and is structurally blind to the shipping one |
| 🟡 | `Toggle.tsx:65` truncates its label unconditionally; `ShowcasePage.tsx:257` overflows so a child reads **«Sparemå»** in light and the full word in dark; `/progress` has **no outage handling at all** |

### What the wave taught about the corpus itself

- ⚠️ **Two roadmap rows in §"three open items" had decayed, and one had decayed before it was
  written.** Both were settled by opening the record they cited and reading its **first line**.
- ⚠️ **`Upkeep` was missing from the module roster** — 30 `.cs` files, five slices — and the roster
  had been corrected *that same day* for three other omissions. **A roster corrected once is not a
  roster verified.**
- ⚠️ **`WeeklyCeilingNote.tsx` has never existed** and was named as shipped in two documents, having
  survived a pass auditing one of them.
- ⚠️ **`rtk` mangles git hashes**, on the one command every brief opens with. And **two briefs this
  wave named commits that have never existed**, written from memory — both caught by the agents.
- ⚠️ **The probe list in `general.md` was wrong twice, in opposite directions.** It now names no
  expected rule at all.
- ⚠️ **`/health/ready` has been read as a correctness signal three separate times.**
- ⛔ **At most one Varde stack runs on this machine at a time** — ruled by the owner after this wave
  brought four up at once. Port isolation makes concurrency *possible*, which is the trap.

### Wave two, dispatched 2026-08-11 off `53b2be3` — all five in worktrees, disjoint file lists

| | What | Files it holds |
|---|---|---|
| F | ✅ **landed** — the sensory preferences: `Celebration`, `Motion`, `Palette` shipped with a consumer each; `TimeDisplay` deliberately has no control and **cannot have one** — `AnchorWithClock` wants a clock time beside an anchor and no such time exists in the model, which `Routines/Anchor.cs` forbids adding | merged `09fdea8` |
| G | ✅ **landed** — `BoardCap` and `Steps`; `BoardOrder` deliberately not built (`Mine` means an order she arranged, and there is no arrangement event — a control would be this defect one layer deeper); `ShowComingSoon` **never existed** | merged |
| H | ✅ **landed** — `Chores/Amend` (§1.3) and the minutes calculator (§1.4) | merged |
| I | ✅ **landed** — the weekly board ceiling (§1.5), with the member multiplier | merged |
| J | ✅ **landed** — research: what a second child does to every screen | [`agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md`](agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md) |
| K | ✅ **landed** — the reachability audit, re-run from scratch at `c92b4e0` | [`backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md`](backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md) |
| L | ✅ **landed** — §1.0 and all five role/route mismatches, merged `569eba4`. Two of the five turned out to be **command-right, route-wrong with the Kitchen pattern already implemented** — `NotificationSettingsPage` already gated quiet hours, `TaskBoardPage` already gated Drop and Reassign; only the door was wrong | |
| M | ✅ **landed** — research: what breaks when she is ten | [`agent-reports/2026-08-11-what-breaks-when-she-is-ten.md`](agent-reports/2026-08-11-what-breaks-when-she-is-ten.md) |
| N | ✅ **landed** — research: when the LAN goes down | [`agent-reports/2026-08-11-when-the-lan-goes-down.md`](agent-reports/2026-08-11-when-the-lan-goes-down.md) |

### What driving the product found, that no gate could

A pass ran the app as **Emily**, in **Norwegian**, at kiosk and phone, light and dark — the first time
any of those was checked together. ⚠️ **Norwegian is the app's true default** (`resolveLocale()` falls
through to `'no'`); headless Chrome reports `en-US`, which is why every previous run was English and
why nobody had seen these.

**All four are closed.** What each turned out to be, since three of the four were not quite what the
finding said:

| | What it was, and what it actually turned out to be |
|---|---|
| ✅ 4 | **The greeting collapsed to «He» at 390 px** — a 46.3 px box for 165 px of text. ⚠️ Fixed **not** by the finder's mutation: dropping `min-w-0 truncate` leaves the wrap point *incidental*, because `flex-wrap` decides **that** it breaks and never **where**, so with four loose children the answer depended on the name's length and on whether the flame and coins happened to be drawn. Grouped into two flex items instead, so there is exactly one wrap point **for every name** |
| ✅ 5 | **The ceiling went stale on the screen the edit is made on** — measured at 504 ms for the row against 15 s of a wrong note. Fixed by moving the read up to where the catalogue's push already lives, keyed on its data **wholesale rather than on a digest** of the terms the arithmetic consumes: a digest is a second list obliged to agree with the server forever, and the day it drifted the symptom would be this defect again, silently |
| ✅ 6 | **The condition was the defect — not the default and not a breakpoint**, and both alternatives were ruled out with evidence. It asked *"is this the wall tablet?"* where the argument behind card layout is about **narrowness**: it named the surface it had been measured on rather than the property it cared about. `/parent/rewards` carried it byte-identically and was broken at phone width; `grep '<table'` returns exactly three files, so the class is now bounded rather than sampled |
| ✅ 7 | **Four failing pairs, not three** — dark low-stimulus is **3.86** and was missing from the finding. The caption's background is always the badge's own `--home-level-fill`, never the page, **so those four are the whole matrix**, which is what makes the correction complete rather than one more reading. Fixed by dropping the opacity: 16 px counts as large text only at 18.66 px *when bold*, and it is semibold, so raising the type step would need 24 px |

⚠️ **And my own diagnosis of the kiosk board was half wrong.** The figure was right — 3199 px against
an 800 px viewport — but **nothing was ever clipped**. The card region was 2504 px holding 2504 px of
cards and never scrolled once; the failure was the **reward half** — level, money, the XP bar —
scrolling away together with the work. A `max-height` measures almost right and is wrong by *exactly*
the door's 130 px, because the door is a sibling.

Bounding it then exposed arithmetic the document scroll had been hiding: **635 fixed pixels of 800**,
leaving a 165 px work window against a 350 px entry. 60 px were reclaimed from files that change
owns; the residual is written out as a **budget** rather than taken from somewhere it does not belong.
⚠️ Two failures the fix itself introduced were found by measuring and closed — `overflow-hidden`
clipped the controls at 1024×600 once the box could no longer grow, and `flex-1` with nothing left
resolved to **0**, hiding every chore permanently.

**What the same pass confirmed is right**, so nobody re-checks it: the low-stimulus palette reaches
every pixel — **12 paints at chroma ≥ 0.11 with it off, 0 with it on** — and its contrast argument
holds, with worst readings moving ±0.2 against standard **in both directions**. Save on the amend
dialog works end to end, including the `Guid.parse` round-trip nobody had ever exercised. The
`nothing` line renders. And a **latent** one: under `data-palette=lowStimulus` the PrimeReact bridge
variables do not follow the palette, because `useTheme.ts` points them at raw tokens — but nothing
paints from them on today's screens, so it bites the first time a raw Cratis or PrimeReact widget
slot is used.

### The three open items this wave created, in priority order

| | What | Why it is here |
|---|---|---|
| ⚠️ 1 | **A failed one-shot query never stops loading.** `@cratis/arc.react`'s executor swallows the rejection — `catch { // Ignore }` — so `setResult` is never called and the hook keeps `QueryResultWithState.initial`: `isSuccess: true`, `hasExceptions: false`, **`isPerforming: true`**, permanently. The `finally` notifies the *scope*, not the result | `BoardPage` gates a **child's board** on exactly those flags, and its author wrote a guard against this — *"a board that never arrives is not recoverable."* The escape hatch `!shapeIsLoading` works for a query that came back **refused** and is closed for one that **never came back**. A flaky access point gives a seven-year-old a spinner that never ends and no error, ever. **Exactly one screen in the app reads a query's error state; about twenty read `isPerforming`** |
| 2 | **The kiosk board overflows its own no-scroll promise.** Measured A/B at 1280×800: **3069 px against a 713 px viewport** *before* the new door, which adds 130 px | `PageShell variant='kiosk'` promises no scrolling and has not been keeping it. Pre-existing, belongs to `Chores/Board`, and it is the wall tablet — the surface the product actually runs on |
| 3 | ~~**`ListDetailPage.tsx:195,233` use `navigate('..')`**~~ ✅ **Already closed when this row was written.** See below | Same family as the relative-`<Navigate>` defect fixed in `HouseShell` this wave, and as the one that once walked a URL into hundreds of segments. Was recorded as suspected, **not verified** — and the verification cost forty seconds |

⚠️ **Two of these three rows had decayed before anyone read them, and row 3 had decayed before it was
written.** Checked 2026-08-11, immediately after this section was cited in a dispatch brief:

- **Row 3 is closed and was closed when the row was authored.**
  [`backlog/DEFECT-PLATFORM-relative-navigation-resolves-against-the-route-tree.md`](backlog/DEFECT-PLATFORM-relative-navigation-resolves-against-the-route-tree.md)
  opens with *"✅ Third bite found, confirmed in a browser and fixed 2026-08-11"*, and names this exact
  file and these exact two lines as **bite three**. `ListDetailPage.tsx:39` carries the epitaph in the
  code: *"⚠ Both exits **used to be** `navigate('..')`"*; both now go through `houseReturnFrom`. The
  row's own honesty — *"suspected, not verified"* — is what makes it instructive rather than merely
  stale: **an unverified row is an invitation to spend an agent's budget re-finding a fix that is
  already in the tree**, and it reads as work because it is labelled as work.
- **Row 1 is four passes closed, not open.**
  [`backlog/DEFECT-PLATFORM-a-failed-query-never-stops-loading.md`](backlog/DEFECT-PLATFORM-a-failed-query-never-stops-loading.md)
  records passes closing the board, the provider and seven screens, the sign-in screen and seven more,
  and a fourth pass; `useQueryReach.ts` exists and **25 files import it**. **All five whole-page stalls
  are closed** — including `BoardPage`, the child's board this row is entirely about. The row's
  headline is therefore no longer true of the screen it cites.
  ⚠️ **What is genuinely still open is narrower and is written down there, not here**: the two milder
  shapes — `isLoading` passed to a view (`Progression/Profile/FamilyPage.tsx`,
  `Household/Members/HouseholdPage.tsx`, `Rewards/Queue/PayoutQueuePage.tsx`,
  `Kitchen/Usually/UsuallyPage.tsx`, `ParentHomePage.tsx`) and `isPerforming` guarding an empty state
  (`Household/Periods/Register/PeriodsPanel.tsx`). An outage there spins a panel for ever inside
  working chrome rather than trapping the whole screen. ⚠️ And that record's own table names
  `Chores/Ceiling/WeeklyCeilingNote.tsx`, **which does not exist** — a filename that had never been
  checked against the tree, in the same table.
- **Row 2 is not re-verified here.** It is being measured in a browser this wave rather than argued
  about, which is the only way this project has ever settled a layout claim.

**The lesson is the one §1 already learned and this section did not inherit**: *a roadmap entry is a
claim about the code, and it decays like any other.* Rows 1 and 3 were both discharged by work
recorded in `backlog/` — the backlog was updated and the brief was not, which is exactly the failure
§1 names. ⚠️ **Both were settled by opening the cited record and reading its first line.** Follow the
citation before dispatching from a row, especially into this project's own backlog: a claim with a
reference attached reads as one somebody else already checked.

⚠️ **F and G split one defect record between them, and the split is the risky part.** The rule the
record exists to enforce is *control and consumer in the same change*; two agents each honouring it
for their own four dimensions satisfies it only if **both** land. If one fails, the other's switches
must not ship alone.

Earlier waves — ⚠️ **this table said "status not re-verified since dispatch" and all four had
landed.** Re-verified 2026-08-11 by `ls` on the slice folder and callers by import path. Kept rather
than deleted, because four-for-four is a stronger statement about this file than any one row is: a
section headed *not re-verified* is a section that will be read as *not done*, and the honest label
was doing the opposite of its job.

| | What | Settled by |
|---|---|---|
| A | ✅ **landed** — the parent home. `ParentHomePage.tsx`, `ParentHomeView.tsx`, `parentHomeState.ts`, `for_parentHomeState/`, mounted at `parentPaths.home` in `AppShell.tsx:320`, and it carries D15's inbox badge — `AppShell.tsx:262` reads `CountForMember` **once** and hands it to both the badge and the home, which is the two-consumers trap in [`../.ai/rules/react.md`](../.ai/rules/react.md) being avoided on purpose | the slice folder, then the route |
| B | ✅ **landed** — draft persistence. `Components/formDrafts.ts` (pure), `useFormDraft.ts`, `DraftNotice.tsx`, `CommandForm/CommandDraftNotice.tsx`, four `for_formDrafts/when_*` folders and `for_useFormDraft/`; consumed by `AddMemberDialog.tsx:64` and `DefineChoreDialog.tsx` | `ls`, then callers by import path |
| C | ✅ **landed** — `Kitchen/Tonight`. `Tonight.cs:56` `WhatMakesItself`, all three roles, reading the registry and the diary through a separate `Shortlisting` class **for the authorization reason** `Kitchen/Calendar` measured. Reachable: `MealWeekPage.tsx:239` draws `<TonightPanel/>` under the page header | grep for the query, then by import path |
| E | ✅ **landed** — household periods. `Declare`, `Withdraw`, `Register` (a **reducer** — see the slice.md correction) and a fourth slice `Today` the design doc does not list; `DeclarePeriodSheet.tsx`, `PeriodsPanel.tsx`, `PeriodBanner.tsx`, and specs for whether a period empties the day, whether *etter skolen* happens at all, and what the chore board and the routine screen say | the folder tree |

**The rule E turned on**, and the one to check hardest now that it has landed: **an absence must be
structural, not remembered.** No period may produce a catch-up list, because that is a debt ledger
with a holiday as its excuse. [`design/PERIODS.md`](design/PERIODS.md) §"The model" still names three
slices; `Household/Periods/Today` is a fourth.

⛔ **A sixth was started and stopped: ukelønn.** Refused by the owner —
[`backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md`](backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md).
⚠️ It has a standing invitation in D2's own Scope and is ranked **first of five** in the ideation
report, so an agent reading either will propose it again. Read the refusal before doing so: the
short form is that every other number in Varde records **an act**, and an accrual records the
passage of time.

---

## 1. Next, and nothing blocks any of it

⚠️ **This section has now been wrong about shipped work twice in one day, and the second time was
worse than the first.**

The first pass found three entries stale — recorded in §1b rather than deleted, because the lesson is
about this file: *a roadmap entry is a claim about the code, and it decays like any other.* All three
were settled in under a minute by looking, and one had been re-verified "by import path" the previous
day, against a screen that had imported both commands all along.

The second pass found **every remaining row in this section already built** — 1.3, 1.4 and 1.5 — and
they were sitting **twelve rows below the in-flight table that says so**: *"H ✅ landed — `Chores/Amend`
(§1.3) and the minutes calculator (§1.4)"*, *"I ✅ landed — the weekly board ceiling (§1.5)"*. The rows
have been marked in place. Nothing here needed grepping; the file already contained its own
contradiction, in a document whose stated purpose is to let an agent answer in a single read.

**So the failure is not that the roadmap decays — it is that landing a wave updates the ledger and
not the brief.** A wave is not landed until the row it discharges says so. Check §1 against the tree
before dispatching from it, and check it against the in-flight table first, which is cheaper.

| | What | Why here |
|---|---|---|
| 1.0 | ✅ **landed.** A child could reach three screens while the server opened twelve to her — the calendar, the meal week, the lists, the routines and **her own inbox**, all documented as hers in six locale files. The door is now on all three of her screens, and the household shell has an exit it never had | ⚠️ **The brief for this was wrong in a way worth keeping.** It called `AppShell.tsx` *"the shell a child actually gets"*, reasoning from the true observation that it only ever navigates to `parentPathTo(…)`. That is true **because `AppShell` is the *parent* shell** — `resolveAccess` refuses a child outright — and a child's three screens are drawn directly by `.frontend/App.tsx`. The correct observation, the wrong owner. The agent found it because nothing in its assigned files rendered on any surface a child stands on, which is the kind of contradiction a disjoint file list surfaces and a solo pass does not |
| 1.3 | ✅ **landed** — `Chores/Amend` (`Amend.cs`, `AmendChoreDialog.tsx`, `amendChoreState.ts`, `when_amending_a_chore/`, and projection specs under `for_ChoreDefinition/` and `for_MemberStanding/`). The brief read: **Authoring is one-way.** `Define`, `Complete`, `Decline`, `Describe`, `Retire` — no edit, reprice, rename or duplicate, so changing a price means retire-and-redefine and a fresh `ChoreId` | Parent effort is *"the single biggest killer of apps in this category"*, and D1 made the parent author the ladder by hand. This is where that cost lands. ⚠️ The load-bearing constraint is that `ChoreCompleted` copies title, kind, reward and level **as they stood that day** — an amendment must not be able to reach a past completion, and that needs a spec, not an argument |
| 1.4 | ✅ **landed** — `Chores/Define/defineChoreState.ts`, specced under `for_defineChoreState/when_suggesting_what_a_chore_is_worth/`, consumed by `DefineChoreDialog.tsx`. Not stored, as required. The brief read: **Estimated minutes as the default price of a chore** — a calculator in the form, **not a stored field** | D1's own stated cost, never addressed: a parent adjudicating *"what is emptying the dishwasher worth?"* every time. ⚠️ Do **not** store it: a stored estimate is one caller away from *"this should have taken ten minutes"*, and §4.12 warns that *"easy"* becomes an evaluation of the person the moment they find it hard. It must never reach a child's card |
| 1.5 | ✅ **landed** — `Chores/Ceiling` (`Ceiling.cs`, `Ceiling.ts`, `WeeklyCeilingView.tsx`, `weeklyCeilingState.ts`, `index.ts`, `for_WeeklyCeiling/` and `for_weeklyCeilingState/`), consumed at `Chores/Catalog/ChoresView.tsx:466`, with the member multiplier of §1c. ⚠️ **This row named a sixth file, `WeeklyCeilingNote.tsx`, which has never existed** — corrected 2026-08-11 by `find` on the slice folder. `Ceiling.ts` and `index.ts` were the two real files it was standing in for. The same phantom is named in [`backlog/DEFECT-PLATFORM-a-failed-query-never-stops-loading.md`](backlog/DEFECT-PLATFORM-a-failed-query-never-stops-loading.md)'s still-open table, where it survived a pass that was *auditing that very table* — so **a filename invented once propagates into every document that cites the work**, and each copy reads as corroboration. Listing a slice's files is worth doing only if the list came from the filesystem. The brief read: **Nothing totals what the published board can pay in a week** | The missing instrument for D1's bound — the ladder is safe *because* the weekly spend is the sum of jobs a parent actually published, and nobody can see that sum. ⚠️ It is a **ceiling, not a budget**: a budget has an overspend, an overspend has a culprit, and the culprit is a child who did too many chores. ⚠️ And the per-chore term is **not** `reward × scheduledDays` — see §1c |

### 1c. ⚠️ The weekly ceiling is wrong the day there are two children

`ChoreDefinition` carries `IsSharedWork`, and `Chores/Complete/Complete.cs:188` gates the
already-done-by-another rule on it. For the **default** case — `IsSharedWork: false` — a sibling's
completion blocks nobody and **both members are paid in full**. So the per-chore weekly term is
`reward × scheduledDays × the number of members it is on the board for`, and only shared work is
`reward × scheduledDays`.

The matched spec pair `and_a_sibling_already_did_this_ordinary_chore_today.cs` /
`…_shared_chore_today.cs` is byte-for-byte identical but for the flag, and the ordinary one's header
comment names the failure exactly: *"a household of two children paid half what it earned."*

⚠️ **Why this is worse than an arithmetic slip.** A ceiling that understates the maximum, silently,
is worse than no ceiling: it is a number a parent trusts while authoring, and it fails in the
direction of *"you can afford more than you can"* — the one direction a bound must never be wrong in.

⚠️ **The multiplier counts every member, not every child** — and the correction to that is worth more
than the original finding. This file first said the seeded household hides the bug because it holds
one child, so *"the two formulas are numerically identical in every browser check this project has
ever done."* **That was wrong**, and the agent building the slice said so with a measurement:
**parents do chores** — it is what makes it a family board, `Complete` names all three roles, and an
adult tapping one card would exceed a children-only bound. So the three-member seed does exercise
multipliers of 2 and 3. Measured: dropping the `IsSharedWork` handling moves the seeded figures from
**160/250 to 125/180**, which a browser check *would* have caught.

The error is instructive rather than embarrassing: it is the same shape as the six false claims in
[`SESSION_HANDOVER.md`](SESSION_HANDOVER.md) §2d — **plausible, specific, and reasoned from a
document that was correct about a different case.** "The primary user is seven" is true and
everywhere in the corpus, and it quietly recruited "child" as the unit of a rule whose actual unit is
"member". A correction arriving from the agent holding the code, against the coordinator who sent the
brief, is the behaviour this project wants.

Found by [`agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md`](agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md),
sent to the agent mid-build, and corrected back by it. **Shipped** in `Chores/Ceiling`.

⚠️ **The figures above are not constants and must not be quoted as a regression test.** A later pass
drove the real app and read **125/250**, not the 160/250 recorded here — because the multiplier
depends on where each member stands on the ladder, and the earlier reading was taken when a second
member had reached level 2 while Pappa sits at 35 experience. Both readings are correct about
different households. **The multiplier itself is live-verified**: predicting 237/292 from `TakersFor`
before saving an amendment produced exactly 237/292, where the un-multiplied arithmetic gives
139/194.

## 1b. Landed, and this file said otherwise

| Was listed as | What is actually true | How it was settled |
|---|---|---|
| `Chores/Describe` not built | Built in full — `Describe.cs`, `DescribeChoreDialog.tsx`, `describeChoreState.ts`, specs, **and the rationale field**, whose `<remarks>` argue why it belongs on `Describe` rather than `Define`. Reachable: `Chores/Catalog/ChoresPage.tsx:10` | `ls` on the slice folder, then callers by import path |
| `Calendar/Events/Reschedule` and `Recur` have no caller | Both sheets are imported and rendered by `Calendar/Events/Detail/EventDetailPage.tsx:12-13`, and both render at lines 136 and 144 | Grep by **import path**, which is the method the stale entry itself prescribed |
| `RewardSettled` carries no settlement kind | `Source/Varde/Rewards/SettlementKind.cs` exists; `RewardSettled(RewardAmount, SettlementKind, MemberId)`; specs cover cash, savings and *nobody said how*; it reaches the browser through `payoutQueueState.ts` and `Notifications/Inbox/inboxState.ts` | Grep for the type across `.cs` and `.tsx` |

⚠️ **The `Reschedule`/`Recur` entry is the instructive one.** It carried a date and a method — *"verified
by import path on 2026-08-10"* — and the method it named was the one that disproves it. A verification
note is only worth what re-running it costs, and this one cost twenty seconds.

---

## 2. Decided 2026-08-11 — these are rulings, not questions

Every one of these was parked as *"waiting on the owner"* and has now been settled. They are recorded
here with their reasoning so the next pass implements them rather than re-opening them. **The largest
of them has its own record:** [`Decisions/DECIDED-D18-helping-is-not-monitoring.md`](Decisions/DECIDED-D18-helping-is-not-monitoring.md).

| | Ruling |
|---|---|
| 2.1 | ✅ **Shipped.** The week grid is gone; a count-capped list of twelve replaces it, bounded by a **count and never a window**, so a quiet week does not shorten the list — it reaches further back. The structural argument held up: *a fixed frame with variable fill renders a quiet week as drawn emptiness*, and seven boxes with three filled is a 4/7 score whatever it is called. ⚠️ **But my illustrative sentence — «Du vasket bilen på tirsdag» — was wrong, and the agent building it declined the date.** Twelve rows each carrying its weekday **is** a streak-like run: it is the set of distinct days she was active, which is `MemberCompletionLog.StreakOn` with the arithmetic moved into a `.tsx` and handed to a member who may have switched the streak off — **on the screen where she switched it off.** `Tally.For` already refuses to *compute* a streak nobody asked for; shipping the days would undo that at the payload level. **The constraint and the illustration disagreed and it took the constraint**, which is the right instinct: an example is a convenience, a rule is the decision. `DoneEntry` carries no date at all, so a heat map, a per-day count and a personal best are **unrepresentable rather than forbidden**. (Nor a conjugated verb: chore titles are infinitives a parent types freely, and «Vaske bilen» → «Du vasket bilen» needs a Norwegian conjugation table over arbitrary text.) |
| 2.2 | **Her tile shows her name and her avatar, and nothing else.** Not *Turned off* — that broadcasts a private choice to the whole household on an always-on screen, which is worse than showing the level she declined. No placeholder, no empty slot where progress would be. ⚠️ **The absence must be structural rather than announced**, which is the same rule household periods are held to |
| 2.3 | **No.** The signed-out ambient screen shows the clock, the date, the household's faces and what is for dinner. Per-member progress requires a session, and `Profile.Everyone` stays `[Roles(…)]`. The wall tablet stands in a kitchen that visitors walk through, and a child's earnings are not for guests — and the safe default costs nothing here, because the ambient screen's job is to be glanceable, not personal |
| 2.5 | **§6.13 wins; §4.18 and §3.8 are the ones to correct.** A completion number *"kept on the parent's view"* **is** the compliance score §6.13 bans by name — the two sections describe the same artefact and disagree only about who is looking at it, and D3 does not turn on the audience. The allowed shape stays the one already carved out: a line in the **chore catalogue**, about the **chore** — «Denne har stått på tavla i fire uker uten å bli gjort.» ⚠️ Correcting a 1,910-line design document against itself is its own task; **the corpus rule is settled even though the file is not yet edited** |
| 2.6 | **`ShowMoneyWaiting` does not reach the parent's household overview** — her preference governs her own screens only. The number is a **debt the parent owes her**, and hiding a debt from the person who has to pay it serves forgetting, not the child. That is the line between this and `ShowsLevels`/`ShowsStreak`, which govern *the game*. ⚠️ **This ruling names two readers and there are three.** It reasons about *her* and about *the payer*, and the argument genuinely transfers to neither of the others: **a sibling** has no debt to settle and no game to be told about, and **a guest standing in the kitchen** was ruled out separately by §2.3 only for the *ambient* screen. Found 2026-08-11 by an agent measuring what a **child's** browser actually received: `GET /api/progression/profile/everyone` as Emily returned **all three members' complete profiles**, including `Pappa — owed: 20`. Six screens under `/house/*` were pulling that payload **to render a name**, which `Progression/Profile.cs`'s own remarks argue against by name — *"the hidden numbers are not merely hidden, they are not sent… it is in the browser's memory on a shared kitchen tablet either way."* The six were moved to `Household/Members/Listing.AllMembers`, which carries a name, a picture and a role and nothing else. **The wire is fixed; the ruling is still two-reader and the sibling case is still unruled** — a preference framed around who *should see* a number leaves out everyone who merely *receives* it |
| 2.7 | **`Rewards/Showcase` keeps showing the balance**, and that is not an inconsistency with 2.6. An ambient figure on her board is a reminder she did not ask for; the same figure in the shop is the answer to the question she opened the shop to ask. Hiding it there would make the screen unusable |
| 2.8 | ✅ **Shipped.** A member may change their own PIN. `SetPin` being Administrator-only meant a child whose sibling learned her code had to ask an administrator to fix it, which makes the credential's own purpose unserviceable — the PIN exists *"so a sibling cannot claim someone else's chores"*, and a code you cannot change is not that. ⚠️ **This ruling originally named the house `session.Is(memberId) \|\| session.IsParent` shape, and that shape was wrong here — it is a privilege escalation.** `IsParent` is true for **Administrator and Parent alike**, so the disjunction lets a *Parent* rewrite the **Administrator's** code — measured on a running stack as `isSuccess: true`, after which he could sign in as her, which he could not do before. `SetPin`'s own remarks say why it matters: **changing a code is how one member becomes another.** The prose said *"a parent may set a **child's**"* and was right; the shape named beside it was wider than the prose, and **the prose wins.** Three admitted callers now — own; Administrator over anyone (recovering a household nobody can sign in to must be possible); Parent over a **Child only**. Pinned by `and_a_parent_reaches_for_the_administrators`, proved failable by restoring the wide shape. ⚠️ **The lesson generalises: a house idiom is an idiom, not a proof.** `session.Is \|\| session.IsParent` is right in a dozen places because the target is a child's *data*; here the target is a *credential that confers a role*, and the same expression means something else |
| 2.9 | **`Chores/Describe` stays Parent-only.** A chore description is a **shared object** — one child editing it changes it for her siblings — so this is authoring, which D1 puts with the parent. The gap it leaves is real but already answered: `Steps` lets her turn instructions she does not want **off**. Recorded so it is not re-litigated as an oversight |
| 2.10 | **Back from an event returns to the screen it was opened from.** Predictability on a wall tablet beats a single learnable destination when the two conflict, and a child who taps an event on today's agenda and lands on the week grid has been moved somewhere she did not ask to go. Carry the origin; do not infer it from the date |
| 2.11 | **A task's day may be moved.** Today `Planning/Tasks` bands a dated task overdue with a bell chip and **no command carries a `DueDate` except `Add`**, so the only exits are doing it or deleting it. That is a debt ledger with no escape — the exact shape the periods ruling refuses. `Calendar/Events/Reschedule` already exists as the model |
| 2.12 | **Household periods and per-member absence are both real, and they are different concepts.** `design/PERIODS.md` refuses per-member absence while a backlog record proposes `Household/Members/Away`; ⚠️ **the two files reason well and have never cited each other.** A *period* is the household being away — it empties the day for everyone, structurally. A member being *away* empties **her** board. Neither may produce a catch-up list, and neither may require the absent person to declare it |

---

## 2b. Noticed while measuring something else, and worth an answer

⚠️ **The wall tablet's sixteen-hour screen is the member picker, not any signed-in screen.** The
kiosk idle sign-out is 90 seconds, so the surface that is actually on the kitchen wall almost all of
the time is the signed-out one. Observed mid-measurement by an agent staging a connection outage, not
by anyone looking for it.

That is probably *right* — the picker was deliberately turned into a clock, the date and the
household's faces, and `--text-home-hero` at 90 px was minted for exactly that reading. But **nobody
has ever asked the question**, and several decisions were taken as though the ambient screen were a
signed-in one. Three consequences worth checking against it:

- The per-member sensory settings — `Motion`, `Palette`, `Celebration` — **cannot apply**, because
  nobody is signed in. Whatever the tablet wears for sixteen hours is the device default.
- ⚠️ **None of the child's three screens holds an observable query**, and only one screen under
  `/house/*` does. So the live-connection notice built for the stale-screen failure mostly protects
  *parent* screens and the picker — a smaller blast radius than the research implied.
- §2.3 ruled that the ambient screen serves **no** per-member progress. That ruling is unaffected and
  this makes it more important, not less: the screen a visitor sees for sixteen hours is this one.

## 3. Known and deliberately not scheduled

- **The Cratis upgrade** is blocked on a live stack: Chronicle 16.20 fails 420 specs against Arc 21.0
  and 34 against Arc 21.2. Not a code change — a version-matrix problem.
- **A backup has still never been restored.** Everything else in a deployment costs an evening to
  redo; the event store cannot be recovered, and the app's whole proposition is that the record
  accumulates. This is the one item on the whole plan that is unrecoverable if skipped.
- **No calendar client has ever subscribed to the ICS feed.** The guard is verified against a live
  Production run — no key 404, wrong key 404, right key 200 `text/calendar` — but every claim about
  Google and Apple accepting the output is from documentation, not a device.

---

## 4. Refused, on the record

Filed here so the next pass does not re-derive them in good faith.

- **Seasons.** A Season Level going 19 → 1 is a number on a child's screen going down, and D3 is
  *nothing may decrease*. Every mitigation offered has the same *shape* as the streak's, and D11
  already ruled on that shape: restraint cannot fix it, because the problem is structural rather than
  presentational. The three problems seasons were recruited to solve are gone — the treadmill died
  with D1, and the return cost is already zero, because nothing decays, expires or turns red.
- **Any parent-facing view of how a child is doing.** It will be proposed the day the parent home
  exists, in good faith, as *"just so I can keep an eye on things."* A trend creates a baseline, a
  baseline creates a deviation, and a deviation gets used in an argument — and during burnout a chart
  presents lost *capability* as declining *effort*. The one allowed shape is already carved out: a
  line in the **chore catalogue**, about the **chore** — «Denne har stått på tavla i fire uker uten å
  bli gjort.» Never on a member's board, never with a name first, never a count.
- **Notifications through the self-hoster's back door** — ntfy, Gotify, a Home Assistant webhook, a
  Telegram bot, a nightly digest e-mail. ⚠️ **This is the refusal most likely to be routed around**,
  because D15 argues against Web Push *specifically* and none of that machinery applies to
  `curl -d … ntfy.sh/varde`. The reasoning does not depend on the transport: *to a monotropic person
  an interruption is not a nudge, it is the destruction of a state that costs as much to rebuild as
  it cost to enter.* And the asymmetry settles it — the failure mode of pull-only is a parent
  forgetting to look, which a better badge fixes; the failure mode of push is the family muting the
  app, which nothing fixes and which is invisible until the app is already dead.
- **A chore two people do together** is *not* refused, but it is last. Nothing in Varde serves
  relatedness and it is the need a family app is uniquely placed to serve — but a household of three
  has few genuinely shared jobs, and if the card ever shows who ticked and who did not it is a
  compliance surface with a warm name. Cooperative only; never a compete type.
