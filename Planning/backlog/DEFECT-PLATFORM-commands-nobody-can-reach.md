# Commands that exist, work, are specced — and have no way in

🟠 **The shape of failure this project keeps producing.** Not a broken rule; a rule that works
perfectly and that nobody can trigger.

Re-enumerated **2026-08-11** at commit **`c92b4e0`**, from scratch, against every `[Command]` in
`Source/Varde/` with a generated `.ts` proxy — **48 commands** and **55 query methods**. No row was
carried forward from the previous run; every ✅ and ❌ below was established today.

⚠️ **Established by reading and grepping. Nothing here was verified by running the app** — no build,
no `dotnet test`, no `yarn`, no browser. Five agents were building in worktrees off this checkout
while it ran, so this is a snapshot of `c92b4e0` and nothing later. Anything they land afterwards
changes the answer without changing this file.

## How it was run, and how the instrument was proved

By **import path**, never by type name. Two slices are both called `Set`
(`Notifications/Preferences/Set` and `Household/Members/Preferences/Set`), two are called `Complete`,
two `Add`, two `Clear`, two `Retire`, two `Withdraw`, two `Register` and two `Define`. A name search
resolves to whichever it meets first.

Every relative import in every non-generated `.ts`/`.tsx` was resolved to an absolute path and
matched against the proxy files, so an import is counted only when it really points at *that* slice.
Then three questions, in order: is it imported, does it reach `execute()`, and can a person get to
the control.

**The pattern was proved against known-positive cases before any absence was believed:**

| Instrument | Known positive | Result |
|---|---|---|
| Import-path resolver | `Chores/Decline` — closed on 2026-08-10, and confirmed today at `BoardPage.tsx:14` → `BoardView.tsx:446` | found it, and 46 others |
| `grep -rn "Claim/Claim'"` (the absence claim) | the same grep shape against `Decline/Decline'` | finds `BoardPage.tsx:14`; returns nothing for `Claim` |
| `readonly roles: string[] = \[` | `Decline.ts:36` — `['Child', 'Parent', 'Administrator']` | matches both the populated and the empty shape; exactly one empty remains, `Listing.ts:32` |

⚠️ **One of my own patterns was wrong, and the correction is the reason to trust the rest.** My first
reachability pass asked "is this component rendered as JSX somewhere", and reported
`DefineChoreDialog`, `DescribeChoreDialog`, `AddMemberDialog` and `OfferRewardDialog` as rendered by
nothing. All four are reachable: they are opened through `useDialog(...)` and a `show…Dialog(...)`
call, never as a JSX element at the call site. A grep that had not been checked against a positive
would have produced four fabricated defects. `CommandDialog` calls `commandInstance.execute()`
itself (`@cratis/components/dist/esm/CommandDialog/CommandDialog.js:20`), which is why those four
show no `.use()` in their own file either.

## The finding: the household shell has one door, and it is only sometimes there

**Nine screens and twenty commands sit behind `/house/*`, and no control anywhere in the application
navigates a child into it.**

`HouseShell` admits any signed-in member — `resolveHouseAccess` returns `allowed` for every one of
its eight pills (`houseShellState.ts:70-84`). Getting there is another matter. Every in-app
navigation target in the tree:

| From | Control | Goes to |
|---|---|---|
| `BoardPage.tsx:304` | the avatar, top left of the board | `/progress` |
| `BoardPage.tsx:305` | *Premier* | `/rewards` |
| `BoardPage.tsx:306` | *Utbetalinger* — wrapped in `isParent(profile.role)` at `BoardView.tsx:329` | `/parent` |
| `ProfilePage.tsx:80`, `ShowcasePage.tsx:74` | back | `/` |
| `AppShell.tsx:287` | the parent pill row | `/parent/*` only |
| `HouseShell.tsx:262` | the household pill row | `/house/*` only — **and it is inside the shell it opens** |
| `ParentHomePage.tsx:77` | the unread-notices row on `/parent/home` | `/house/inbox` |

That last row is the **only** edge from outside `/house/*` into it. And it is conditional:
`parentHomeState.ts:288` builds the unread row as `unread > 0 ? { … } : undefined`, and
`:299` filters the undefined rows out. **With a clear inbox, the household shell has no entrance from
anywhere in the app.** It is on `/parent/home`, so a child never sees it in any case.

