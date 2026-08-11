# What the app owes a child who stops

Design research on the variable the corpus has never modelled: **absence**. Every decision in
`Planning/Decisions/` is about a child who is engaged — the ladder she climbs, the board she taps,
the balance she spends. This asks what happens on the days she does not.

> ⚠️ **Established by reading the tree at `3e58574`. Nothing here was verified by running anything.**
> No `dotnet build`, no `dotnet test`, no `yarn` gate, no browser, no stack, no Docker. Every claim is
> a citation to a file and line I opened, or reasoning labelled as reasoning. Where a claim rests on
> an absence I say which pattern I ran and which known-positive proved it, because
> [an unproven grep returning zero is this project's most expensive instrument](../../.ai/rules/general.md).
>
> ⚠️ **One instrument failure inside this pass, recorded because it is the exact trap the rule
> names.** Searching for «…fire uker uten å bli gjort» across `Source/`, `Planning/` and `.ai/` with
> `--include='*.cs' --include='*.ts' --include='*.tsx'` returned **zero everywhere** — and I nearly
> wrote down that the corpus does not contain the sentence either. The `--include` filters had
> excluded every `.md` file in the search. Re-run without them, the phrase is in **eight** corpus
> files. The Source half of the answer was right by accident. A filter is part of the pattern.

This is the sibling of [`2026-08-11-what-breaks-when-she-is-ten.md`](2026-08-11-what-breaks-when-she-is-ten.md),
which holds the *age* axis — one child, six years, and what has already aged out. It covers the
outgrowing case thoroughly (the reward ladder is spent in a fortnight, the level ceiling arrives at
eight or nine, the household shell has no door) and I do not repeat any of it. Where my question
meets it, §1.3 says so and defers.

---

## 0. The short version

**The app owes her nothing, and it already pays it.** Almost every number in Varde is indexed on an
**act**, not on a **date**, so a member who stops simply stops adding rows and everything else holds
still. She comes back to the app she left: same level, same bar, same board, same twelve rows of
what she did, same kroner owed, same tile in the same place on the picker. That is not an accident
and it is not luck — it falls out of D3, D14 and the shape of `MemberStanding`.

**Two things in the tree are functions of elapsed time and are attached to a person.** Only two.

| | Where | Who sees it | Ruled? |
|---|---|---|---|
| **The streak** falls to zero and stays there | `CompletionLog.cs:97`-`109` | her, and `/parent/family` | **Yes** — [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md). Off by default, computed never stored, nothing announced |
| **A dated household task she owns turns overdue**, sorts to the top of a shared board and carries her name on a chip | `Planning/Tasks/Board/Board.cs:32`, `:147`; `TaskBoardView.tsx:135`, `:180` | her, and everyone, at `/house/tasks` | **Partly** — `NEURODIVERGENCE.md:1408` keeps the overdue tone for `HouseholdTask` on the ground that "a real `DueDate` exists and somebody actually promised something". That ruling predates the task board being put on a child's shell |

Everything else — level, experience, earnings, the board, the ladder, routines, the reward catalogue,
the picker, notifications — is invariant to how long she has been away. I checked each and the
evidence is in §1.

**So the answer to the sharp question is: yes, in exactly two places, and one of them is already
ruled.** The second is §2, and it is the whole of what I would look at.

**What I would build: nothing.** Three of the four scenarios in the brief are already answered by
the model, and the fourth — she leaves the household — has two backlog records with the shape worked
out and needs an owner's decision rather than an agent's design. What this report adds is §3: a
precise account of **which absences are structural and which are only unbuilt**, because the corpus
uses those two words interchangeably and they are not the same guarantee.

---

## 1. What the app does today, per scenario

### 1.1 She stops for a week, a month, a season — and comes back

**What the app does: nothing at all.** Verified surface by surface:

| Surface | On day 1 of absence | On day 90 | Established by |
|---|---|---|---|
| Level, experience, XP bar | unchanged | unchanged | `MemberStanding.TotalExperience` is `[AddFrom<ChoreCompleted>]` only; `CurrentLevel()` is a pure function of it — `Standing.cs:66`-`71`, `:113`. No event in the tree subtracts (see the event census below) |
| Her board | unchanged | unchanged | `Board.ForMember` is computed fresh from a weekday mask, the catalogue and her level — `Board.cs:119`-`250`. Nothing reads history except "have I done this today" |
| Locked teasers | unchanged | unchanged | same composition, `Board.cs:233`-`247` |
| Money owed | unchanged | unchanged | `Owed()` is `earned − paid out − claimed`, all three monotonic — `Standing.cs:129`-`130` |
| Savings bars | unchanged | unchanged | `ProgressTowards` is `TotalEarned / Price` per [D14](../Decisions/DECIDED-D14-a-savings-bar-measures-total-ever-earned.md) — monotonic by construction |
| "What I have done" list | same 12 rows | same 12 rows | `MemberDone` is capped by **count**, never by a window, and **no row carries a date** — `Done.cs:13`, `:62`, `:92` |
| Her tile on the picker | unchanged, same position | unchanged, same position | `MemberPicker.tsx:433`-`446` renders avatar + name and nothing else; ordering is role then name, `:177`-`186` |
| Her inbox | at most a settlement notice | at most a settlement notice | a Child's audience is `Subject` (settlements about her) and `Household` (somebody joined) — `NotificationKind.cs:96`-`101`, `:150`-`157`. `ChoreCompleted` and `RewardClaimed` are `Parents`-only, so nothing piles up |
| The streak | 0 | 0 | `StreakOn(today)` returns 0 the first morning nothing is done — `CompletionLog.cs:97`-`109` |

**What her return actually reads like.** If she never took the streak on — the default — she opens
the board and it is exactly as she left it. If she did take it on, the flame is cold and the caption
is «**Ingen rekke ennå**» (`Locales/no/progression.ts:16`) — *"no streak yet"*, the **not-started**
phrasing, not a loss phrasing. `StreakFlame.tsx:44`-`46`: *"Zero is a cold flame with no number and
no red — 'not started', never 'you failed'."*

✅ **And the `atRisk` nudge does not exist.** `StreakFlame` declares an `atRisk` prop that dims the
flame and, per its own docstring, adds *"a keep-it-going affordance"* (`StreakFlame.tsx:21`, `:47`).
Grepped for callers across every `.ts`/`.tsx` in `Source/Varde`: **five hits, all inside
`StreakFlame.tsx` itself.** *Pattern proof:* the same grep for `days=` finds the three real call
sites (`BoardView.tsx:288`, `ProfilePage.tsx:180`, `FamilyView.tsx:148`), so it can find a caller
when there is one. The one control in the app that would say *"do something today or lose it"* is
unwired.

**What the parent sees: nothing, and that is decided.** Her card on `/parent/family` shows
*Done today* = «0» (`FamilyView.tsx:160`-`163`), which is what every member's card shows before
anybody starts, on every morning of the year. Her row stays in the payout queue with «Venter siden
{date}» (`PayoutQueueView.tsx:144`) — a **date**, not a duration, on a parent-only query
(`Queue.cs:79`). Nothing fires: all four `NotificationKind`s are acts, all four reactor handlers are
`[OnceOnly]` on an event (`NotificationReactor.cs:52`, `:70`, `:84`, `:103`), and there is no
scheduled job anywhere.

⚠️ **So the app cannot tell a parent that a child has stopped, and will not.** That is
[D18](../Decisions/DECIDED-D18-helping-is-not-monitoring.md) and
[`NEXT-WAVE.md:314`-`319`](../NEXT-WAVE.md) working as designed — the refusal of *"any parent-facing
view of how a child is doing"* is exactly a refusal to detect this. Worth stating plainly in one
place, because it is the single most likely thing to be proposed as a kindness: **noticing that a
child has stopped is a household's job, not the app's, and every mechanism that would do it fires
identically on a child who is ill, a child who is bored, and a thirteen-year-old who is finished
with it.** The app cannot tell those apart. A person in the kitchen can.

### 1.2 She opts out of the game but stays in the household

**Already built, already hers, and the ten-report established it** (`§3.1`) — I re-read the
mechanism rather than the note. `UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)` opens the
whole catalogue to a levels-off member, and every composition passes the flag: `Board.cs:210`,
`Showcase.cs:140`. The switch is on her own `/progress`. Nothing here decays; nothing to add.

**What I add: the opt-out set is per-*mechanic*, not per-*participation*.** There are thirteen
member preferences (`Preferences.cs:227`-`240`): `Celebration`, `Motion`, `Palette`, `TimeDisplay`,
`Steps`, `BoardCap`, `BoardOrder`, `ShowLevels`, `ShowStreak`, `ShowLockedWork`, `ShowMoneyWaiting`,
`TickSteps`. None of them says *"I am not doing chores at the moment"*. The nearest thing is
`BoardCap`, and it **cannot express an empty board**: `BoardCap.Nothing = 0` means *"no cap was ever
stated"* and falls through to `Default = 6` (`Preferences.cs:167`-`172`).

⚠️ **I think that absence is correct and I want to say why, so nobody builds the switch.** A member
setting her own board to empty is a decision about what the household expects of her, taken silently,
on a settings panel. `Preferences.cs:184`-`186` draws exactly this line: every field there is
*"all of it presentation, none of it changing what anyone owes anyone."* An "I'm out" toggle crosses
it. The existing answer — a parent retires or reassigns the chore (`Chores/Retire`, `Chores/Amend`
carries `AssignedTo`, `Amend.cs:138`) — costs a conversation, which is the point, and matches
[§3.3 of the ten-report](2026-08-11-what-breaks-when-she-is-ten.md): *everything that should change
as she grows must change because somebody in the household decides it, out loud.*

### 1.3 She outgrows it

Held entirely by [`what-breaks-when-she-is-ten`](2026-08-11-what-breaks-when-she-is-ten.md) and
[`IDEA-CHORES-the-ladder-is-authored-to-fifteen…`](../backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md).
I add exactly one sentence, and it is a constraint on anything built for §1.1:

⚠️ **Outgrowing and stopping are the same event from the model's side.** Both are *"no more
`ChoreCompleted` on this stream"*. There is no field, event or signal anywhere that distinguishes
them — I looked, and the reason is structural: the only member-lifecycle event in the tree is
`MemberJoinedHousehold` (§1.4), and nothing else records a state of the person. So **any mechanism
that responds to a gap responds identically to a thirteen-year-old who is done and a seven-year-old
who has had a bad fortnight**, and it will be tuned by whoever built it against whichever case they
had in mind. That is the strongest single argument against building anything here, and it is
independent of tone.

### 1.4 She leaves the household — moves out, or between two homes

**Nothing exists, and the shape is already written down twice**:
[`IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house`](../backlog/IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md)
(`StepBack`/`Rejoin`, `Listing.Member.IsHere`) and
[`IDEA-PLATFORM-a-child-can-leave-with-her-own-history`](../backlog/IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md)
(one export endpoint). Both records are accurate against the tree today; I re-verified their load-
bearing claims rather than citing them:

- **No lifecycle event but joining.** Census of `[EventType]` records: **55** distinct names, of
  which the only member-lifecycle facts are `MemberJoinedHousehold`, `MemberPinSet`,
  `MemberPinCleared`, `MemberPresentationSet`. *Pattern proof:* the same grep lists
  `MemberJoinedHousehold` and `ChoreRetired`, so it finds both member events and retirement-shaped
  events when they exist. There is no `MemberLeftHousehold`, no `MemberSteppedBack`, no archive flag.
- **No `IsActive` on the listing.** `Member` is `(Id, Name, Avatar, Role, RequiresPin)` and nothing
  else — `Listing.cs:33`-`41`, read in full.
- **No export.** The only plain endpoints in the whole host are `/api/identity/{sign-in,sign-out,me}`
  (`IdentityEndpoints.cs:64`-`66`), the ICS feeds (`IcsEndpoints.cs:71`-`72`) and health
  (`HealthEndpoints.cs:59`-`60`). *Pattern proof:* `MapGet|MapPost` finds all seven, so it would find
  an eighth.
- **The credential is structurally off the wire.** `MemberCredential` has no query method, therefore
  no route and no proxy — the export record's central claim, and it holds (`slice.md` invariant 10).

**What I add — three consequences nobody has written down:**

1. ⚠️ **A departed member's assigned chores become invisible to the whole household, silently.**
   `Board.ForMember` selects `chore.AssignedTo == memberId || chore.AssignedTo == MemberId.NotSet`
   (`Board.cs:196`-`199`). A chore assigned to a member id that no living member holds matches
   nobody, so it is on **no board at all** while remaining un-retired in the catalogue. Nothing
   reports this. Read against the stale-chore idea, it is worse than it looks: such a chore is
   *permanently* "never done", so the proposed «Denne har stått på tavla i fire uker uten å bli
   gjort» would flag chores that have not been on any board at all — a true sentence about a
   different situation. Whatever `StepBack` eventually looks like, **it has to say what happens to
   the chores pointed at her**, and neither backlog record does.
2. **Her tile stays on the front door, forever, in the position a seven-year-old navigates from
   memory.** Already the headline of `IDEA-PEOPLE-…`; I confirm it from the code path —
   `AllMembers` is unfiltered `collection.Observe()` (`Listing.cs:59`-`60`) and `MemberPicker`
   renders all of it.
3. **Her card stays live on `/parent/family` with a *Done today* of «0» that recomputes every
   morning** (`FamilyView.tsx:160`-`163`, `Profile.cs:292`). A departed member is the one case where
   that cell stops being "before she started today" and becomes a standing statement.

**Two homes is decided, and decided against, in code.** `Declare.cs:30`-`33`:

> *"There is no per-member period and there must not be one. «Emily is at her grandparents» is a
> different thing, and modelling it produces a per-member absence record — which is an excuse note,
> and an excuse note is a compliance surface with a kind face."*

That is the sharpest sentence in the tree on my question and it settles the shared-custody case: the
household may declare *itself* away (`PeriodKind.Borte` empties every board, `Periods.cs:80`,
`Board.cs:140`-`143`), but a person may not be declared away. I agree with it and note the cost
honestly: in a two-home arrangement the board is wrong for one child half the time, and the only
sanctioned fix is the weekday mask — a chore scheduled for the days she is here.

---

## 2. The one place where stopping accumulates

`Planning/Tasks` is the only module in the tree where not-doing produces a growing artefact, and it
is on a screen a child can open.

**Established by reading the path end to end:**

- `TaskBoardEntry.IsOverdue` is `task.Due.IsOverdueOn(today)`, computed at the query edge
  (`Board.cs:32`, `:168`).
- `Ordering.Ordered` sorts **overdue first, longest-overdue first** — `OrderByDescending(IsOverdueOn)`
  then `ThenBy(Due.Value)` (`Board.cs:147`-`150`), documented at `:136`-`139` as *"the thing that has
  been late longest is the thing the household is most likely to have stopped seeing."*
- The card draws an overdue-toned date chip and, beside it, **a chip with the owner's name**
  (`TaskBoardView.tsx:135`, `:180`).
- The board is mounted at `/house/tasks` with `requires: 'member'` (`houseShellState.ts:367`,
  `HouseShell.tsx:453`-`456`), and `/house/*` is *"any signed-in member, child included"*
  ([`react.md`](../../.ai/rules/react.md)).
- A parent may assign a dated task to a child: `Reassign` is `[Roles(Parent, Administrator)]`
  (`Reassign.cs:24`) and takes any `MemberId`.
- The child's exits are **Complete** and **Move the date**. `Drop` and `Reassign` are behind
  `canManage` (`TaskBoardPage.tsx:219` → `isParent(member.role)`).

**This is not a D3 violation and I want to be precise about why.** `NEURODIVERGENCE.md:1393`-`1408`
rules on exactly this tone and keeps it for `HouseholdTask`, on the ground that *"a real `DueDate`
exists and somebody actually promised something"*, while dropping it for chores. The reasoning is
good and the chore side of it is honoured perfectly (`Board.cs:24`-`30`).

⚠️ **What has changed since that ruling is who is looking.** The design corpus reasoned about the
task board as the adult half — `TaskBoardEntry`'s own remarks say so (`Board.cs:22`-`25`: *"This
board is the adult half of the app"*), and `TaskBoardPage.tsx:52` still describes itself as being
*"on `/parent/tasks` rather than in the household shell"*. **That sentence is stale**: the same
component is mounted at `/house/tasks` as well, and `houseShellState.ts:34`-`38` records the reason —
`Add`, `Complete` and `Reopen` admit a Child and *"the only screen was `/parent/tasks`, so she could
not write one, tick one or undo a mistaken tick."* That was a reachability fix and it was right. But
it moved an overdue surface onto a child's shell, and **the ruling that permits the overdue tone was
not re-read at that point** — I found no record that re-examines it (searched `Planning/**.md` for
`overdue`; the hits are all older than the house-shell pill and all discuss the *chore* board or the
adult task board).

**Where it bites for a child who has stopped, specifically:** her exits both require her to be
present. Completing requires doing the thing; moving the date requires opening the app. The design
already spotted half of this — `TaskBoardView.tsx:200`-`204` deliberately leaves *Move* outside the
`canManage` fence *"[or] this would leave a child with no exit from an overdue row that is not lying
that the thing was done"* — but an exit that costs a tap is no exit for the person whose whole state
is "not tapping". The remaining exit is a parent's `Drop` or `Reassign`, which exists and is the
right answer.

**Recommendation: build nothing; check one thing and write one sentence.**

- The thing to check, and it is a live question rather than a defect: **should `Reassign` be
  reachable from D18's helping surface?** D18 gives an adult *"the two controls that reduce demand —
  decline on her behalf, complete on her behalf"* on a child's **chore** board. Taking a stale dated
  task off her is the same act on the other board, by the same argument, and the command already
  admits the caller. That is a decision, not an implementation — §4.1.
- The sentence to write is in `NEURODIVERGENCE.md` §4.13 or beside `TaskBoardEntry`: the overdue tone
  is kept for `HouseholdTask` **because an adult set a date**, and the corollary is that the person
  who set it is the person who should be able to unset it. Today a child can be given a date she
  cannot remove.

⚠️ **And it is the one place `NEXT-WAVE.md:313` is inexact.** The seasons refusal rests partly on
*"the return cost is already zero, because nothing decays, expires or turns red."* Nothing **decays**
— true, and I verified it exhaustively in §1.1. Nothing **turns red** is false in exactly one place:
`tone='overdue'` on `/house/tasks` is the orange escalation channel (`TaskBoardView.tsx:103`,
`:135`; the corpus itself calls it *"bell icon, orange tint"*, `NEURODIVERGENCE.md:1395`). **This
does not weaken the seasons refusal** — that argument stands on D3 and D11 without the sentence — but
the sentence is quotable and will be quoted, so it should say *"nothing about a member decays or
expires; a dated household task is the one thing in the app that changes colour with the calendar."*

⚠️ **A second correction to my own brief, and to the corpus it cites.** The brief attributes *"nothing
decays, expires or turns red"* to `.ai/rules/general.md`. It is not there — grepped `.ai/rules/*.md`
for both `decays, expires` and `turns red`, zero hits, against a known-positive of the same pattern
returning `NEXT-WAVE.md:313`. The sentence lives only in `NEXT-WAVE.md` §4.

---

## 3. Structural, or merely unbuilt? — the section that matters

This project holds that *an absence must be structural, not remembered*. Reading the tree for my
question, **there are three grades of that guarantee here, and the corpus calls all three
"structural."** Distinguishing them is the most useful thing in this report, because each grade
costs a different amount to undo and only one of them is safe to rely on.

### Grade 1 — the fact does not exist

Nothing can reconstruct it, ever, from anything.

| Absence | Mechanism | Cite |
|---|---|---|
| No quality, rating or stars on a completion | `ChoreCompleted` has no such property and never did | [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) |
| No negative experience, no fine | No event in **55** subtracts from any of the four `MemberStanding` totals; all four are `[AddFrom<…>]` | `Standing.cs:66`, `:82`, `:92`, `:102` |
| No plan-adherence score in Kitchen | `DishMade` carries no link back to the plan | `domain.md` |
| **No count of declines** | ⚠️ **I set out to disprove this and it holds.** `MemberSetAside`'s children are keyed on `ChoreId`, so a member who declines the same chore every day for a month leaves **one** entry carrying **one** date — the latest. There is no per-decline row to count | `Decline.cs:145`-`152` |
| No streak history | `StreakOn` is computed and never stored; there is no read model of past streak lengths | `CompletionLog.cs:92`-`96` |
| No "not done" for chores or routines | There is no completion-refused event and no missed-step event | `Board.cs:24`; `CompleteStep.cs:226`; `StepRevelation.cs:29` |

These are the real guarantees. Undoing one requires a new event or a new projection — *"a deliberate,
visible act rather than a one-line addition"* (`Decline.cs:157`).

### Grade 2 — the fact exists in a read model; only the question is missing

The data is materialized and one `.Count()` or one LINQ expression away. What stops it is that
nobody wrote the query.

| "Absence" | What actually exists | Cost to undo |
|---|---|---|
| **"There is no catch-up list."** `Board.cs:24`-`30` | `MemberCompletionLog.Completions` holds **one dated row per completion**, forever (`CompletionLog.cs:70`-`75`). Every chore's `Schedule` is in `ChoreDefinition`. "Which scheduled days had no completion" is a set difference over two things already in memory inside `Board.ForMember` | **one expression** |
| **"There is no completion rate."** `Profile.cs:45`-`49` | Same two inputs. `StreakOn` already builds `Completions.Select(c => c.CompletedOn).ToHashSet()` (`CompletionLog.cs:99`) — the exact set a heat map or a rate needs | **one expression** |
| **"There is no last-active date."** | `Completions.Max(c => c.CompletedOn)` | **one expression** |
| Every member's declines are private | `MemberSetAside` has no query method, so no route and no proxy (`Decline.cs:162`-`166`) — but the documents are in Mongo and a `[Roles]` static on the read model publishes them | **one method** |

**This is not a criticism — Grade 2 is unavoidable for completions**, because the dated log is what
the "already done today" rule, the streak and the payout queue are all computed from, and per
`IDEA-PLATFORM-every-screen-reads-every-completion-ever` it may not be pruned. The point is that the
sentence *"there is deliberately no state for 'not done'"* means **no stored state**, not *no
derivable state*, and a reader who takes it as the stronger claim will not notice the day somebody
derives it.

✅ **And the tree already contains the fix, in one place, done exactly right.** `Progression/Done`
answers "what have I done" as a list whose **wire shape cannot express a gap**: `DoneEntry` carries
title, experience and kroner and **no date at all** (`Done.cs:13`-`18`), it is bounded by a count and
never by a window (`:62`-`66`), and it has no member parameter so it cannot be pointed at a sibling
(`:101`-`105`). Its docstring is the best statement of my question anywhere in the repository:

> *"A count-capped list is growing content in a fixed frame… a quiet week is not a short list — it is
> the same twelve rows reaching a few days further back, which is invisible because no row carries a
> day. Every row is something that happened; there is no row for a day on which nothing did."*

That is **Grade 1 applied at the query edge**: the browser is handed data from which the gap is
unrepresentable. It is the pattern to copy, and it is currently applied to exactly one surface.

### Grade 3 — the rule lives in a screen

| "Absence" | Where it actually lives |
|---|---|
| A child never sees the household's standings side by side | `/parent/family` is parent-only routing — but see §4.3, the *data* is on six of her screens |
| A child never sees the payout ledger | `[Roles(Parent, Administrator)]` on `PayoutQueueEntry.Outstanding` (`Queue.cs:79`) — a real gate, Grade 2 at worst |
| The board carries no aggregate | composition only |

### The worked example of Grade 1 done deliberately, for exactly this problem

`Upkeep` is the module that had to answer *"this has not happened for a long time"* and it answers it
without letting the house keep score. Every design move is the one my question wants:

- `Elapsed.HasComeRound` returns a **`bool`**, and *"the one thing it will not do is produce a date…
  adding one would hand every read surface in the app a deadline to render — which is the single
  change that would turn this module into the debt ledger it exists instead of"* (`Elapsed.cs:12`-`16`).
- Three weeks past and eight months past are **the same value** — nothing downstream can tell them
  apart (`Rounds.cs:15`-`19`).
- The list is **ordered by name and never by how long it has been**: *"sorting the longest-neglected
  to the top… is a ranking of the household's failures with a neutral-sounding key"* (`Rounds.cs:50`-`55`).
- It returns everything in one call rather than a filtered "needs attention" endpoint, because *"a
  query returning only the outstanding ones is a backlog with an API, and its length is a count of
  what the household owes"* (`Rounds.cs:57`-`61`).
- *"About the object, never about the person, never with a name first and never as a count"*
  (`Rounds.cs:25`).

⚠️ **Note the asymmetry, because it is the finding.** `Upkeep/Rounds` — the most careful staleness
surface in the tree — is `[Roles(Parent, Administrator)]` (`Rounds.cs:77`), so a child cannot reach
it. `Planning/Tasks/Board` — which sorts longest-overdue first and puts a name on the card — is on
her shell. **The two surfaces answer the same question with opposite discipline, and the more
disciplined one is the one she cannot see.** If anything is ever built for §2, `Upkeep` is the
template and `Rounds.cs:50`-`61` is the paragraph to copy.

---

## 4. Requests for a decision, and three defects

### 4.1 Decision — may an adult take a stale task off a child, from the helping surface?

§2. `Reassign` and `Drop` are `[Roles(Parent, Administrator)]` and reachable only from the task
board. D18 established that an adult may open a child's board **to reduce demand** and gave the
chore board two such controls. A dated household task that has gone overdue on a child who is not
using the app is demand she cannot remove, and the parent-side removal exists but lives on a screen
about tasks rather than about her.

| Option | Cost |
|---|---|
| **Nothing.** A parent opens `/house/tasks` in household scope, where overdue sorts first, and drops it | Free. Depends on a parent thinking to look — which is the failure mode D18's own asymmetry argument accepts elsewhere |
| Surface `Reassign` on D18's helping view | A second control on a surface D18 defines *by its control set*. ⚠️ D18's mechanical test is *count the numbers on the screen*; a reassign control adds none, so it passes — but it is a control that **moves work**, and D18 allows only controls that **remove** it. Dropping does remove; reassigning moves | 
| **Recommended:** neither, until the task board has been used | Nobody has used any of this ([`NEVER-RUN-LIVE.md`](../backlog/NEVER-RUN-LIVE.md)) |

### 4.2 Defect — a retracted belief is still load-bearing in `TaskBoardPage.tsx`

**What I established.** `TaskBoardPage.tsx:62` and `:119`-`120` both state *"every observable query
in this application currently settles on an empty set"*. That claim was fixed on 2026-08-10 —
`DEFECT-PLATFORM-observable-queries-return-nothing.md` opens with **✅ "Root-caused and fixed on
2026-08-10. Proven live, side by side, in a real browser."** Four other screens carrying the same
sentence have been corrected in place with an explicit retraction: `CalendarWeekPage.tsx:37`,
`AgendaPage.tsx:46`, `UpcomingPage.tsx:40`, `EventDetailPage.tsx:36`. **`TaskBoardPage` was missed** —
it is the fifth, and it is the one where the belief is doing work.

**Why it matters more here than in the four that were corrected.** At `:117`-`123` the belief is the
stated reason for reading member names off **`Progression/Profile.Everyone`** rather than
`Household/Members/Listing.AllMembers`:

> *"Names are read off `Profile.Everyone` rather than `Members/Listing/AllMembers`, and the reason is
> mechanical rather than semantic: `AllMembers` is an observable query, and every observable query in
> this application currently settles on an empty set. Only the id and the name are taken…"*

Only the id and the name are **used**. What is **sent** is `MemberProfile` for every member of the
household: level, total experience, streak, total earned, total paid out and outstanding balance
(`Profile.cs:74`-`91`). `Everyone` does not apply `Tally.AsSeenBy`, deliberately, so `Owed` is the
real figure for everybody (`Profile.cs:100`-`113`). `Everyone` is `[Roles(Child, …)]`
(`Profile.cs:115`), so this is authorized — it is not a hole. It is a **contradiction of the
principle the same file states**, at `Profile.cs:19`-`23`:

> *"the hidden numbers are not merely hidden — they are not sent. A level a member switched off that
> still arrives in the payload is a level that is one careless component away from being on screen,
> and it is in the browser's memory on a shared kitchen tablet either way."*

**Scope, established by import path** (not by type name): six `.tsx` files import `Everyone`, and
five of the six are mounted in `HouseShell` — `TaskBoardPage`, `CalendarWeekPage`, `TomorrowPage`,
`EventDetailPage`, `AgendaPage`, `UpcomingPage`. Every one of them uses it for `{memberId, name}` or
`{memberId, name, avatar}` and nothing else (read each `useMemo`). `AllMembers` carries exactly
`{Id, Name, Avatar, Role, RequiresPin}` and is `[AllowAnonymous]` (`Listing.cs:33`-`60`).

**I did not fix it.** The one-line change is `Everyone` → `AllMembers` in six files, plus deleting
the retracted sentence in `TaskBoardPage`. ⚠️ Note that the four corrected screens *kept the choice*
while fixing the reason — `CalendarWeekPage.tsx:33`-`35` now argues it on degradation grounds (*"an
empty list costs the owned entries their faces and nothing else"*) — so somebody has already looked
at this and decided to keep `Everyone`. **What nobody has looked at is the payload**, and that is the
part worth raising. Relevant to this report because `Everyone` is the only query in the application
from which a comparison between members can be composed, and it is already in a child's browser on
five household screens.

### 4.3 Defect — `TaskBoardPage`'s own placement comment is stale

`TaskBoardPage.tsx:52`-`54` says the board is *"on `/parent/tasks` rather than in the household
shell"*. It is on both (`AppShell.tsx:424`, `HouseShell.tsx:453`). Two lines. It matters only because
that sentence is the reason a reader would give for why the overdue tone is acceptable here — §2.

### 4.4 Correction — the module roster in `.claude/CLAUDE.md` is missing `Upkeep`

`.ai/rules/general.md`'s module list names eleven: `Household`, `Chores`, `Rewards`, `Progression`,
`Identity`, `Kitchen`, `Planning`, `Calendar`, `Notifications`, `Routines`, `Common`. `ls
Source/Varde` shows `Upkeep` as a twelfth module folder with seven `.cs` files, two `.tsx` and its own
locale file. That paragraph already carries a ⚠️ about having been wrong by three modules once;
it is now wrong by one. ⚠️ And it is the **same failure mode**: `Upkeep` is the worked example of
the exact pattern §3 says an agent should copy, and it is missing from the roster an agent reads
first. I did not edit it — `.ai/` is out of my scope.

⚠️ Also note a name collision waiting to happen:
[`IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md:94`](../backlog/IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md)
proposes a slice called **`Chores/Upkeep`**, written before `Varde.Upkeep` existed. Two things named
`Upkeep` in one tree, one a module and one a slice, is how `Set` came to mean two slices.

---

## 5. What I would build

**Nothing.** Stated as a recommendation rather than a shrug, with the reasoning:

1. **The model already pays what it owes.** §1.1 is not a happy accident of unbuilt screens — it
   falls out of D3's monotonicity, D14's numerator and the act-indexing of every event. A child who
   stops is a child whose stream stops growing, and every number is a function of that stream.
2. **Any mechanism that responds to absence fires identically on the four cases in the brief**
   (§1.3), and the app holds no information that could separate them. A feature that cannot tell
   burnout from boredom from adolescence will be tuned against whichever the author imagined.
3. **The one thing a returning child needs is a board that is worth coming back to**, and that is
   already the highest-stakes brief on the board — item L, a child's door into the household shell.
   Nothing I found competes with it.
4. **The strongest argument against building is the streak's own.** [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md)
   ruled that a mechanic which grows a debt for being away is wrong *in shape*, not in presentation,
   and that *"if a mechanic needs a freeze to be humane, the mechanic is wrong."* Every design I
   sketched for a returning child — a gentle "welcome back", a paused streak, a lower first day, an
   easier first card — is that mechanic wearing a kind face. **The one that survives is doing
   nothing**, because doing nothing is what makes stopping cost nothing, which is the property the
   whole product is named after.

**If something is ever built here, the shape it must have** — from `Upkeep`, which solved the same
problem for objects: a **boolean, not a duration**; about the **object**, never the person; **ordered
by name**, never by how long; **everything in one call**, never a filtered "needs attention" list;
and **parent-only**. Check any proposal against D3 (*nothing decreases, nothing ranks*) and D11
(*default on what is a record, default off what is a demand*) **before** designing it, because both
refuse on shape and a good-hearted design passes every tone review.

**These must never exist**, filed so the next pass does not derive them in good faith: a "welcome
back" screen; a returning-member grace period; a paused, frozen or repairable streak; a "you have not
been here in a while" notice to anybody; a last-active date on any read model or payload; a per-member
absence declaration (already refused, `Declare.cs:30`-`33`); a re-onboarding flow; and any list of
what a member did not do, on any surface, for any reader.

---

## 6. What is genuinely undecidable without the owner

**Q1. Should the overdue tone survive on a screen a child can open?** §2.

| Option | For | Against |
|---|---|---|
| **Keep it** (status quo) | `NEURODIVERGENCE.md:1408` ruled it; a due date is a real promise; a task board with no lateness is a list | D3 says no overdue flag on a child-facing surface, and `/house/tasks` is one. The ruling predates the pill |
| Suppress the tone when the viewer is a Child | Honours D3 literally | Two members see different truths about one shared object — the thing `Periods.cs:16`-`19` forbids for days |
| Suppress it when the **owner** is a Child | Targets the actual case | A parent then cannot see it either, which loses the one reader who can act |
| **Recommended:** keep it, and give the child the same exit the setter had | Cheapest, and matches `TaskBoardView.tsx:200`-`204`'s existing instinct | Needs §4.1 decided |

**Q2. Is `Profile.Everyone` the right name source for five household screens?** §4.2. The choice was
re-examined once and kept on availability grounds; the payload was not part of that examination. My
recommendation is `AllMembers` on all six, on the principle `Profile.cs:19`-`23` already states.
It is a product-adjacent call because it changes what a screen degrades to.

**Q3. Does a departed member's assigned chore become unassigned, retired, or nothing?** §1.4. Neither
backlog record answers it, and `StepBack` cannot ship without an answer. My recommendation: **nothing
automatic.** An event that retires or reassigns a chore because a person stepped back is the model
learning that a chore belongs to a person rather than to the household, and it would fire on the
babysitter case too. The honest answer is that `StepBack` should make the orphan *visible* on the
chore catalogue — which is the stale-chore idea, arriving for a second, better reason.

---

## 7. What I did not check

- **Nothing was executed.** No build, no test, no lint, no browser, no stack, no Docker, no `.env`.
  Every claim is a read of a file at `3e58574`, or a grep whose known-positive I have named. I edited
  exactly one file: this one.
- **I did not read the specs.** Not one `when_*/`, `for_*/` or `given/` file was opened beyond
  filenames. Several claims in §1.1 — especially "no event subtracts from any total" — may already be
  pinned by a spec I have not seen, and any of them may be contradicted by one. The event census is a
  grep over `[EventType]` declarations, not a read of every handler.
- **I did not settle §3's Grade-2 claims by mutation.** That "a catch-up list is one expression away"
  is a code-reading claim: I read `MemberCompletionLog.Completions`, `ChoreDefinition.Schedule` and
  `Board.ForMember` and satisfied myself both are in scope at the same point. I did not write the
  expression and compile it. It should be treated as *very likely* rather than *verified*.
- **I did not verify §4.2 in a browser.** That `Everyone`'s full payload reaches a child's tab is
  read off `MemberProfile`'s parameter list, `Tally.WithDefaults` and the absence of `AsSeenBy` in
  `Everyone`. The honest confirmation is opening `/house/tasks` as a Child with the network tab open,
  and I did not do it. I also did not check whether Arc's generated proxy trims fields — I do not
  believe it does, and I did not read the generated `Profile.ts` to find out.
- **I did not audit `Kitchen`, `Calendar` or `Routines` for absence surfaces beyond one pass.** I
  read `Routines`' three "nothing counts what was not done" remarks (`StepRevelation.cs:29`,
  `CompleteStep.cs:226`, `Catalog.cs:136`) and `Kitchen`'s `Unattended`/`Usually` date arithmetic
  enough to establish it is about **dishes**, not people. I did not read those screens.
- **I did not check what a child's inbox looks like after a long absence in practice.** The audience
  rules (`NotificationKind.cs:96`-`101`) say a Child receives only settlements and joinings, so
  nothing accumulates; I did not check whether `Digest`'s grouping or `MarkAllRead`'s watermark
  behaves oddly across a long gap.
- **I did not check the Identity lockout across a gap.** `MemberCredential` counts failed PIN
  attempts and `MaxAttempts` exists; whether a lockout ever expires, and therefore whether a child
  who stopped mid-lockout can get back in, is unexamined. It is the one place where "she comes back"
  could fail hard, and I ran out of room.
- **Every claim about what a *person reads*** rests on the Norwegian locale files I opened —
  `progression.ts:13`-`17` and `parent.ts:74` — and on component source for the rest. I did not check
  `en/` against `no/` for any string I quote except those two.
- **The two-homes case is argued from `Declare.cs`'s remarks, not from use.** Nobody has run this app
  in a household, let alone two.
