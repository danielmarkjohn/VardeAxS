# The day somebody is ill

Design research on a day the model has never been asked about. A seven-year-old wakes with a fever;
or the parent does, which is worse, because the parent is the one who publishes the board, settles
the payouts and plans the meals. This walks both days from the code and asks what the app does, what
it should do, and whether the distance between those two needs any code at all.

> ⚠️ **Established by reading and grepping. Nothing here was verified by running anything.** No
> `dotnet build`, no `dotnet test`, no `yarn` gate, no browser, no container, no running stack — five
> agents were building in worktrees off this checkout while this ran and several were driving the
> app. Every claim below is a citation to a file and a line, arithmetic over cited code, or reasoning
> labelled as reasoning. Where a claim rests on an absence I name the pattern and the known-positive
> that proved the pattern can match, because [an unproven grep returning zero is this project's most
> expensive instrument](../../.ai/rules/general.md).
>
> Read at `43ba49d`. The tree moved during the session — the checkout was at `53b2be3` when the brief
> was written — and the four files most likely to have been touched under me (`Chores/Board/Board.cs`,
> `boardState.ts`, `BoardPage.tsx`, `Chores/Decline/Decline.cs`) were the ones I read last. Every line
> number is `43ba49d`'s.

This is the third of today's design reports and the first to look at a single *day* rather than at a
household or at a span of years.
[`2026-08-11-what-a-second-child-does-to-every-screen.md`](2026-08-11-what-a-second-child-does-to-every-screen.md)
holds the breadth axis, [`2026-08-11-what-breaks-when-she-is-ten.md`](2026-08-11-what-breaks-when-she-is-ten.md)
the depth axis. Where they have already settled something I defer rather than re-derive.

**Two backlog records already own most of the ground here and this report does not repeat them.**
[`IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md`](../backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md)
designs «Rolig dag» in full, and its opening sentence is this brief's problem stated exactly: *"The
app has one word for a hard day and it is «Ikke i dag», said six times."*
[`IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md`](../backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)
already names *"a child ill for three days"* among its instances, and its closing bullet already
names the collision this brief calls the crux: *"Ill at home and away at farmor's are the same to the
board and completely different in the kitchen."* Both were written before this report and neither is
superseded by it. What is new here is the walkthrough, the parent half — which nobody has walked —
and one reachability finding.

---

## 0. The short version

**The child's half is nearly finished, and it was finished by accident.** Not one line in
`Source/Varde` models illness — the enumeration and its control are in §1 — and yet a child's ill day
already passes through the whole product leaving almost nothing behind. The board has no overdue
state and no carry-over (`Board.cs:24-30`); the streak is off by default and, when on, reads *"No
streak yet"* rather than a number going down (`Preferences.cs:358`, `StreakFlame.tsx:59`); an empty
board says *«Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.»*
(`Locales/no/chores.ts:136-137`); and a day whose every card was set aside is **deliberately
indistinguishable** from a Saturday the schedule left empty (`boardState.ts:447-450`). Decline
already covers the ill day in substance.

**It does not cover it in unit, and it does not cover it in reach.** Two things are missing and only
one of them is a feature:

| | |
|---|---|
| **The unit is wrong** | Six cards is six declines. Already filed as «Rolig dag», already designed, already sized at four to five slices |
| **The reach is wrong, and this one is not filed anywhere** | `DeclineValidator` authorizes a parent to set a chore aside on a child's behalf and says in its own `<remarks>` that this is *"exactly the help a low-capacity day needs"* (`Decline.cs:94-99`). **No screen sends that command with anybody else's member id.** `BoardPage.tsx:113` takes the member from `useSignedInMember()` and `:302` assigns that same id to the command. The only two callers of `BoardEntry.ForMember` in the tree are that page and the profile page, and both read the signed-in member |

The second is this report's one genuinely new finding, and it is the sharpest constraint in the brief
made concrete: *anything requiring effort from the person who is ill is a non-answer* — and the one
path in the model that requires no effort from her is the path no screen offers.

**The parent's half is worse in one specific place and better everywhere else.** Money owed keeps
accruing and carries a *date* rather than an age, which is right and is already argued at
`parentHomeState.ts:26-29`. Dinner has an answer already sitting in the tree and already routed —
`Kitchen/Tonight`'s `MakesItself` shortlist at `/house/meals` (`HouseShell.tsx:370`). But
**`Planning/Tasks` is the one surface in Varde that keeps a residue of a day nobody could act on**:
`DueDate.IsOverdueOn` bands a dated task as overdue from the next morning
(`Planning/Tasks/Board/Board.cs:147`), the parent home draws it with a bell chip
(`ParentHomeView.tsx:136-140`) — and **there is no command that changes a task's due date.** The five
task commands are `Add`, `Complete`, `Drop`, `Reassign`, `Reopen`; `Due` projects from `TaskAdded`
alone (`Planning/Tasks/Register/Register.cs:33-38`). The only exits from an overdue bell are doing it
or deleting it.

**And the honest answer to "should the app do nothing?" is: mostly yes, and it mostly already does.**
§4 is the list of nine places where this is already true rather than merely desirable. The residual
work is one control and one screen, not a concept.

---

## 1. Method, and the control behind every absence claim

The load-bearing negative claim in this report is *the app does not know illness exists*. Here is how
it was established, and what would have to be true for it to be wrong.