So for a member with `MemberRole.child`, the reachable surface is `/`, `/progress` and `/rewards`.
The calendar, the meal week, the shopping lists, this morning's routine and her own inbox are all
open to her on the server and all unreachable from her tablet.

This contradicts the decision that created the shell.
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md) exists because *"a
ten-year-old writing down her own football training is the shared calendar working, and she cannot do
that from a screen that refuses children by definition"* — `HouseShell.tsx:202-204`. The shell does not
refuse her. Nothing offers her the way in.

⚠️ **Not verified in a browser.** What is established is that no `navigate`, `NavLink`, `Link` or
`href` in `Source/Varde/**/*.tsx` targets `/house` from outside the shell except the conditional row
above. Whether the wall tablet's browser exposes an address bar — which would make the screens
typeable, though not discoverable — is not something a grep can answer.

## Every command, and who can actually tap it

48 commands. **47 reach a control; 1 is a documented deliberate absence; 0 are imported-and-unused.**
The "Reachable by" column is what the routing admits, not what the command's `roles` array allows —
the gap between those two is the next section.

### Chores

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Chores/Complete` | Child, Parent, Admin | `/` the board — *done* on a due chore card, `BoardPage.tsx:201` → `BoardView.tsx:139` | ✅ any member |
| `Chores/Decline` | Child, Parent, Admin | `/` the board — «Ikke i dag» on every card, `BoardPage.tsx:258` → `BoardView.tsx:446`. [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) | ✅ any member |
| `Chores/Define` | Parent, Admin | `/parent/chores` — the *plus* button, `ChoresView.tsx:343` → `DefineChoreDialog` | ✅ Parent+ |
| `Chores/Describe` | Parent, Admin | `/parent/chores` — `DescribeButton`, `ChoresView.tsx:154` → `DescribeChoreDialog` | ✅ Parent+ |
| `Chores/Retire` | Parent, Admin | `/parent/chores` — the retire button on a row, `ChoresView.tsx:292` | ✅ Parent+ |

### Household

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Household/Members/Add` | Admin | `/parent/household` — the *plus* button, `HouseholdView.tsx:67` → `AddMemberDialog` | ✅ Administrator |
| `Household/Members/Preferences/Set` | Child, Parent, Admin | `/progress` — three switches on the member's **own** progress screen, `MemberPreferencesView.tsx:86` | ✅ any member |
| `Household/Members/SetPin` | Admin | `/parent/household` — the sign-in-code button on a member row, `HouseholdView.tsx:167` → `SetPinSheet` | ✅ Administrator |
| `Household/Periods/Declare` | Parent, Admin | `/parent/household` — *plus* on the periods panel, `PeriodsPanel.tsx:91` → `DeclarePeriodSheet` | ⚠️ Administrator only — see below |
| `Household/Periods/Withdraw` | Parent, Admin | `/parent/household` — the undo button on a period row, `PeriodsPanel.tsx:160` | ⚠️ Administrator only — see below |

### Calendar

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Calendar/Events/Schedule` | Child, Parent, Admin | `/house/calendar` — *plus* on a day column, `CalendarWeekView.tsx:149` → `ScheduleEventSheet` | ✅ any member — but see the door |
| `Calendar/Events/Reschedule` | Child, Parent, Admin | `/house/calendar/:eventId` — *move*, `EventDetailView.tsx:226` → `RescheduleEventSheet`, rendered at `EventDetailPage.tsx:136` | ✅ any member — but see the door |
| `Calendar/Events/Recur` | Child, Parent, Admin | `/house/calendar/:eventId` — *repeat*, `EventDetailView.tsx:234` → `RecurEventSheet`, rendered at `EventDetailPage.tsx:144` | ✅ any member — but see the door |
| `Calendar/Events/Cancel` | Child, Parent, Admin | `/house/calendar/:eventId` — confirm-then-cancel, `EventDetailView.tsx:244` then `:196` | ✅ any member — but see the door |

### Kitchen

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Kitchen/Plan` | Parent, Admin | `/house/meals` `DishPickerSheet` behind `canAuthor` (`MealWeekPage.tsx:93`, `MealWeekView.tsx:218`), the *plan it* button on `TonightPanel` behind `canPlan` (`TonightView.tsx:85`), and `/parent/kitchen` | ✅ Parent+ |
| `Kitchen/Make` | Parent, Admin | `/house/meals` — *write up what we had*, `MealWeekView.tsx:218` behind `canAuthor` | ✅ Parent+ |
| `Kitchen/Move` | Parent, Admin | `/house/meals` and `/parent/kitchen` — `PlannedEntrySheet` `onMove` | ✅ Parent+ |
| `Kitchen/Clear` | Parent, Admin | `/house/meals` and `/parent/kitchen` — `PlannedEntrySheet` `onClear` | ✅ Parent+ |
| `Kitchen/Register` | Parent, Admin | `/parent/kitchen` — *register a dish*, `MealPlannerPage.tsx:228` → `RegisterDishSheet` | ✅ Parent+ |
| `Kitchen/Tag` | Parent, Admin | `/parent/kitchen` — `DishSheet` `onRetag`, `MealPlannerPage.tsx:262` | ✅ Parent+ |

### Notifications

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Notifications/MarkRead` | Child, Parent, Admin | `/house/inbox` — clear a group, `InboxPage.tsx:122` | ✅ any member — but see the door |
| `Notifications/MarkAllRead` | Child, Parent, Admin | `/house/inbox` — clear everything, `InboxPage.tsx:123` | ✅ any member — but see the door |
| `Notifications/Preferences/QuietHours` | Parent, Admin | `/parent/settings` — save quiet hours, `NotificationSettingsPage.tsx:155` | ✅ Parent+ |
| `Notifications/Preferences/Set` | Child, Parent, Admin | `/parent/settings` — a switch per kind, `NotificationSettingsPage.tsx:143` | ❌ **Parent only** — named twice before, still open |

### Planning

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Planning/Lists/Start` | Child, Parent, Admin | `/house/lists` — *start a list*, `ListsPage.tsx:35` → `StartListSheet` | ✅ any member — but see the door |
| `Planning/Lists/AddItem` | Child, Parent, Admin | `/house/lists/:listId` — the add form, `ListDetailView.tsx:319` | ✅ any member — but see the door |
| `Planning/Lists/TickItem` | Child, Parent, Admin | `/house/lists/:listId` — the tick, `ListDetailView.tsx:98` | ✅ any member — but see the door |
| `Planning/Lists/UntickItem` | Child, Parent, Admin | `/house/lists/:listId` — the same tick, untick side, `ListDetailPage.tsx:108` | ✅ any member — but see the door |
| `Planning/Lists/RemoveItem` | Child, Parent, Admin | `/house/lists/:listId` — remove on a row, `ListDetailView.tsx:120` | ✅ any member — but see the door |
| `Planning/Lists/Clear` | Parent, Admin | `/house/lists/:listId` — *clear*, `ListDetailView.tsx:175` behind `canManage` (`ListDetailPage.tsx:220`) | ✅ Parent+ |
| `Planning/Lists/Archive` | Parent, Admin | `/house/lists/:listId` — *archive*, `ListDetailView.tsx:179` behind `canManage` | ✅ Parent+ |
| `Planning/Tasks/Add` | Child, Parent, Admin | `/parent/tasks` — *new task*, `TaskBoardView.tsx:239` → `AddTaskSheet` | ❌ **Parent only**, against its own remarks |
| `Planning/Tasks/Complete` | Child, Parent, Admin | `/parent/tasks` — *done* on a card, `TaskBoardView.tsx:173` | ❌ **Parent only**, against its own remarks |
| `Planning/Tasks/Reopen` | Child, Parent, Admin | `/parent/tasks` — the undo bar, `TaskBoardView.tsx:284` | ❌ **Parent only**, against its own remarks |
| `Planning/Tasks/Drop` | Parent, Admin | `/parent/tasks` — *drop*, `TaskBoardView.tsx:184` behind `canManage` | ✅ Parent+ |
| `Planning/Tasks/Reassign` | Parent, Admin | `/parent/tasks` — *reassign*, `TaskBoardView.tsx:192` → `ReassignTaskSheet` | ✅ Parent+ |