| Pattern | Scope | Result | Control |
|---|---|---|---|
| `-iE "syk\|feber\|sickness\|illness\|unwell"` | `Source/Varde/**/*.{cs,ts,tsx,resx}` | **one** substantive hit | The hit *is* the control: `Preferences.cs:328` contains the word `illness`, so the pattern demonstrably matches the token where it occurs. It also returned `sykkelen` (`Planning/Tasks/Add/Add.cs:18`) and `stillness` (`useFormDraft.ts:13`), which proves it was matching substrings across the whole tree rather than failing to run |
| `-iE "\b(ill\|sick\|fever\|unwell\|poorly)\b"` | same, plus `*.json` | zero beyond the above | same |

The single hit is prose, not behaviour: `Preferences.cs:328` is the `<remarks>` on `Presentation.Default`
explaining why `ShowStreak` is off, and it names illness as one of the days a streak penalises. That
is D11 reasoning quoted at the point of the default, not a mechanism.

**A grep is the weak instrument here, so the strong evidence is a positive enumeration instead.** Two
read models could conceivably carry a record of a day nothing happened, and both were read end to end
rather than searched:

- `MemberCompletionLog` (`Progression/Standing/CompletionLog.cs`) exposes exactly two methods —
  `HasCompleted(choreId, on)` at `:83` and `StreakOn(upTo)` at `:97` — and no query method, so no HTTP
  route and no generated proxy.
- `MemberSetAside` (`Chores/Decline/Decline.cs:181`) exposes exactly one — `IsSetAsideOn(choreId, on)`
  at `:202` — and its `<remarks>` at `:162-169` state the absence of a query method as the mechanism.

Neither can answer "which days had nothing on them", and neither can be asked. That is an enumeration
of a surface, not an absence inferred from a pattern.

⚠️ **What this method cannot see.** It cannot see a mechanism that models illness under a word I did
not think of. `Household/Periods`'s two kinds are `Ferie` and `Borte` (`PeriodKind.cs:40,50`) and
neither is illness, but a household could of course *use* `Borte` for it — that is a data decision,
invisible to code reading, and §5.3 is about exactly that.

---

## 2. The child is ill — two days, from the code

Emily is seven. Tuesday she wakes with a fever. The board has six cards on it because the weekday mask
says Tuesday and nothing else does (`Board.cs:207-224`). Nobody declares anything to the app.

### 2.1 Tuesday, all day

| Hour | What is true |
|---|---|
| 07:00 | The wall tablet shows the member picker. Nothing has changed about it |
| Any time she looks | Six cards, exactly as on a well Tuesday. Each offers *«Gjort»* and *«Ikke i dag»* (`en/chores.ts:241`, `no/chores.ts:176`) |
| Any time she looks | The header draws a flame **only if somebody turned `ShowStreak` on** — off by default at `Preferences.cs:358`. If on, it is the **cold** flame with the caption *«Ingen rekke ennå»* / *"No streak yet"*, because `StreakOn` returns 0 until something is done today (`CompletionLog.cs:102`, `Locales/no/progression.ts:16`) |
| All day | No card turns orange, no bell rings, no count appears. `BoardEntry`'s `<remarks>` at `Board.cs:24-30`: *"There is deliberately no state for 'not done'. No overdue flag, no bell, no orange tint, no carry-over and no accumulation"* |
| Never | Nothing is pushed to anyone. `Notifications` is pull-only per [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) |

**The one thing that reaches her is the six cards themselves.** A card is an offer, not a demand —
that is D10's whole achievement — but six offers on a tablet in a hallway she walks past is still six
things on a screen on a day she has nothing. This is the failure `IDEA-CHORES-a-quiet-day…:46-54`
describes and it is not new here.

**If somebody clears them, they vanish honestly.** Six taps of *«Ikke i dag»* leave the board bare,
and `boardState.ts:444-453` is explicit about what the screen then says:

> A day whose every card was set aside lands here, and it is deliberately indistinguishable from a
> day the schedule left empty. Both are true statements: nothing is on the board. Telling them apart
> would need a second empty state phrased about what the member declined, and that sentence is a
> count of refusals with the number spelled out in words.

The copy is *«Ingenting står på tavla i dag. Tavla fylles på igjen i morgen.»* (`no/chores.ts:136-137`).
**That is the right sentence for an ill day and it is already written.** Note it is not the *«Tavla er
tom for i dag.»* celebration state — that one requires `groups.done.length > 0` (`boardState.ts:441`),
so a day with nothing done does not get congratulated. Both branches are correct for illness and
neither was written for it.

### 2.2 Wednesday morning

**The board is computed fresh and is identical to any other Wednesday.** `Board.ForMember` reads the
catalogue, the weekday mask, the level and the set-asides *for today* (`Board.cs:196-212`); nothing
consults yesterday. The decline carried `SetAsideOn` = Tuesday and `Sifting.SetAsideToday` compares it
to today (`Decline.cs:202`, `Board.cs:379-384`), so Tuesday's six declines are simply not true of
Wednesday.

Nothing anywhere says *"three chores yesterday"*. There is no surface that could: the two read models
that hold the history have no query method (§1), and `MemberProfile` carries `choresDoneToday` for
**today only** (`Profile.cs:281`).

### 2.3 The streak, exactly — the number that goes down on the worst possible day

The brief asks for this from the code, so here it is from the code. `CompletionLog.cs:97-109`:

```csharp
var days = Completions.Select(completion => completion.CompletedOn).ToHashSet();
var streak = 0;
var day = upTo;
while (days.Contains(day)) { streak++; day = day.AddDays(-1); }
return streak;
```

Counted back from `upTo`, inclusive, stopping at the first day with nothing. Say she was at fifteen on
Monday evening. Then:

| Moment | `StreakOn(today)` | What the flame draws |
|---|---|---|
| Monday, after her first chore | 15 | lit, *"15 day streak"* |
| **Tuesday, 07:00 — ill** | **0** | cold, *«Ingen rekke ennå»* |
| Tuesday, 22:00 | 0 | cold |
| Wednesday, 07:00 — better | 0 | cold |
| Wednesday, after her first chore | **1** | lit, *"1 day streak"* |

**The finding is that the drop is not the thing.** The flame reads zero at 07:00 on *every* day,
well or ill, because a streak that included today before anything was done today would show a number
she has not earned yet — `CompletionLog.cs:92-95` states that as the reason. So Tuesday morning looks
exactly like Monday morning. What illness actually costs is **the recovery on Wednesday reading 1
instead of 16**, and the app never draws attention to it: nothing is announced, nothing is mourned,
and `StreakFlame`'s zero is *"not started, never you failed"* (`StreakFlame.tsx:44-47`).

Two further mitigations, both already in force:

- **It is off unless she asked for it.** `Presentation.Default` sets `ShowStreak: false`
  (`Preferences.cs:358`), and `Profile.For` does not even compute the number when it is off
  (`Profile.cs:280`), so it is not in the payload for a screen to render by accident.
- **The `atRisk` affordance is dead code.** `StreakFlame` accepts an `atRisk` prop that dims the flame
  and would have been the "keep it going" nudge (`StreakFlame.tsx:17-21`). Grepped for callers across
  every `.tsx`: **none**. Control: the same grep finds the prop's own declaration and its two uses
  inside the component, so it matches the token. Nothing in the app tells anybody a streak is in
  danger, which is precisely what a low-capacity day needs.

**So there is nothing to fix here and nothing to add.** D11 already ruled on this mechanic and named
illness in the ruling. The one thing that must never happen is the obvious kindness: a streak freeze
or a "you were ill" exemption. D11's Scope forbids it by name, and the reason survives contact with
this exact scenario — a freeze reframes the streak as a possession you can lose and buy back, and an
illness exemption additionally requires somebody to *declare illness to a chore app to protect a
number*, which is the worst sentence in this report.

### 2.4 Everything else that touches her, on the same day

| Surface | On an ill Tuesday | Cited |
|---|---|---|
| Routines (`/house/routines`) | Today's routines still list, with `StepsDone` at zero. Fresh tomorrow. Anchors order the board and never gate it — a chore whose *«etter skolen»* never arrived is still on the board, un-highlighted | `Routines/Today/Today.cs:122-131`; the rule at `NEURODIVERGENCE.md:723` |
| Her progress screen | Level, experience, earned, waiting — all four are monotonic records of past work. None moves | `Profile.cs:264-287` |
| Rewards catalogue | Unchanged. A claim is priced against `Owed()`, which did not move | `domain.md`, *Money* |
| The family view | Her card shows the same four rows; `choresDoneToday` reads 0 | `FamilyView.tsx:110-117` |
| Weekly ceiling | Unaffected: it is an upper bound on what the board **offers**, and *"nothing here counts what anybody earned"* | `Chores/Ceiling/Ceiling.cs:39-45` |

Three of those five deserve to be read as design wins rather than as neutral facts, and §4 does.

---

## 3. The parent is ill — two days, from the code

This half has not been walked before. Papa wakes Tuesday with a fever. He is the one who publishes
chores, settles the payout queue, plans the meals and holds the tasks.

### 3.1 What accrues, and what it looks like on Wednesday

| Thing | Tuesday | Wednesday morning | Verdict |
|---|---|---|---|
| **Money owed** | Children complete chores; `MemberStanding.Owed()` grows | The parent home money row shows each member's amount and *"oldest from {day}"* — a **date**, never an age | ✅ Right, and argued at `parentHomeState.ts:26-29`: *"A date is a fact about a chore that was done; 'waiting 23 days' is a score against the person reading it"* |
| **Inbox** | Completions and claims land as unread notices | The badge count is higher. `MemberInbox.UnreadCount` is *"what a nav badge renders"* | ✅ Right. Pull-only ([D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md)); nothing arrived on his phone at 03:00 |
| **The meal plan** | Tuesday's planned dish was not cooked | Nothing records that it was not. `DishMade` carries no link back to the plan it fulfilled, *deliberately* | ✅ Right. `Kitchen/Make/Make.cs:19-20`; `domain.md`, *"No plan-adherence score in Kitchen"* |
| **The chore board he publishes** | Untouched by his illness | Untouched | ✅ Right — the board is a function of the catalogue and the mask, not of anybody's attention |
| **Household tasks** | Two tasks dated Tuesday go undone | **Both are in the overdue band with a bell chip reading «Ønsket innen tirsdag»** | ⚠️ The one residue |

### 3.2 The task board is the one surface that carries a day nobody could act on into the next one

This is the parent-side finding and it is precise.