### Rewards

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Rewards/Catalog/Offer` | Parent, Admin | `/parent/rewards` — the *plus* button, `RewardsView.tsx:219` → `OfferRewardDialog` | ✅ Parent+ |
| `Rewards/Catalog/Withdraw` | Parent, Admin | `/parent/rewards` — withdraw on a prize row, `RewardsView.tsx:171` | ✅ Parent+ |
| `Rewards/PayOut` | Parent, Admin | `/parent/payouts` — *settle*, `PayoutQueueView.tsx:486` | ✅ Parent+ |
| `Rewards/Claim` | Child, Parent, Admin | none | ✅ **deliberate** — see below |

### Routines

| Command | `roles` | Screen · control | Reachable by |
|---|---|---|---|
| `Routines/CompleteStep` | Child, Parent, Admin | `/house/routines` — tick a step, `RoutineTodayPage.tsx:192` | ✅ any member — but see the door |
| `Routines/UndoStep` | Child, Parent, Admin | `/house/routines` — untick, `RoutineTodayPage.tsx:193` | ✅ any member — but see the door |
| `Routines/Define` | Parent, Admin | `/parent/routineplans` — save in `RoutineEditor.tsx:459` | ✅ Parent+ |
| `Routines/AddStep` | Parent, Admin | `/parent/routineplans` — *add step*, `RoutineEditor.tsx:530` | ✅ Parent+ |
| `Routines/RemoveStep` | Parent, Admin | `/parent/routineplans` — remove on a step row, `RoutineEditor.tsx:470` | ✅ Parent+ |
| `Routines/ReorderSteps` | Parent, Admin | `/parent/routineplans` — the up/down arrows, `RoutineEditor.tsx:600` | ✅ Parent+ |
| `Routines/Retire` | Parent, Admin | `/parent/routineplans` — retire on a routine row, `RoutineCatalogPage.tsx:148` | ✅ Parent+ |
| `Routines/Rehearsal` (`Rehearse`) | Child, Parent, Admin | `/parent/routineplans` — *rehearse*, `RoutineCatalogPage.tsx:149` | ⚠️ **Parent only** — see below |

## Where the route is narrower than the command

Five commands admit a role the routing refuses. The proxy carries the server's answer, so the
server would allow the call; there is no screen from which to make it.

| Command | Server allows | Only screen | What the absence costs |
|---|---|---|---|
| `Notifications/Preferences/Set` | Child | `/parent/settings`, `requires='parent'` (`AppShell.tsx:394-399`) | A child cannot choose what her own inbox tells her. Named on 2026-08-10, named again in [`../../.ai/rules/general.md`](../../.ai/rules/general.md), still open. `Notifications/Preferences/Preferences.ts` `ForMember` is behind the same door, so she cannot even read the settings |
| `Planning/Tasks/Add` | Child | `/parent/tasks`, `requires='parent'` | `Add.cs:18` says it in as many words: *"Open to everyone. A child who writes «fikse sykkelen min» has done the household a favour, and the cost of a line nobody wanted is that somebody drops it."* She cannot write it |
| `Planning/Tasks/Complete` | Child | `/parent/tasks` | `Complete.cs:10` — *"Open to everyone, and it credits nobody."* The remark explains at length why a child ticking a household task records nothing about her. She cannot tick one |
| `Planning/Tasks/Reopen` | Child | `/parent/tasks` | `Reopen.cs:10` — *"open to the same everyone"*. Undoing a mistaken tick is a parent's privilege |
| `Routines/Rehearsal` | Child | `/parent/routineplans` | Weaker, and possibly intended: the remarks say *"the setup screen can offer to do it"*, which is the parent screen. Either the screen is right and the `roles` array is too wide, or the child should be able to rehearse her own routine. **Decide it rather than leaving the two disagreeing** |

And two are the other way round — the door is narrower than the command by a rank:

| Command | Server allows | Only screen | Consequence |
|---|---|---|---|
| `Household/Periods/Declare` | Parent | `/parent/household`, `requires='administrator'` (`AppShell.tsx:358-365`) | A Parent who is not the Administrator cannot say the household is away |
| `Household/Periods/Withdraw` | Parent | `/parent/household` | …nor take that back |

⚠️ The Kitchen module is the *inverse* shape and is handled correctly, which is what a clean case
looks like: six Parent-only commands are hosted on `/house/meals`, a screen any member may open, and
the authoring controls are wrapped in `canAuthor` / `canPlan` rather than the route being narrowed.
`MealWeekPage.tsx:93`, `TonightPanel.tsx:59`, `ListDetailPage.tsx:220` and `TaskBoardPage.tsx:187`
all do this. Copy that pattern when closing the five rows above; do **not** widen a route.

## The deliberate absence, kept

`Rewards/Claim` has no React caller and must not acquire one by accident.
`Source/Varde/Rewards/Showcase/ShowcasePage.tsx:34`, re-read today:

> Read-only by design. Claiming a reward is a conversation with a parent that happens in the
> kitchen; this screen is the thing she brings to it.

Consistent with [D8](../Decisions/DECIDED-D8-the-app-never-moves-money.md) — the app records what is
owed and what a parent says they settled; the coins change hands in the room. **Not a defect.** Its
absence is the only one in this file that is an answer rather than a gap.

## The queries

55 query methods. The same three questions apply, and the failure is the same one with the
information missing instead of the action.

**Behind a door their `roles` array does not ask for:**

| Query | `roles` | Only reachable from |
|---|---|---|
| `Notifications/Preferences/Preferences.ts` `ForMember` | Child, Parent, Admin | `/parent/settings` — Parent only |
| `Notifications/Preferences/QuietHours/QuietHours.ts` `Current` | Child, Parent, Admin | `/parent/settings` — Parent only. ⚠️ The `QuietHours` **command** beside it is Parent, Admin; the query and the command in one slice disagree about who this is for |
| `Planning/Tasks/Board/Board.ts` `ForMember`, `ForHousehold` | Child, Parent, Admin | `/parent/tasks`, `/parent/home` — Parent only. The child-facing half of Planning/Tasks does not exist |
| `Routines/Catalog/Catalog.ts` `AllRoutines`, `RoutineById` | Child, Parent, Admin | `/parent/routineplans` — Parent only. Milder: `Routines/Today/Today.ts` `ForMember` is the member's own view and is on `/house/routines` |
| `Rewards/Catalog/Catalog.ts` `AllRewards` | Child, Parent, Admin | `/parent/rewards` — Parent only. Milder: `Rewards/Showcase` is her view of the same catalogue, on `/rewards` |
| `Chores/Catalog/Catalog.ts` `AllChores` | Child, Parent, Admin | `/parent/chores`, `/parent/routineplans` — Parent only. Milder: `Chores/Board` is her view |
| `Household/Periods/Register/Register.ts` `Current` | Child, Parent, Admin | `/parent/household` — Administrator only |

⚠️ **`Chores/Describe/Describe.ts` `AllDescriptions` is Parent-only and is *not* a defect**, which is
why it is not in the table above. The child's board does not need it: `Board.ts:172` and `:184` carry
`steps` and `whyItMatters` on the board entry itself, so she reads the guidance through her own
query. This is the row a faster pass would have reported wrongly.

**Thirteen query methods across nine slices have a generated proxy and no importer at all.** Some are
scaffolding for screens that do not exist yet; none was checked against its slice's intent.

`Calendar/Agenda` `Today`, `ForDays` · `Calendar/Day` `Today`, `ForDay`, `TodayForMember`,
`ForMemberOn` (the whole slice) · `Calendar/Events/Detail/ChangeLog` `RecentlyChanged` ·
`Calendar/Events/Detail` `AllEvents` · `Calendar/Week` `ForMember` · `Kitchen/Make` `AllMakings` ·
`Notifications/Inbox` `ForMember` (the inbox screen reads `Notifications/Digest` instead) ·
`Planning/Tasks/Register` `AllTasks` · `Routines/Catalog` `RoutinesFor`.

**One route is open to anyone, and is meant to be.** `Household/Members/Listing/Listing.ts:32` is the
only `readonly roles: string[] = [];` left in the tree, and `Listing.cs:58` is `[AllowAnonymous]` —
the avatar picker runs before anybody has signed in. Unchanged since 2026-08-10 and correct.

## What moved since 2026-08-10, and what the last run got wrong

The previous enumeration was dated, named its method, and was already wrong when it was read this
morning. That is the instructive part: **naming a good method is not running it**, and a dated,
methodful note reads as stronger evidence than a bare claim while being no fresher. The wrong rows
are recorded rather than deleted.

| Row as of 2026-08-10 | Truth at `c92b4e0` | Why |
|---|---|---|
| `Calendar/Events/Reschedule` — ❌ *"the detail screen offers cancel only"* | ✅ reachable | `EventDetailPage.tsx:13` imports `RescheduleEventSheet` and renders it at `:136`; the control is *move* at `EventDetailView.tsx:226`. Closed by `9d16b39` *"Give rescheduling and recurrence a way in"* |
| `Calendar/Events/Recur` — ❌ *"Same"* | ✅ reachable | `EventDetailPage.tsx:12` and `:144`; the control is at `EventDetailView.tsx:234`. Same commit |
| *"Six commands have a generated proxy and no React caller. Two of those are deliberate and say so."* | The table under it listed **one** deliberate row, `Rewards/Claim` | An internal inconsistency nobody caught, in the sentence that framed the whole file |
| *"34 hand-driven command instances across 18 `.tsx` files"* | **48** commands across **29** files importing a command proxy | The scope grew. `Household/Periods` alone landed on 2026-08-11 in `16c6a6d`, `d4c7138` and `eecbdf2` |
| `Chores/Decline`, `Household/Members/Preferences/Set`, `Household/Members/SetPin` — ✅ closed | ✅ still closed | Re-confirmed today at the line numbers in the tables above |
| `Rewards/Claim` — ✅ deliberate | ✅ still deliberate | Comment re-read at `ShowcasePage.tsx:34` |

**New this run, and none of it visible to the previous method:** the `/house/*` entrance, the five
role/route mismatches, the two Administrator-narrowed period commands, and thirteen unimported query
methods. The previous run asked only "does a `.tsx` import the proxy". That question cannot see a
component that is imported, wired, rendered — and mounted inside a route the calling role never
reaches.

## Why no gate sees any of this

- The **specs** prove the command works — they drive it directly.
- The **build** proves it compiles, and an uncalled generated proxy compiles perfectly.
- **`scripts/smoke.sh`** proves the route answers over HTTP, which it does, because the route exists.
- **`scripts/browser-check.mjs`** proves React mounts, which it does.

None of them asserts that a person holding a tablet can get to it. The rule in
[`../../.ai/rules/general.md`](../../.ai/rules/general.md) is the response: when a decision lands,
name the screen, the control, and the role of the human who taps it.

**Done when:** every command is either reachable *by every role its `roles` array names*, or carries
a comment at its call-site-that-isn't saying why it deliberately has none — the way `Rewards/Claim`
does.

**Size by:** the `/house/*` entrance is one control on the board and a decision about where it lands
(D13 says the two shells stay independent, so it is a link, not a merged pill row). The five
role/route mismatches are `canManage`-style control gating on screens that already exist, except
Planning/Tasks, which needs a member-facing surface or an explicit ruling that the module is
parent-only. The two period commands are one word in `AppShell.tsx:361`.

**Verify by:** re-running this audit. Resolve every relative import to an absolute path, match
against the command proxies, then read `AppShell.tsx`, `HouseShell.tsx` and `.frontend/App.tsx`
against each command's `roles`. ⚠️ By import path, never by type name. ⚠️ And check every pattern
against a case you already know it should find, before believing any zero.

## What I did not check

- **Nothing was run.** No `dotnet build`, no `dotnet test`, no `yarn compile/lint/test/build`, no
  `scripts/smoke.sh`, no `production-reachability.sh`, no browser. Five agents were building in
  worktrees off this checkout and a build here would have measured their trees, not this one.
- **No browser confirmed a single ✅.** Every "reachable" row is a static claim about imports,
  renders and route tables. The audit establishes *absence* well and *presence* only weakly — a
  control can be present, wired, routed and still invisible because it is behind a fold, disabled by
  a form rule, or drawn off-screen. [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)
  was exactly that shape.
- **Whether the kitchen tablet exposes an address bar.** It decides whether `/house/*` is merely
  undiscoverable or genuinely unreachable, and only somebody standing at the tablet can answer it.
- **`Routines/Rehearsal`'s intent.** I could not tell from the remarks whether the `roles` array or
  the screen is the mistake. It is flagged as a disagreement, not diagnosed.
- **The thirteen unimported query methods** were not read against their slices. Some are certainly
  deliberate breadth; I did not separate those from the leftovers.
- **Whether five other agents have landed callers since `c92b4e0`.** They were working on member
  preferences, chore authoring and a chore board query while this ran. Any row here that they touch
  is out of date, and re-running costs minutes.