`DueDate.IsOverdueOn(today)` is `IsSet && Value < today` (`Planning/DueDate.cs`), computed at query
time and never stored — for the right reason, stated in its own `<remarks>`. `TaskBoardEntry` carries
it (`Planning/Tasks/Board/Board.cs:43`), the board sorts overdue first and oldest-of-those first
(`Board.cs:147`), `taskBoardState.ts:114` bands on it ahead of everything else, and the parent home
promotes any overdue or due-today task to a row with a `bell` icon (`parentHomeState.ts:197`,
`ParentHomeView.tsx:136-140`).

**Three things are already right about this and should not be touched:**

- Nothing counts. `TaskBoardView.tsx:212`: *"The board carries no figures. There is no '3 overdue', no
  badge and no per-member total."*
- A task with no date is never overdue — *"nothing was promised, so nothing was missed"* (`DueDate.cs`).
  Most household tasks have no date.
- The parent home is built from `ForMember`, not `ForHousehold`, precisely so it never becomes a
  measurement of housework between two adults (`parentHomeState.ts:21-25`).

**What is wrong is that there is no way out that is not deletion.** Grepped the five task command
records: `Add(Title, Note, Due, Owner)`, `Complete(TaskId)`, `Drop(TaskId)`, `Reassign(TaskId, Owner)`,
`Reopen(TaskId)`. **No command carries a `DueDate` except `Add`.** And `HouseholdTask.Due` projects
from `TaskAdded` alone — `Register.cs:33` is `[FromEvent<TaskAdded>]` and `:38` is a plain `DueDate Due`
with no `[SetValue]` beside it, unlike `IsDone` and `IsDropped` at `:41-45` which do carry them.
`Reopen` therefore restores a task **with its original date**, straight back into the overdue band.

So a parent who was ill on Tuesday has exactly two moves for Tuesday's tasks: do them, or drop them —
and dropping deletes the household's record of a thing it wanted done. *"Bestille dekkskift innen
fredag"* cannot become *"innen mandag"*. The bell stays until the task does.

⚠️ **This is not the chore board's problem arriving on the adult side, and it must not be fixed by
importing the chore board's answer.** A chore's date is a *weekday mask a parent published*; a task's
date is *a day somebody typed on purpose*, which is why the overdue band is legitimate here and
illegitimate there. The gap is that a typed date cannot be re-typed, which is a plain missing slice
rather than a values question. It is also the same shape as
[`DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md`](../backlog/DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md),
which is worth reading first because the resolution there will set the pattern.

### 3.3 Dinner: the answer is already in the tree, and it is already routed

The brief asks whether `Kitchen`'s `MakesItself` tag has an answer sitting in it. **It does, and it is
built, and it is reachable.**

`Kitchen/Unattended.cs` is pure arithmetic over the kitchen book and the diary, and its class remarks
name this use directly (`:118-127`):

> `Attention.MakesItself` is described in its own doc comment as *the single most useful tag in the
> registry on a weekday*, and the module shipped several dish queries without one that asked it. This
> is the question that tag was built to answer: it is the tag a tired parent filters by on a Tuesday,
> and until now there was no screen on which they could.

It offers five dinners (`:191`), ordered *not-for-a-while* → *plenty-of-lately* → *never made*
(`:249-254`), with no rank and no score (`:82-85`). And `:176-179` is the sentence that makes it the
ill-day answer without ever having been written for one:

> Nothing here reads the calendar. The shortlist answers whether or not something is already planned
> for tonight, because the moment it is asked is usually the moment the plan fell through — a panel
> that went quiet when a plan existed would disappear at exactly the point it was needed.

`Kitchen/Tonight/Tonight.cs:59-64` composes it, `TonightPanel.tsx` draws it, and `MealWeekPage.tsx:239`
renders it under the meal-week header at `housePaths.meals` — mounted in `HouseShell.tsx:370` with
`requires='member'`, so **any signed-in member reaches it, a child included**.

**So the ill parent's dinner problem is answered by an existing screen, and the answer needs no code.**
The remaining move is `Kitchen/Move` or `Kitchen/Clear` for the dish that did not happen, both of
which exist as slices. What is *not* in the tree — and must not be — is anything that notices the
planned dish was not made.

### 3.4 What the ill parent does not get, and should not

No summary of what he missed. No "while you were away". No digest. `Notifications/Digest` exists
(`Notifications/Digest/`) but is the batching of an inbox for a screen, not a catch-up narrative, and
[`DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](../backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md)
is the record on that. The inbox is a list of facts newest-first, which he scrolls or clears; that is
the correct shape and it is D15's.

---

## 4. Where a mechanism already handles this, and why

This section is as valuable as the problems, and it is longer than the problems. Nine places where an
ill day is already handled, none of which was designed for illness:

| # | Mechanism | Where | Why it lands on illness |
|---|---|---|---|
| 1 | **No overdue state on a chore, ever** | `Board.cs:24-30` | The entire class of "you missed three days" is structurally absent, not merely unimplemented. There is no event to enumerate |
| 2 | **The decline costs nothing and records nothing countable** | [D10](../Decisions/DECIDED-D10-a-decline-is-free.md); `MemberSetAside` holds one entry per chore carrying the latest date, `Decline.cs:148-159` | A member who sets the same chore aside every day for a month leaves one entry behind, carrying one date. A week of illness is unrepresentable as a count without somebody writing a new projection |
| 3 | **A bare board is indistinguishable from an empty schedule** | `boardState.ts:444-453` | The screen cannot say "you declined everything" because the sentence was refused, not omitted |
| 4 | **The empty-board copy is present-tense and forward-looking** | `no/chores.ts:136-137` | *«Tavla fylles på igjen i morgen.»* is exactly what an ill child should read, and it is the default sentence |
| 5 | **The streak is off by default and cold at zero** | `Preferences.cs:358`; `StreakFlame.tsx:44-50` | §2.3. D11 named illness in its own reasoning |
| 6 | **`atRisk` has no callers** | `StreakFlame.tsx:21`, grepped across `.tsx` | Nothing nudges a lapsing streak, which is the mechanic that would have found her in bed |
| 7 | **Money carries a date, never an age** | `parentHomeState.ts:26-29`; `Queue.cs:37` | Two ill days do not escalate anything. `NEURODIVERGENCE.md` §4.7's form, verbatim |
| 8 | **The kitchen has no plan-adherence link** | `Make.cs:19-20` | An uncooked plan leaves no trace that a number could be built from |
| 9 | **Anchors order the board; they never gate it** | `Routines/Today/Today.cs`; the rule at `NEURODIVERGENCE.md:723`, which names *"sick day"* as its first example | A routine that never fired hides no chore |

**Read together these are the answer to "should the app do nothing?" — it largely already does
nothing, and the nothing is load-bearing rather than incidental.** Every one of these nine is a place
where the obvious feature was considered and refused, and the refusal happens to cover a case nobody
was thinking about. That is what the deliberate absences buy.

⚠️ **One of the nine is at live risk from work that is not yet built.** `NEXT-WAVE.md:236-240` carves
out the one allowed shape for a "nobody is doing this" observation: a line in the **chore catalogue**,
about the **chore** — *«Denne har stått på tavla i fire uker uten å bli gjort.»* —
filed as [`IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md`](../backlog/IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md).
That shape is right, and **a fortnight of household illness is the input that makes it wrong**: the
line would fire about a chore that was fine, because the people were not. Whoever builds it should
decide in advance whether a declared period suppresses the counting, and say so in the `<remarks>`.
I did not check whether that record already anticipates this; §9.

---

## 5. The gap

Three things, and only the first is unfiled.

### 5.1 The parent-on-behalf decline is authorized in the model and offered by no screen

**What the backend says.** `DeclineValidator` (`Decline.cs:106-111`):

```csharp
RuleFor(command => command.MemberId)
    .Must(memberId => session.Is(memberId) || session.IsParent)
    .WithMessage(_ => ChoresMessages.Decline_MustBeOwnBoard);
```

and its `<remarks>` at `:94-99`:

> Own board, or a parent's on a child's behalf — the same rule `Chores/Complete` uses, and
> deliberately so. **A parent clearing a child's board on a hard day is the app doing its job: it
> removes the demand without the child having to pick up a tablet to do it, which is exactly the help
> a low-capacity day needs.**

That sentence is this brief's requirement, written into the codebase before the brief existed.

**What the frontend does.** `BoardPage.tsx:108` `const member = useSignedInMember();`, `:113`
`const memberId = member.memberId;`, and in `onDecline` at `:301-302`:

```ts
decline.choreId = card.entry.choreId;
decline.memberId = memberId;
```

The command's `memberId` is the signed-in member's, always. The same is true of `onComplete` at `:245`.

**How I established that no other screen does it.** Not by grepping for an absence. By enumerating
the callers of the query that would have to exist first: `Chores/Board/Board.ForMember` is imported in
exactly two files outside its own spec folder — `Chores/Board/BoardPage.tsx:22` and
`Progression/Profile/ProfilePage.tsx:24` — and `ProfilePage.tsx:53,57` reads `useSignedInMember()` too.
**A parent cannot see another member's board anywhere in the application**, so there is no surface a
per-card decline control could hang on. Control for the import grep: the pattern found `BoardPage.tsx:22`,
a known caller, so it matches the import shape.

**Why no audit has caught it.**
[`DEFECT-PLATFORM-commands-nobody-can-reach.md:336`](../backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md)
lists `Chores/Decline` as ✅ closed, and by that record's own method it is: a `.tsx` imports the proxy
and sends the command. The method asks *does anything call this command*. It cannot ask *does anything
exercise this command's second authorized caller*. That record already criticises itself for a
neighbouring blind spot — *"The previous run asked only 'does a `.tsx` import the proxy'. That question
cannot see a component that is imported, wired, rendered — and mounted inside a route the calling role
never reaches"* — and this is a third rung on the same ladder:

> **A command can be reachable, correct, and still have an authorized path that no person can walk.**
> `[Roles]` plus a validator ownership rule is two authorizations
> ([`slice.md`](../../.ai/rules/slice.md), invariant 17), and reachability has to be asked of both.

Cheap to run once: for every validator containing `session.IsParent` as an *alternative* to
`session.Is(...)`, find the screen where a parent supplies somebody else's id. I did not run that sweep
— §9.

**What it would take.** Nothing in the backend. `Board.ForMember` is already `[Roles(Child, Parent,
Administrator)]` and its `<remarks>` at `Board.cs:113-117` say *"Anyone in the household can read
anyone's board"* on purpose. The missing thing is a parent-side screen showing a member's board with
a per-card *«Ikke i dag»*. That is one page, one view, one state module — and §7.1 is why it is a
decision before it is a task.

### 5.2 The unit — already filed, do not re-derive

Six cards is six declines. That is
[`IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md`](../backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md),
designed in full, sized at four to five slices, with its own "what would make this a bad idea".

**One thing that record settles matters enormously here and cuts against illness**: «Rolig dag» may be
declared **only by the member, about themselves** — *"A capacity signal somebody else can set about
you is a label, not a signal"* (`:97-104`). It draws the asymmetry against `Decline` explicitly:
declining *clears a demand for* somebody, which is help; a quiet day *makes a claim about* somebody,
which is not.

**So «Rolig dag» is deliberately not the answer to a seven-year-old with a fever.** She is not going to
open the app to declare a quiet day any more than she is going to tap six declines. The record's own
answer to this is *"for a child too young to reach it, the parent already knows and does not need the
app to record it"* — which is correct, and which points straight back at §5.1. **The parent-on-behalf
decline is the illness path; the quiet day is the low-capacity-but-functioning path.** They are
different mechanisms for different days and building one does not give you the other.

### 5.3 Why the answer is not a new concept called "ill"

The tempting design is a third `PeriodKind`, or a per-member `Sykedag`. Both are refused by things
already decided, and it is worth writing down why so the next agent does not re-derive it in good
faith.

| Candidate | Refused by | The reasoning that survives contact with illness |
|---|---|---|
| A third `PeriodKind` | [`PERIODS.md`](../design/PERIODS.md), *Kind is behaviour. Name is language.* | Two kinds exist because there are two genuinely different **behaviours**. Illness has no third behaviour to add: `Ferie` leaves the board alone, `Borte` empties it, and an ill child needs the second. A kind that changes nothing new is *"a label wearing an enum's clothes"* (`PERIODS.md:52`). ⚠️ And `PeriodKind`'s numbering is the suppression order (`PeriodKind.cs:19-23`), so slotting a member in between silently changes which banner an overlapping day shows |
| A per-member period | `PERIODS.md:117-119` | *"No per-member periods. A period belongs to the household. «Emily is at her grandparents» is a different thing, and modelling it produces a per-member absence record — which is an excuse note, and an excuse note is a compliance surface with a kind face"* |
| Anything that survives the day | `PERIODS.md:78-89`; `NEXT-WAVE.md:102` | *"An absence must be structural, not remembered."* A catch-up list is *"a debt ledger with a holiday as its excuse"* |
| Asking her | `IDEA-CHORES-a-quiet-day…:33-41` | A daily "how are you today?" is a demand arriving every morning, unanswerable for roughly half the intended users, and what it collects is the answer they believe is expected |
| Inferring it | `NEURODIVERGENCE.md` §6.8, cited at `IDEA-CHORES-a-chore-belonging…` | *"You have not completed anything for three days, are you away?"* is the refused shape, and it is the obvious next feature |

**What is left after all five refusals is a mechanism that removes today's demand, leaves no trace, and
requires nothing of the ill person.** That is `Chores/Decline` exactly, driven by somebody else. The
model already has it. Only the screen is missing.

---

## 6. What the app must not do, on this day specifically

Restated here because an illness brief is the single most likely context in which each of these gets
proposed as a kindness.

- **No notification of any kind.** Not a "hope you feel better", not a "your board is waiting", not a
  parent alert that a child's board went untouched. The refusal is
  [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) and it **does not depend on the
  transport**: `NEXT-WAVE.md:241-249` names ntfy, Gotify, a Home Assistant webhook, a Telegram bot and
  a nightly digest e-mail specifically, because D15 argues against Web Push and an agent will reason
  the refusal does not reach a `curl` to an ntfy topic. It does.
- **No wellness anything.** No symptom log, no temperature, no "how are you feeling", no mood faces.
  `IDEA-CHORES-a-quiet-day…:74` names five faces as `NEURODIVERGENCE.md` §6.1 and says *"If a third
  state is ever proposed, that is the moment this became a mood tracker."* A health record about a
  child on a household LAN box is a different product with obligations this one has not taken on.
- **No streak freeze, repair, or illness exemption.** [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md),
  Scope. *"If a mechanic needs a freeze to be humane, the mechanic is wrong."*
- **No catch-up list, no "you missed three days", no backlog count**, and — the sharper form — **no
  event that could feed one**. `PERIODS.md:116`.
- **No parent-facing record of it.** Not "Emily was ill Tuesday", not a count, not a calendar mark.
  `NEXT-WAVE.md:232-240` refuses any parent-facing view of how a child is doing, and adds the reason
  that lands hardest here: *"during burnout a chart presents lost capability as declining effort."*
- **Nothing that makes her tap to be excused.** The whole point.

---

## 7. Requests for a decision — not proposals

Each of these needs the owner, because each either relaxes something already decided or answers a
question the corpus has deliberately left open. None is written as a design.

### 7.1 May a parent see and act on a child's board?

**The question.** §5.1 shows the backend already authorizes it and no screen offers it. Building the
screen is small. But it creates something Varde does not currently have: **a place where an adult
looks at a child's board.**

**Why it is not obviously fine.** `NEXT-WAVE.md:232-236` refuses *"any parent-facing view of how a
child is doing"* and predicts it *"will be proposed the day the parent home exists, in good faith, as
'just so I can keep an eye on things.'"* A screen showing Emily's six cards is one CSS change from
showing which of them are done. The refusal is about trends and comparisons rather than about today's
cards — but the seam is exactly here.

**What makes it survivable, if the answer is yes.** The screen would have to be shaped as an
*action surface*, not a status surface: cards with a decline control and no done/not-done colouring, no
count, no history, no second member on the page. `BoardEntry.IsDone` is already on the wire
(`Board.cs:87`) and would have to be deliberately not drawn — which is the kind of restraint that
survives one review and not three.

**The narrower alternative worth pricing against it.** A single control on a member's row in the
parent's family view — *«Tøm tavla i dag»*, one tap, fans out a `Decline` per due chore — which clears
the demand without ever rendering a child's board to an adult. It sends N commands from one tap, and
`DeclineValidator` refuses none of them (`Decline.cs:100-104`), so there is nothing to reconcile. It is
also strictly less code than a board screen.

**What I am not doing is picking.** The first is more honest and more dangerous; the second is safer
and blunter.

### 7.2 Does per-member absence exist — and if so, `PERIODS.md` currently says no

**The contradiction is live in the corpus and this brief walks straight into it.**

- [`PERIODS.md:117-119`](../design/PERIODS.md) refuses per-member periods: *"modelling it produces a
  per-member absence record — which is an excuse note, and an excuse note is a compliance surface with
  a kind face."*
- [`IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md`](../backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)
  proposes `Household/Members/Away` — two dates, no history — and names *"a child ill for three days"*
  as an instance.

Both are reasoned. Neither cites the other. **They cannot both be built.** The backlog record's own
"what would make this a bad idea" concedes the first argument almost verbatim (*"It is an attendance
record of a child, however carefully shaped"*) and then argues the two-dates shape is enough defence —
which is `PERIODS.md`'s objection and its answer sitting in two files that have never met.

**Illness sharpens it in the one way that might settle it.** The backlog record's closing bullet:

> Ill at home and away at farmor's are the same to the board and completely different in the kitchen.
> Collapsing them is what keeps this to two dates; it also means the app will show «borte» about a
> child asleep upstairs with a fever, and somebody will want a second word within a month. Adding one
> is how this becomes a status field.

So the decision is not really *"per-member absence: yes or no"*. It is: **is the thing the household
needs a fact about where a person is, or a way to clear one person's demands for one day?** Illness
only ever needs the second. Farmor's-for-a-week needs the first, and needs it because the *table still
has to be set* — which is a fact about the household's work, not about the child.

⚠️ If the answer is "the second only", then §5.1 is the entire feature and `Household/Members/Away`
should be marked as deferred with this reasoning attached, rather than left looking merely unbuilt.

### 7.3 May a household task's day be moved?

§3.2. There is no command that changes `DueDate` and no way out of the overdue band except completing
or dropping. Adding one is a small slice and it is **not obviously a values question** — but it is
adjacent to one, because *"move it to Friday"* and *"it was never really due Tuesday"* are the same
gesture, and a task whose date can slide indefinitely is a task with no date wearing a date's clothes.

The narrow version the corpus would likely accept: a `Postpone`-shaped command carrying a new
`DueDate`, appending `TaskRescheduled(DueDate)`, with `Register` projecting `Due` from both events —
and **no count of how many times a task has moved**, in exactly the shape `MemberSetAside` uses.
Whether the household wants that at all is the owner's call, and the counter-argument is real: the
household may simply want to drop the task and re-add it, which is two taps and leaves the record
honest.

---

## 8. Follow-ups, shaped like backlog records

### 8.1 `DEFECT-PEOPLE-a-parent-cannot-clear-a-childs-board`

🔴 **The one help an ill day needs is authorized in the validator and offered by no screen.**

| | |
|---|---|
| **Module · Feature · Slice** | `Chores/Decline` (no backend change) + a new React surface. The screen's home is the decision in §7.1: either `Chores/Board` gains a parent-side page mounted in `AppShell.tsx`, or `Progression/Profile/FamilyView.tsx` gains one control per member row |
| **What is true today** | `Decline.cs:106-111` accepts `session.IsParent` against another member's id; `:94-99` calls this *"exactly the help a low-capacity day needs"*. `BoardPage.tsx:113,302` sends only the signed-in member's id, and `Board.ForMember`'s only two callers both read `useSignedInMember()` |
| **Done when** | A parent, on their own device, can clear a named child's due chores for today, and the child's board reads *«Ingenting står på tavla i dag»* without her having touched anything |
| **Verify by** | The reachability check [`general.md`](../../.ai/rules/general.md) asks for and no gate can: name the screen, the control, and the role of the human who taps it. Plus `for_boardState` coverage that the cleared board lands on `isBoardBare` and not on `isDayComplete` |
| **Deliberately does not model** | Illness. Nothing anywhere records *why* the board was cleared, and no new event type is introduced — this is `ChoreSetAsideForToday` on the child's own stream, indistinguishable from her own tap, which is the point |
| **Size** | Frontend only. One page or one control, plus its state module |

### 8.2 `IDEA-HOME-a-household-task-cannot-be-moved-to-another-day`

🟡 **The only exits from an overdue task are doing it and deleting it.**

| | |
|---|---|
| **Module · Feature · Slice** | `Planning/Tasks/Postpone` *(new, state change)* + `Planning/Tasks/Register` (the read model gains a second source for `Due`) |
| **What is true today** | Five task commands, none carrying a `DueDate` except `Add`. `Register.cs:33` is `[FromEvent<TaskAdded>]` and `Due` at `:38` has no `[SetValue]` beside it, so `Reopen` restores the original date and lands the task straight back in the overdue band |
| **Done when** | A dated task can be given a different day without losing its note, its owner or its history, and the parent home's bell chip clears |
| **Verify by** | `for_DueDate` is unaffected — the concept is already right. A projection spec that a rescheduled task's `Due` follows the later event, and a `taskBoardState` spec that it leaves the overdue band |
| **Deliberately does not model** | **No count of postponements, ever.** No "moved 3 times", no original-date memory, no chip. The read model holds one `Due`, in the shape `MemberSetAside` holds one date per chore |
| **Blocked on** | §7.3. It is a small slice and a real question |

### 8.3 `AUDIT-PLATFORM-the-second-authorized-caller-nobody-walks`

🟡 **A command can be reachable, correct, and still have an authorized path no person can walk.**

| | |
|---|---|
| **Module · Feature · Slice** | None — this is a sweep, and its home is [`DEFECT-PLATFORM-commands-nobody-can-reach.md`](../backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md) as a third question added to its method |
| **What is true today** | That record's method asks *does a `.tsx` import the proxy*, which cannot see §5.1. `Chores/Decline` is listed ✅ closed at `:336` and the parent-on-behalf half has no caller |
| **Done when** | Every validator whose ownership rule is `session.Is(x) \|\| session.IsParent` has been checked for a screen that supplies somebody else's id, and each absence is recorded as either a defect or a deliberate omission. `Chores/Complete` is the obvious second case — a parent completing a chore on a child's behalf is [D10](../Decisions/DECIDED-D10-a-decline-is-free.md)-adjacent and I did not check whether any screen offers it |
| **Verify by** | ⚠️ **Run it by validator body, not by command name**, and prove the pattern against `Decline.cs:109` as the known-positive before believing any empty result |
| **Deliberately does not model** | Nothing. It is an audit |

### 8.4 A note for whoever builds `IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore`

🟡 Not a new record — a line to add to the existing one. **A fortnight of household illness is the
input that makes «Denne har stått på tavla i fire uker uten å bli gjort» wrong**, because the chore
was fine and the people were not. Decide before building whether a declared period suppresses the
counting, and write the answer into the `<remarks>` rather than into a design document. `Periods.InForceOn`
is already available at the query edge (`Board.cs:136-138` is the worked example) so the suppression is
cheap; what is not cheap is discovering the interaction after the line has said the wrong thing once.

---

## 9. What I did not check

- **Nothing was run.** No build, no specs, no lint, no browser, no stack. Every behavioural claim is a
  reading of source. The streak walkthrough in §2.3 is arithmetic over `CompletionLog.cs:97-109` and
  has not been executed.
- **I did not mutation-prove anything.** The claim that a parent cannot reach a child's board rests on
  an import enumeration (two callers, both `useSignedInMember`), not on a planted defect. The honest
  label is *not verified by mutation*, not *proven absent*.
- **I did not sweep the other `session.IsParent` validators.** §8.3 proposes it. `Chores/Complete` in
  particular carries the same ownership rule and I do not know whether any screen offers a parent
  completing on a child's behalf.
- **I did not read `NEURODIVERGENCE.md` end to end.** It is 122K. I read §3.4's failure table (line
  723), §4.11's streak argument (1340-1375), and the passages the backlog records quote. There may be
  a section addressing illness directly that my grep for illness words did not reach because it uses
  different vocabulary — *capacity*, *shutdown*, *burnout* — and I did not enumerate those.
- **I did not read `UX.md`** beyond what other files quote from it. The brief asked for it and I spent
  the budget on the code instead, on the principle that a design document is the weaker evidence here.
- **I did not check whether the household's actual seeded members have PINs.** It matters: if Emily has
  no credential ([D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md), and
  `SignIn` signs a credential-less member in on selection alone per
  [`CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](../backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md)), a parent
  can already tap her avatar on the wall tablet and decline six times as her. That is a real workaround
  and it is impersonation, which is a different objection from unreachability. I read the credential
  *rules* and not the seed.
- **I did not verify the Norwegian locale beyond the four strings I quote** (`no/chores.ts:132,136-137,176`
  and `no/progression.ts:16`).
- **I did not check `Calendar`.** An ill parent has appointments, and `Calendar/Events/Cancel` and
  `Reschedule` both exist, but I did not walk what a missed non-cancelled event does to the agenda or
  whether anything marks it. If any surface says something about an event that came and went, it belongs
  in §3 and is not there.
- **I did not check the resting/ambient screen.** `Household/Members/Listing/AmbientClock.tsx` exists
  and [`IDEA-PLATFORM-the-wall-tablet-shows-a-sign-in-screen-all-day.md`](../backlog/IDEA-PLATFORM-the-wall-tablet-shows-a-sign-in-screen-all-day.md)
  is open; what a hallway tablet displays all day to a child home ill is a real question I did not open.
- **The tree moved under me.** Five agents were writing in worktrees off this checkout. Every citation
  is `43ba49d`'s and any of them may have moved by the time this is read; the file-and-line form is so
  that a wrong line number is visibly wrong rather than quietly stale.
