# What else this could be

Product research, 2026-08-11, against `16c6a6d`. A second ideation pass, deliberately aimed away from
[`2026-08-10-what-varde-should-become.md`](2026-08-10-what-varde-should-become.md) — that report's
five ideas are not repeated here, and one of them has since been refused.

⚠️ **Nothing in this report is verified by execution.** No build, no spec run, no browser, no running
stack. Every claim about the code is reading and grep, and every *"the app cannot do X"* is a search
that failed rather than a defect planted and observed. Where a claim is load-bearing it carries a
`file:line`; treat the rest as a hypothesis with an address.

**Read first:** `.ai/rules/domain.md`, `.ai/rules/slice.md`, all sixteen decision records,
`Planning/design/PERIODS.md`, `NEURODIVERGENCE.md` §6, the open sections of `HOUSEHOLD.md`,
`CALENDAR.md`, `KITCHEN.md` and `ROUTINES.md`, `UX.md` §4, `NEXT-WAVE.md`,
`REFUSED-MONEY-ukelonn-as-an-accruing-balance.md`, and one-line summaries of all 43 `IDEA-*` backlog
records. Inventory taken: 47 commands, 49 events, 44 read models, 26 domain enums. A web pass on
Norwegian household life was run alongside; **it changed four things about decisions already taken**,
which is in *Norway, specifically* and is the part of this report I would read first if I only read
one section.

---

## The shape of the gap

Three observations came out of the inventory before any idea did, and the ranking below is mostly
downstream of them.

**The app's clock runs from *today* to *this week* and then stops.** Every cadence in the model is a
weekday mask or a whole-week interval: `ChoreSchedule` (`Chores/Weekdays.cs:82`), `RoutineDays`
(`Routines/RoutineDays.cs:45`), `RepeatDays` and `WeekInterval` (`Calendar/Recurrence.cs:26`, `:62`).
`Planning/Tasks` is one-shot with an optional `DueDate`. `Kitchen` plans one dish onto one date.
`Calendar` refuses monthly and yearly by name (`CALENDAR.md:307`) and never looks further ahead than
`Horizon.MaximumDays = 90` (`Calendar/Horizon.cs:28`). So the household obligations that recur every
few months — dekkskift, EU-kontroll, pipefeiing, the smoke-alarm battery, the dentist — are
expressible nowhere. `HOUSEHOLD.md:325` names this gap and declares it blocked; §1 below argues the
blocker dissolves under a shape neither of the two candidate designs considered.

**The app knows what the household *does* and almost nothing about what it *is*.** Ten domain modules
— `Calendar`, `Chores`, `Household`, `Identity`, `Kitchen`, `Notifications`, `Planning`,
`Progression`, `Rewards`, `Routines` — and every one of them models an *activity*: chores, meals,
lists, tasks, appointments, routines, notices, money. Nothing models the house, the things in it, the
people outside it, or the year. The nearest exception is a fortnight old and is a feature rather than
a module — `Household/Periods` (`PERIODS.md`), which models *days* — and it is the clearest example
in the tree of what the durable half
[D7](../Decisions/DECIDED-D7-the-whole-household-not-a-kids-chore-app.md) argues for actually looks
like.

**[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) forecloses an entire class of ideas,
and it is worth stating once so the next pass does not spend a paragraph each on them.** Every idea
whose value is *one person telling another person something time-sensitive* is dead on arrival here:
the ask between two adults, the "I'll be late", the "can you take henting", the reminder that the
dugnad is Saturday. Pull-only means the message waits for a screen the recipient chose to open, and a
message that waits is not the feature. This is not an argument against D15 — it is the cost D15 was
bought with, stated plainly, so that ideas 14 and 15 below can be ranked honestly rather than
rediscovered as plausible.

A fourth, smaller one: **`NotificationKind` has four values** — `ChoreCompleted`, `RewardClaimed`,
`RewardSettled`, `MemberJoined` (`Notifications/NotificationKind.cs:24`). All four come from the
chore-and-money half. D15 made the inbox the household's only delivery mechanism, and the four
modules D7 calls the durable half put nothing in it.

---

## The fifteen, ranked

Strength is my read of *how likely this is to still look right in a year*, not of how big it is.

| # | Idea | Strength |
|---|---|---|
| 1 | **Vedlikehold** — the things in this house that need doing again, and when they were last done | strong |
| 2 | **«I morgen»** — tomorrow, told tonight | strong |
| 3 | **A picture of what finished looks like**, taken in this house, stored on this box | strong |
| 4 | **The inbox learns the household** — the durable half puts nothing in the one surface D15 left | strong |
| 5 | **She writes her own Plikt** — a member may put work on her own board | strong |
| 6 | **The ambient board shows the household's day, not the members' scores** | strong — **already answered**, same day, by another report |
| 7 | **Matpakke** — the meal Kitchen does not know exists | medium |
| 8 | **Yearly** — the app does not know anybody's birthday | medium |
| 9 | **How this house works** — the numbers, the codes, the where-it-is-kept | medium |
| 10 | **The week on paper** — a printable sheet for the fridge | medium |
| 11 | **Søppeltømming** as a first-class thing | weak — already expressible |
| 12 | **A code on the object** — QR/NFC where the work is | weak — no phone at seven |
| 13 | **«På denne dagen»** — one day recalled from the store | weak — brushes §6.4 |
| 14 | **The ask** — one adult requesting something of the other | weak — D15 kills it |
| 15 | **Dress for the weather** — boots by the door tomorrow | weak — refuse; see below |

---

## 1. Vedlikehold — the things that need doing again

*«Når skiftet vi dekk sist? Og batteriet i røykvarsleren?»* A short list of the household's recurring
obligations, each holding a cadence and the date it was last actually done, so the house can be asked
what is coming rather than remembered at.

This is the answer to `HOUSEHOLD.md:325` (§5.3, *No recurring tasks*), which is blocked on a choice
between **a template that spawns tasks** and **a task that reschedules itself**. Both candidates fail
for the reason recorded there — the first needs a scheduler a home server has no home for, the second
makes `Tasks/Reopen` ambiguous. **There is a third shape and it is the one this project already
prefers everywhere else: a test, not a generator.** Nothing is spawned and nothing reschedules; the
household records *when it did the thing*, and *due* is arithmetic over that date and a cadence,
computed fresh at the query edge. `CALENDAR.md` §4 makes exactly this call about recurrence and lists
the properties it buys; `HOUSEHOLD.md:183` makes it about overdue.

### The model

| | |
|---|---|
| **Module** | `Household` |
| **Feature** | `Upkeep` |
| **Slices** | `Household/Upkeep/Adopt` (State Change) · `Household/Upkeep/Perform` (State Change) · `Household/Upkeep/Abandon` (State Change) · `Household/Upkeep/Register` (State View) · `Household/Upkeep/Board` (Composed View) |
| **Pure arithmetic** | `Household/Upkeep/Cadence.cs` — `DueOn(lastPerformed, cadence)`, specced under `for_Cadence/when_*/` |

```
UpkeepAdopted(UpkeepTitle Title, Cadence Every, Note Note)   → the upkeep item's own stream
UpkeepPerformed(DateOnly On)                                 → the same stream
UpkeepAbandoned                                              → the same stream
```

**The fact is *"this was done, on this day"* and it lands on the item's stream, not on a member's.**
That placement is the whole design and it is copied straight from `Planning/Tasks`: `TaskCompleted`
carries nothing at all and is appended to the task (`Planning/Tasks/Complete/Complete.cs:62`,
`HOUSEHOLD.md:260-266`). Putting `UpkeepPerformed` on the doer's stream would produce a per-adult
ledger of housework, which `HOUSEHOLD.md` §4 forbids in as many words. **`UpkeepPerformed` carries a
date and nothing else** — no member, no note, no duration.

**Which read models change:** one new projected `UpkeepItem` folding the three events, plus one
composed `UpkeepBoard` that computes due-ness against `IHouseholdClock.Today()`. **Nothing derived is
stored** — `csharp.md`, and `HOUSEHOLD.md:183` for the specific reason a stored overdue flag goes
quietly wrong at midnight.

⚠️ **`UpkeepItem` holds `LastPerformed` as a single last-write-wins date, never a collection of
performances.** That is not an optimisation, it is the same structural move
[D10](../Decisions/DECIDED-D10-a-decline-is-free.md) makes: `MemberSetAside` keys on the chore and
holds *"one entry per chore carrying the latest date, never a row per decline"*, because a stored
history is one `GROUP BY` away from a metric. A list of every time the gutters were cleared is one
`GROUP BY` away from *"we only did this twice in three years"*, and somebody with entirely good
intentions will write that query inside a year. It also sidesteps `slice.md` invariant 8 — with no
`[ChildrenFrom<>]` collection there is no root-total-versus-children collision to get wrong.

`Cadence` is a `ConceptAs<int>` of **months**, not weeks. Weeks is what `Calendar` already has and it
is the wrong unit here: 26 weeks is not six months, and `CALENDAR.md:327` already refuses a 52-week
interval as a stand-in for yearly on exactly this drift argument.

One concept detail, because it is the kind that gets got wrong quietly: `Note` currently lives at
`Planning/Note.cs:15`. Reusing it from `Household` means lifting it to `Source/Varde/Common/`, which
is the escalation `slice.md` prescribes — not importing across modules, and not minting a second one.

### What it comes closest to violating

**[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md), through the word *overdue*.**
D3's scope forbids *"a 'missed' or 'overdue' flag on a child-facing surface"*. An upkeep board is a
list of things the household is late on, and that is the shape D3 exists to keep away from people.

It clears it on two counts, and both are already precedents rather than arguments. First, the surface
is `/parent/*`, and `Planning/Tasks` already computes `IsOverdue` and draws it — `HOUSEHOLD.md:183`
settles that overdue is *"a colour on a screen, computed at read time, and nothing else"*, for adults.
Second, and more importantly, **an upkeep item is about an object, never about a person.** Nobody owns
the smoke alarm. The record has no `MemberId` anywhere on it, so there is nothing for a count to be
grouped by — the same structural protection `MemberSetAside` uses under
[D10](../Decisions/DECIDED-D10-a-decline-is-free.md), where the absence of a query method is the
mechanism rather than the discipline.

It also brushes `PERIODS.md`'s *suppression, never deferral*. It does not violate it, because upkeep
**is** the debt ledger — a house genuinely accrues maintenance whether anybody writes it down or not,
and a chore board genuinely does not. The distinction is that the ledger is about the building.

### Cost

**Five slices**, of which three are trivial state changes. One pure-function file with its specs. One
parent screen, one sheet. No new module, no scheduler, no external dependency.

### What would make it a bad idea

**It is a list that only ever grows redder.** The failure mode is not the design, it is the human one:
a household adopts eleven upkeep items in an enthusiastic evening and by March seven of them are
scarlet, at which point the screen is a monument to the household's failure and nobody opens it again.
I have no evidence for how common that is — it is reasoning, not a finding — but it is the same shape
as the failure `HOUSEHOLD.md:144-150` records for tasks, where `Drop` exists precisely because *"a
board full of things nobody intends to do is a board people stop reading."* `Abandon` is this
feature's `Drop` and it is load-bearing for the same reason.
The mitigations available are all weak — cap the list, sort by soonest, refuse to draw red at all and
say *«snart»* — and none of them is verified by anything. If this is built, the honest thing is to
adopt three items, not eleven, and see whether the screen survives the winter.

The second one: **it is the most obviously useful thing in this report and the least obviously
Varde.** Every home-maintenance app in existence does this. Nothing about it needs an event store, a
household, or a seven-year-old, and it is the one idea here that could be a spreadsheet.

---

## 2. «I morgen» — tomorrow, told tonight

*«Hva skjer i morgen?»* One screen, reachable at bedtime, saying what tomorrow is: what is on the
calendar, what the board will offer, what the plan says for dinner, whether it is a ferie day, and
what has to be in the bag. Nothing on it is new information; all of it is already in the store and
none of it is currently visible before it becomes today.

The corpus's single most-evidenced need is predictability — `NEURODIVERGENCE.md` §1.9 (change,
transition and uncertainty) and §3.5 — and the app's answer to it today is that it will tell you in
the morning. The `Routines` module already names the moment: `Anchor.FørLeggetid`, documented as
*"Teeth, pyjamas, tomorrow's bag by the door"* (`Routines/Anchor.cs:57`). **Nothing tells anybody what
goes in the bag.**

It is also the one form of a reminder that D15 permits, and D15 says so itself: *"A nudge found on a
screen you opened is a fundamentally different object from one that arrives."* Tomorrow, looked up, is
that object.

### The model

| | |
|---|---|
| **Module** | `Calendar` |
| **Feature** | — |
| **Slice** | `Calendar/Tomorrow` (Composed View) |

**No events. No commands. No projections.** `Tomorrow` is a shape-only read model assembled in its
query method from read models that already exist:

| Source | What it contributes | Where |
|---|---|---|
| `HouseholdAgenda.ForDays` / `CalendarDay.ForDay` | tomorrow's entries, recurrence already resolved | `Calendar/Agenda/Agenda.cs:169`, `Calendar/Day/Day.cs:59` |
| `HouseholdPeriods.Current` | whether tomorrow is `Ferie` or `Borte`, and the household's own word for it | `Household/Periods/Register/Register.cs:98` |
| `ChoreDefinition` + `ChoreSchedule.Mask` | what the board will offer, as a count and nothing else | `Chores/Catalog/Catalog.cs:31` |
| `KitchenWeek.ForWeekOf` | the planned dish, if there is one | `Kitchen/Calendar/Calendar.cs:104` |
| `Routine.RoutinesFor` | which routines have steps anchored to tomorrow's cues | `Routines/Catalog/Catalog.cs:170` |

The whole slice is one file, one static query, `[Roles(Child, Parent, Administrator)]`, and a page at
`/house/tomorrow` beside `/house/today`. It is the cheapest strong idea in this report by a wide
margin, because the expensive half — resolving recurrence, resolving periods, resolving the weekday
mask — is already written and specced five times over.

**Two rules have to be written into the file, because both will be undone by a later helpful hand.**
Tomorrow's chore contribution is *a count and the titles*, never a state: there is no `done`, no
`due`, no colour, because nothing about tomorrow can be late. And **nothing about today appears on
it** — the moment yesterday's undone work shows up on tomorrow's screen it is the catch-up list
`Chores/Board/Board.cs:27-28` names as the single most reliable way to turn a chore board into a debt
ledger.

### What it comes closest to violating

**`NEURODIVERGENCE.md` §6.8, *Predicting the user*.** *"You usually do this around 16:00 — shall I
remind you?"* is refused, and a screen headed *"tomorrow"* is one sentence away from it.

It clears it because **every line on the screen is a fact somebody in the household typed**, not an
inference about a person's pattern. §6.8's harm is that *"the moment the app knows your pattern,
deviating from the pattern becomes a thing the app has noticed"* — this screen has no model of anyone
and notices nothing. The test to hold it to: if a line on this screen could not be traced back to a
specific `EventScheduled`, `ChoreDefined`, `MealPlanned` or `HouseholdPeriodDeclared`, it does not
belong there. No "you usually", no "probably", no suggestion.

It brushes D15 harder than it brushes §6.8, and lands on the right side by construction: it is a
screen, it is at a URL, and it does nothing unless somebody walks to the tablet.

### Cost

**One slice.** One composed view, one query, one page, one nav pill, two locale files. Possibly the
best ratio in the repository.

### What would make it a bad idea

**Nobody goes and looks.** The whole value is somebody choosing to open it at 19:45, and pull-only
means the app may not ask them to. The realistic outcome is that it is opened enthusiastically for two
weeks and then only on Sunday nights — which may still be worth one slice, but it is not the daily
ritual the idea imagines.

The sharper risk: **for a demand-avoidant reader, tomorrow is a demand.** §1.4 is explicit that the
trigger is perceived loss of autonomy rather than task content, and a screen that lays out tomorrow's
obligations at bedtime is capable of making the evening worse rather than calmer. This is genuinely
two-sided — §1.9 says uncertainty is the harm and §1.4 says the demand is — and the corpus does not
resolve it. If it is built, it must be a place you go, never a thing that appears, and the child's
version should show the *shape* of tomorrow (school, football, taco) before it shows any work at all.

---

## 3. A picture of what finished looks like

*«Sånn ser det ut når det er ferdig.»* A photograph, taken on the wall tablet by whoever in the house
knows, attached to a chore, shown beside it. Not a photo of the work being done and not a photo she
submits — a still of the finished state, so the question *"what counts as done?"* has an answer that
does not have to be read.

`NEURODIVERGENCE.md` §3.2 and §5.2 specify the text version of this — the first move, up to five
steps, what finished looks like — and `NEXT-WAVE.md` 1.1 has it queued as `Chores/Describe`. The
picture is the same barrier answered in the medium a seven-year-old actually parses, and §6.10 makes
the shape of the rule already: *icon first, word second… the mistake is made by removing the word, not
by adding the icon.* A photo beside the sentence, never instead of it.

**This is the strongest answer in this report to "what does self-hosting make possible".** A
photograph of the inside of a child's bedroom is precisely the data no household should hand to a SaaS
chore app, and precisely the data this deployment can hold, because the box is in the house and the
boundary is the LAN ([D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s
*"the boundary is the network, not the code"*). Every commercial competitor either does not offer this
or offers it by uploading your child's bedroom to somebody's S3 bucket.

### The model

| | |
|---|---|
| **Module** | `Chores` |
| **Feature** | — |
| **Slices** | `Chores/Picture` (State Change) · a byte store that is **not** a slice |

```
ChorePictured(PictureId Id, PictureFormat Format)   → the chore's stream
ChorePictureRemoved(PictureId Id)                   → the chore's stream
```

**The bytes never touch the event store, and this is the one thing to get right.** An event store
keeps every value forever (`domain.md`, on the PIN hash) — a 2 MB JPEG appended to a stream is
permanent, replayed on every projection rebuild, and included in every backup of a household's whole
history. The event carries a `PictureId` and a format; the bytes go to a content-addressed file store
on the box, written by an `IPictureStore` the command's `Provide()` calls before it decides. That is
the first binary content in this application and it is a real new capability with real new
failure modes: an orphaned blob, a missing blob, a backup that captures Mongo and not the picture
directory. `DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md` and
`IDEA-PLATFORM-the-restore-has-never-been-run.md` both get harder the day this ships.

**Which read models change:** `ChoreDefinition` gains the current `PictureId` (`Chores/Catalog/Catalog.cs:31`),
and `BoardEntry` copies it through (`Chores/Board/Board.cs:51`). Serving is a route, not a query —
the same shape as `Calendar/Ics/IcsEndpoints.cs`, and `[Roles]`-gated rather than secret-gated,
because unlike a calendar feed there is no subscriber with no session.

### What it comes closest to violating

**[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — no quality scoring —
and it is closer than any other idea here.** A picture of a correctly made bed *is* a standard, and
D3's whole point is that *"a parent grading a seven-year-old's bed-making through an app is worse than
an unmade bed."*

The line it stays on the right side of is that **the app never compares.** There is no second photo,
no before-and-after, no submission, no approval step, no field for the result. `ChoreCompleted` is
unchanged. The picture is a *description attached to the definition*, in the same slot as the title —
it is what the chore is, not how well it was done.

But the honest statement is that **the app not comparing does not stop the parent comparing.** D3's
protection elsewhere is structural: the model has nowhere to put a rating. Here the model has nowhere
to put a rating and the human has a photograph. That is a weaker guarantee than this project usually
accepts, and it is the reason this ranks third rather than first. The narrow version that keeps the
guarantee: **picture the object, not the room.** A photograph of a lunchbox on the counter, of the
shoe rack with shoes on it, of the dishwasher with the door shut. Not a bedroom.

### Cost

**One slice, plus an `IPictureStore` and its wiring, plus a serving endpoint, plus a capture control
in the chore form.** Call it two slices' work and one genuine piece of infrastructure. The
infrastructure is the cost, not the slice.

### What would make it a bad idea

**Somebody has to take and maintain forty photographs**, and the household that will not author an
unlock ladder by hand ([D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)'s
own stated cost — *"parent effort is the single biggest killer of apps in this category"*) will not
photograph forty chores either. The realistic outcome is three pictures and thirty-seven blanks, and a
card layout with an optional image is worse than a card layout without one.

And a photograph ages. The shoe rack in the picture has last winter's boots in it, and a child who
notices that the picture no longer matches the hallway has been given a small puzzle instead of an
answer.

---

## 4. The inbox learns the household

*«Pappa la tannlegen til tirsdag, og jeg fikk aldri vite det.»* The notice list should carry what the
household's other four modules do — a task put in your name, an appointment that moved, a period
declared — and not only chores and money. It is the one place D15 left for a household to be told
anything, and the half of the app D7 calls the durable half puts nothing in it.

`NotificationKind` has four values: `ChoreCompleted`, `RewardClaimed`, `RewardSettled`, `MemberJoined`
(`Notifications/NotificationKind.cs:24`). All four come from `Chores` and `Rewards`. `Calendar`,
`Kitchen`, `Planning` and `Routines` — the four modules that exist *because* of
[D7](../Decisions/DECIDED-D7-the-whole-household-not-a-kids-chore-app.md), and that
`HOUSEHOLD.md` §4 says are *"the half of the app that is still running in March"* — produce not one
notice between them.

**[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) makes this a debt rather than a
gap.** D15 traded away every transport on the explicit promise that *"the inbox stays, in full, and is
the mechanism"*, and it named the obligation it was creating: *"pull-only does not make that hole
disappear. It reassigns it: the badge and the inbox are now the **only** mechanism, so they have to be
good."* An inbox that can tell you a chore was done and cannot tell you the dentist moved is not good
in the sense D15 meant.

### The model

| | |
|---|---|
| **Module** | `Notifications` |
| **Feature** | — |
| **Files touched** | `Notifications/NotificationKind.cs` · `Notifications/Delivery/NotificationReactor.cs` · `Notifications/Inbox/NotificationLog.cs` |

**No new event. The fact already exists; the notice is derived from it.** This is the shape that makes
the idea cheap and it is worth stating precisely, because the obvious design — appending a
`NoticeRaised` event from each module — is both more work and a violation. `NotificationReactor`
observes events other modules have *already appended* and calls
`dispatcher.Tell(audience, kind, title, amount)`
(`Notifications/Delivery/NotificationReactor.cs:52-56`); `MemberNotificationLogReducer` folds the same
events into each recipient's log (`Notifications/Inbox/NotificationLog.cs:96`). So *the dentist moved*
is: one value on the enum, one audience mapping, one `[OnceOnly]` handler on the reactor observing
`EventRescheduled`, and one method on the reducer. Nothing is appended that was not appended already,
and no other module learns that `Notifications` exists.

**Which read models change:** `MemberNotificationLog` only, and the three composed views over it —
`MemberInbox`, `NotificationDigest`, `UnreadNotifications` (`Notifications/Inbox/Inbox.cs:64`, `:153`,
`Notifications/Digest/Digest.cs:63`) — change for free.

The candidates, and the audience each takes from `NotificationAudience`
(`Notifications/NotificationKind.cs:64`):

| Event | Audience | Why it earns a notice |
|---|---|---|
| `TaskAdded` with an owner | Subject | The module built to lift the remembering hands it to somebody and does not tell them. `IDEA-PEOPLE-an-assigned-task-tells-nobody.md` |
| `TaskReassigned` | Subject | Same act, later |
| `EventRescheduled`, `EventCancelled` | the entry's `Owner`, else Household | The one class of fact where *not knowing* has a cost that lands in the world |
| `HouseholdPeriodDeclared` | Household | The board is about to look different and the household should hear it from somewhere other than the board |

And the ones that must **not** get a kind, which matter more than the ones that do: `MealPlanned`,
`ItemAddedToList`, `DishMade`, `ChoreDefined`, `RoutineStepCompleted`. The test is *would somebody
otherwise have had to be told out loud?* Nobody announces a line added to the shopping list — the list
is the announcement.

⚠️ **A correction to the rules corpus, found while writing this.** `slice.md:52` lists **Reaction** as
*"none in this tree"*, and `:54` says in prose *"There is no reactor"* — but
`Notifications/Delivery/NotificationReactor.cs:39-40` is `[Reactor] public class NotificationReactor …
: IReactor`. This is the identical staleness that same file already apologises for two lines later
about `IReducerFor<T>`, with the identical consequence: an agent reaching for the right pattern is
told to raise a design decision instead of reading the worked example. Worth fixing in `.ai/` whether
or not this idea is built.

### What it comes closest to violating

**D15's own final line.** Its *"these must never exist"* closes with *"a `NotificationKind` for
something that did **not** happen — that last one was already refused by the module's own tone rules
and is only more tempting once the inbox is the sole surface."* Every candidate in the table above is
an appended fact with a stream and an event id. *"This task is now overdue"* is not, and it is the
first thing that will be proposed once the calendar is in there.

The harder one is not a rule, it is D15's own practical argument. D15 refused push because *"a
household app that pings about the washing-up gets muted inside a week and takes everything useful
with it."* **Pull-only has a mute too, and it is quieter: it is nobody opening the inbox.** Doubling
the traffic in a list that already batches ten Saturday completions into one digest line is a real way
to kill the surface D15 designated, without a single notification arriving anywhere.

### Cost

**Strictly, no new slice** — three existing files, plus locale strings in `en/` and `no/`, plus
`Resources` if any notice carries a formatted value. Call it one slice's worth of work spread across
`Notifications/`, and one genuine specification job: `Notifications/Delivery/when_telling_the_household/`
needs a scenario per new kind, and those specs substitute `INotificationChannel` rather than naming
one, so they will pass whatever the transport is.

### What would make it a bad idea

**It makes the inbox worse in the exact way D15 cannot see.** Every gate this project has says nothing
about whether a list is worth reading, and the failure mode — a household that stops opening the inbox
— is invisible, permanent and undiscoverable, which is word for word how D15 describes the failure
mode of push. The honest version of this idea is therefore **two kinds, not eight**: start with
`TaskAdded`-with-an-owner and `EventRescheduled`, and add nothing else until somebody says they wanted
it. That is a smaller idea than the section heading promises, and the smaller version is the one I
would build.

Second: **it may be solving the wrong half.** The parent home in flight carries D15's badge into the
parent shell, and the thing a household actually needs may be that the badge is visible rather than
that the list is longer. If the badge lands and the inbox is still unread, more notices in it is more
of a thing nobody looks at.

---
## 5. She writes her own Plikt

A member may put a job on her own board: type it, choose the days, and see it there tomorrow. It pays
nothing and it earns nothing — it is not work the household is buying, it is a thing she decided she
does.

`Chores/Define` is `[Roles(Parent, Administrator)]` (`Chores/Define/Define.cs:22`) and so is
`Routines/Define` (`Routines/Define/Define.cs:27`). Every structured thing in a member's day is
authored by somebody else; the only surfaces open to her are the shared ones —
`Calendar/Events/Schedule`, `Planning/Lists/AddItem`, `Planning/Tasks/Add`. She can write down that
the household needs milk and she cannot write down that she waters the plants on Wednesdays.

**The type system already makes this safe, which is why it is worth proposing at all.**
[D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) enforces *only an Oppdrag carries money* twice —
`DefineValidator` rejects a paying Plikt as a courtesy, and `UnlockLadder.RewardFor` zeroes it at the
moment of payment as the invariant. A member-authored chore that is a Plikt by construction cannot pay
her, and the guarantee is not a rule somebody remembers.

This is the idea that answers *what breaks when she is ten*. At seven she will probably not use it. At
ten, a board she had no hand in writing is a board that belongs to her parents, and the SDT reading in
`NEURODIVERGENCE.md` §2.2 is that autonomy is the ingredient a family app is worst at.

### The model

| | |
|---|---|
| **Module** | `Chores` |
| **Feature** | — |
| **Slice** | `Chores/Adopt` (State Change) |

```
ChoreDefined(Title, Kind, UnlocksAt, Reward, Experience, Schedule, AssignedTo, IsSharedWork)
```

⚠️ **If idea 1 is also built, `Adopt` becomes the second slice name used twice** — the situation
`Household/Members/Preferences/Set` and `Notifications/Preferences/Set` already create, and the reason
`DEFECT-PLATFORM-commands-nobody-can-reach.md` has to be run by **import path** rather than type name.
Tolerable, but it should be a decision rather than a coincidence: rename one of the two, or write the
collision into both files' `<remarks>`.

**The same event, minted with the safe values by the handler.** `Chores/Define/Define.cs:154` is
unchanged and no new event type is added — a self-adopted chore is not a different kind of fact, it is
an ordinary chore whose author happened to be its owner. `Adopt.Handle` supplies
`Kind = ChoreKind.Plikt`, `Reward = RewardAmount.Nothing`, `Experience = ExperiencePoints.None`,
`UnlocksAt = Level.Start`, `AssignedTo = session.MemberId`, `IsSharedWork = false`, and takes from the
payload only the title and the weekday mask. The three sentinels are all at
`Progression/Experience.cs:10`, `:38` and `:57`.

Three things this turns on, and all three are the same rule from three directions:

- **`AssignedTo` comes from `IMemberSession`, never from the payload.** `general.md` invariant 3. The
  validator additionally asserts `session.Is(command.MemberId)` so a child cannot adopt onto a sibling
  — `slice.md` invariant 17, *authorization is `[Roles]`; ownership is a validator rule*.
- **`Experience` is zero, and that is the load-bearing half.** If a self-authored Plikt paid
  experience, the path is: define a trivial one, tick it daily, climb levels, and unlock the
  *parent-authored Oppdrag* that do pay money. Level gates availability
  ([D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)), so minting your own
  experience is minting your own access to the till. Zeroing it in the handler closes that
  structurally, the same way `RewardFor` closes the Plikt-pays-money path.
- **`Retire` needs the same ownership rule or it is a hole.** `Chores/Retire` is household-wide
  (`Chores/Retire/Retire.cs:11`); a member must be able to retire what she adopted, and must not be
  able to retire the household's.

**Which read models change: none.** `ChoreDefinition` and `BoardEntry` already carry everything.

### What it comes closest to violating

**[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md), whose whole safety
property is that weekly spend is bounded by construction** — *"it is the sum of the jobs a parent has
actually published."* A command that lets a non-parent publish a job is, on its face, the removal of
that bound.

It does not remove it, because a self-adopted chore is a Plikt with zero reward and zero experience:
it cannot add a krone to the weekly total and it cannot move anybody a level closer to one that can.
The bound is over `Reward`, and this command cannot set `Reward`.

It brushes D3 more gently and passes: nothing here decreases, nothing ranks, and a chore she wrote and
then does not do is not recorded as anything — `Chores/Board` computes fresh from the mask every day
and there is no carry-over (`Chores/Board/Board.cs:27-28`).

### Cost

**One slice**, plus an ownership rule on `Chores/Retire`, plus a control on the child board and its
sheet. The backend is small; the frontend is the real work, because a chore form authored by a
seven-year-old is a different form from the parent's — `UX.md` §5.3's reading-level floors apply, and
the parent form at `UX.md:444` has fields she must never see.

### What would make it a bad idea

**She fills the board with eleven things and does none of them**, and now the daily surface is
cluttered with her own abandoned intentions rather than the household's work. `BoardCap.Default = 6`
(`Household/Members/Preferences/Preferences.cs:171`) is a per-member cap and would bite immediately,
which means either her chores push the household's off the board or a second cap has to be invented —
and *"whose chores get dropped when the board is full"* is a genuinely unpleasant rule to have to
write.

And the honest one: **at seven this is probably a feature for nobody.** Every argument for it is an
argument about the ten-year-old, and building for a user who does not exist yet is how the previous
report's fifth idea ended up ranked fifth. The difference is that this one costs a single slice and
does not have to be used to be harmless — but *"harmless"* is a low bar and it should be built when
she asks for it, not before.

---

## Six through fifteen, briefly

**6 — The ambient board shows the household's day, not the members' scores.** ✅ **Already answered,
and by a better document than this one.** This was ranked fourth and given a full treatment until I
found that another agent had, the same morning, written
[`2026-08-11-the-tablet-when-nobody-is-touching-it.md`](2026-08-11-the-tablet-when-nobody-is-touching-it.md),
which reaches the same conclusion from measurement rather than from principle — a glanceability
budget, a refusal of clock-driven behaviour with two precedents, and a *What it must never become*
section whose §9.1 and §9.2 are the argument I was going to make, sharper: *"«2 left» is a number
attached to a person… Four counts side by side is the comparison."* Its §9.4 also pre-refuses a
presence board, which is a direction I had open.

The full section is dropped rather than duplicated. **One thing I had that it does not appear to
state, offered to it rather than kept here:** `UX.md:584-598` is inert *today* only because there is
one child. The day a second arrives, that drawing makes the resting state of the house a permanently
lit sibling comparison — which is [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md)'s
*"automated parental differential treatment… engineered, quantified and permanently visible"* arriving
by drawing rather than by decision. That is a reason to settle it before the second child, not after.

**7 — Matpakke.** `DishKind` has `Dinner`, `Baking`, `Drink` and `Procedure`
(`Kitchen/DishKind.cs:23`), and `Balance` counts only `Dinner` (`Kitchen/DishKind.cs:29-32`). Kitchen
exists to answer *"what's for dinner"* — the most-asked question in the house, per `KITCHEN.md` §2 —
and the household assembles a second meal every school morning that the module has never heard of.
The strong version is **not a log**: nobody will record a sandwich, and a module that asks them to
will be abandoned in a week. The strong version is a **rotation** — the household writes five
matpakker once, and the app answers *which one is it today*, with zero daily input. That is close
enough in mechanism to `IDEA-HOME-a-standing-weekly-shape.md` (fredagstaco) that the two should be
designed together or one will be a second mechanism for the same idea.

**8 — Yearly.** `CALENDAR.md:373` (§5.3) records it as open. Two things sharpen it. `EventKind.Birthday`
already exists (`Calendar/EventKind.cs:44-48`) with a doc comment saying it is *"the one entry that
repeats yearly"* — a kind whose whole justification the model cannot honour. And
`MemberJoinedHousehold` has no date of birth (`Household/Members/Add/Add.cs:186-191`), so **the app
does not know how old anybody is or when anybody's birthday is.** For the primary user, her birthday
is the most important date in the year.

**9 — How this house works.** The wifi password, the door code, the vaktmester, the fastlege, where
the fuse box is, which bin goes out when, how the varmepumpe is set for winter. Read-mostly,
person-free, score-free, and exactly the content a household will not put in a cloud app. It is also
the thing a barnevakt or visiting besteforeldre need and currently get on a Post-it. Weakness: it is a
wiki, and *"add a wiki"* is how a focused product stops being one.

**10 — The week on paper.** A printable sheet for the fridge. Self-hosting makes it free in the same
way the ICS feed was free — publish outward, no login, no device. And for a demand-avoidant reader
paper has a real property no screen has: it cannot change while you are not looking, and it cannot
notify. Weakness: it is a stylesheet, and it will be judged as one.

**11 — Søppeltømming.** Weak, and interesting only because it is weak: restavfall every two weeks,
papp every four, is exactly what `WeekInterval` already expresses
(`Calendar/Recurrence.cs:62-77`), so the household can type it once today and be done. The idea that
survives is the *import* — some Norwegian municipalities publish a collection calendar as a feed —
and `CALENDAR.md:353` (§5.2) already records why subscribe-in is blocked. Leave it.

**12 — A code on the object.** A QR sticker on the dishwasher opening that chore. Genuine
self-hosting territory (stable private URL, no account) and a real answer to `NEURODIVERGENCE.md` §3.3
on task initiation — the cue is where the work is rather than on a screen you have to go to. Weak
today for a mechanical reason: the seven-year-old has no phone, and the wall tablet does not travel to
the dishwasher.

**13 — «På denne dagen».** The store holds every fact the household has ever recorded, and nothing
ever looks back. *"Ett år siden i dag: dere spiste fiskegrateng."* Warm, cheap, and the only idea here
that is a product argument for event sourcing rather than an architectural one. Weak because it is
one careless step from §6.4 — the moment two days are shown side by side it is a trend — and because
`Kitchen`'s `RememberedDish.AtThisTimeOfYear` (`Kitchen/Usually/Usually.cs:98`) already does the
useful half.

**14 — The ask.** Two adults, and no way for one to ask the other for anything: `Tasks/Reassign` is
parent-gated and unilateral by design (`HOUSEHOLD.md:138-142`), which is correct and is not an ask.
Weak for one reason and it is fatal: **D15.** An ask that waits for the other person to open a screen
is not an ask, and the only fix is the transport D15 refused.

**15 — Dress for the weather.** Refuse; see below.

---

## Norway, specifically

Findings from a web pass run today. **A plain statement is sourced; `reasoned:` marks my own
arithmetic or inference; a gap is named as a gap rather than filled.** Four of these change how an
existing decision should be read, and those four matter more than the rest.

### The four that touch a decision already taken

**1 — `PERIODS.md`'s refusal to import the school calendar is stronger than its own argument says.**
That record refuses it as *"a network dependency, a yearly maintenance burden and a source of wrong
answers for a household whose child is not in that municipality's schools."* The wrongness is worse
than per-municipality. Stavanger publishes its skolerute as open data per school, and across the
municipality's ~50 schools there are **17 distinct sets of planleggingsdag dates** for 2026-27
([Stavanger open data](https://opencom.no/dataset/skolerute-stavanger)). The same dataset carries
`elevdag` and `sfodag` as **independent** booleans that diverge on 41 weekdays a year — so a single
"is it a school day" flag cannot represent the thing. And the folk constant is not constant:
Stavanger's vinterferie 2027 is **week 7**, not 8 or 9, and the municipality says why — *"på grunn av
tidlig påske"* ([Stavanger kommune](https://www.stavanger.kommune.no/barnehage-og-skole/skole/skolerute-20262027/)).
A parent typing five dates a year is not a workaround. It is the correct design.

**2 — The statistic under [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md)'s *Why it's needed* no
longer looks the way it did, and the ruling survives anyway.** D2 rests its motivation on *"62% of
Norwegian children receive lommepenger, but only about 4 in 10 have tasks they must do to get it"* —
i.e. the Norwegian majority practice is decoupled. The most recent survey found says something close
to the opposite shape: **only 23% of Norwegian parents give regular weekly or monthly pocket money**,
the lowest in the Nordics, while **31% give money as a reward for chores or achievement**, 47% give
"when needed" and 22% when asked
([Verian for Nordea, 13 Oct 2025](https://www.nordea.com/no/nyheter/nordmenn-darligst-i-norden-til-a-gi-barna-ukepenger); sample size not disclosed).

This does not reopen D2 and is not offered as a reason to. D2's decision rests on the
intrinsic-motivation evidence — the 20-month-olds who helped *less* after a material reward — not on
the survey, and Plikt-earns-no-money stands on that alone. What it does do is **make the ukelønn
refusal look better than it already did**: an unconditional weekly accrual would model the *minority*
Norwegian arrangement, not the majority one, which is the reverse of the case that was made for it.

**3 — And the 30 kr figure in that case is app marketing.** The *"~30 kr/week for ages 6–8"* the corpus
carries traces to [ukelonn.no's blog](https://ukelonn.no/blog/hvor-mye-ukelonn-2026/), published by a
company selling a pocket-money app, whose stated basis is *"aggregated data from nearly 6,000
Norwegian families"* — meaning users of that app — and which also credits SIFO's referansebudsjett,
where the researcher checked and found **no lommepenger line item at all**. The best-sourced figure
found is a YouGov survey for OBOS-banken: **median 50 kr/week for ages 7–9**, mean 71
([via Nettavisen, 2 Jan 2022](https://www.nettavisen.no/okonomi/sa-mye-penger-er-det-vanlig-at-barn-far-i-ukepenger/s/12-95-3424222775)).
Four years old, and materially higher. Nothing in Varde depends on the number; it is recorded because
the corpus states it as a finding.

**4 — [D7](../Decisions/DECIDED-D7-the-whole-household-not-a-kids-chore-app.md)'s mental-load argument
now has the Norwegian number it never had.** D7 argues the load the app lifts is *the remembering*,
and cites retention research rather than anything measured about Norwegian households. The YS
Arbeidslivsbarometer 2026 (AFI/OsloMet; 1,135 respondents with a partner and children answering the
household questions) found that on **planning family appointments, 49% of men say it is split equally
and only 18% of women agree**; on school and barnehage communication, 47% versus 22%
([via NTB/Amedia](https://www.ta.no/undersokelse-kvinner-gjor-mest-hjemme/s/5-50-2397862); academic
backing in [Egeland et al., AFI/OsloMet, 2025](https://www.oslomet.no/forskning/forskningsnyheter/mors-usynlige-ekstravakt)).
A ~30-point disagreement about *who coordinates* is a sharper argument for a shared household surface
than a workload gap is, because the two adults do not merely divide the work unequally — they do not
agree that they do.

For contrast, the time-use gap itself is now small and shrinking: husarbeid on an average day, 2022,
**women 1:23 and men 0:52** — a 31-minute gap, down from 3:36 in 1970 (SSB Tidsbruksundersøkelsen
2022, [statbank table 14320](https://www.ssb.no/statbank/table/14320)). Couples with children 7–19 do
3:33/day of household work in the broad sense ([table 14321](https://www.ssb.no/statbank/table/14321)).
**The coordination gap is the one worth building for. The hours gap is nearly closed.**

### The facts behind the ideas above

**For idea 1 (Vedlikehold) — the Norwegian household's real cadences are months and years, and one of
them moves.**

| Obligation | Cadence | Source |
|---|---|---|
| Studded tyres off | 1 Nov → **first Sunday after 2. påskedag**; 16 Oct → 30 Apr in Nordland, Troms and Finnmark | [Forskrift om bruk av kjøretøy § 1-4](https://lovdata.no/forskrift/1990-01-25-92/%C2%A71-4); [Statens vegvesen, 16 Oct 2025](https://www.vegvesen.no/om-oss/presse/aktuelt/2025/10/nar-skal-du-skifte-til-vinterdekk/) |
| EU-kontroll, passenger car | first within 4 years of registration, then **every 2 years** | [Fleeti, *EU-kontroll frister*](https://www.fleeti.no/bilguider/eu-kontroll-frister); consistent across four vendor sources, primary regulation not read |
| Hytte closed up | main stopcock closed and pipes drained **if away more than three days**; minimum **10 °C** maintained year-round | [Gjensidige, *Gjør hytta vinterklar*](https://www.gjensidige.no/godtforberedt/bolig-eiendom/gjor-hytta-vinterklar) |

Two details make the first row the strongest argument in this section. **There is no mandatory switch
date for a family car** — § 1-4 (1) requires only *"tilstrekkelig veigrep"*, and the dated requirement
applies above 3,500 kg. So the autumn end is a judgement and the spring end is a legal deadline that
**moves with Easter every year**. That is precisely the shape a stored recurrence rule gets wrong and a
computed one gets right, and it is the same argument `CALENDAR.md:327` already makes about a 52-week
interval drifting.

The hytte rule is worth its own line because it is not advice — it is a **sikkerhetsforskrift**, and
breaching it reduces or voids the insurance payout. Norwegian insurers handled roughly **11,000 cabin
damage claims in the first half of 2025, averaging nearly 53,000 kr** (same source). And a household
with a school-age child is markedly more likely to have one to close up: **33.4% of couples with
children aged 7–17 own a fritidsbolig, against 22.0% of all households**
([SSB statbank table 14068](https://www.ssb.no/statbank/table/14068), 2023 — latest year with data).
⚠️ The commonly repeated *"about half of Norwegians have access to a cabin"* could not be traced to any
primary publication and should not be used.

**For idea 7 (Matpakke) — the number is 190 and the infrastructure does not exist.** Only **11% of
barneskoler have a canteen** (Bergene et al. 2022, via
[Helsedirektoratet, *Skolemåltid i Norge*, 2023](https://www.helsedirektoratet.no/rapporter/skolemaltid-i-norge-kunnskapsgrunnlag-nytte-kostnadsvirkninger-og-implementering/bakgrunn)),
and **93–94% of barneskole pupils bring a matpakke**. Mothers make it in 70–72% of households, fathers
49–50%, the children themselves 26–27%
([Norstat for Opplysningskontorene i landbruket, 2020/2021](https://kommunikasjon.ntb.no/pressemelding/derfor-bor-barna-smore-matpakken-sin-selv?publisherId=89913&releaseId=17913332) — industry-commissioned, sample size unpublished).
Stortinget asked for a free-school-meal plan in Innst. 55 S (2024–2025); the **2026 budget allocated
zero kroner** to it ([Nettavisen, 17 Oct 2025](https://www.nettavisen.no/nyheter/null-kroner-i-regjeringens-opptrappingsplan-for-skolemat-sa-latterlig-at-det-ikke-gar-an/s/5-95-2677610)).
**reasoned:** a Norwegian school year is 190 days
([Oslo kommune's skolerute forskrift, Lovdata FOR-2025-06-25-3097](https://lovdata.no/dokument/LTII/forskrift/2025-06-25-3097),
and three other municipalities independently), so that is 190 matpakker per child per year, five per
school week, for the next decade. No source states that number; it is multiplication.

⚠️ **And a gap that is itself the finding:** *matpakketretthet* has no research footprint at all. No
survey of parental burden, no time measurement beyond one industry claim of *"under ten minutes"*. The
household's most-repeated food task is unmeasured, which means any claim about how much it costs
anybody is invention.

**For idea 11 (Søppeltømming) — leave it, and here is why with numbers.** Trondheim Renholdsverk
publishes a genuine per-address iCalendar feed (`trv.no/calendar/<uuid>/`, reachable from
[trv.no/plan](https://trv.no/plan/)); intervals read off a live feed were matavfall 14 days,
restavfall 28, papp/papir 28, plast 42, glass/metall 42. That is the good case and it is close to
unique: it is the only Norwegian provider in the Home Assistant ICS catalogue, Oslo publishes **no
ICS** at all, and the shared national back end everyone else uses — Norkart's MinRenovasjon,
~200 of 356 municipalities — is an **undocumented, reverse-engineered** API returning only the **next
two dates** per fraction. `data.norge.no` returns **zero** datasets for *"tømmekalender"*.
**reasoned:** the useful generalisation is not "every two weeks" — Oslo runs some shared bins twice a
week — the interval is a property of the *hentepunkt*, not the country. Which is exactly why this
belongs to the household typing one recurring calendar entry, and why `CALENDAR.md:353`'s block on
subscribe-in is right.

### Two more, for the record

**Dugnad is real and it is not a household obligation the app should model.** 37.3% of people 16+ took
part in a dugnad or collection in 2025 (SSB Levekårsundersøkelsen EU-SILC,
[published 11 Dec 2025](https://www.ssb.no/kultur-og-fritid/organisasjoner-og-medlemskap/statistikk/organisasjonsaktivitet-politisk-deltakelse-og-sosialt-nettverk-levekarsundersokelsen)),
and borettslag typically hold one or two a year. But the legal position is unusually clear from three
independent bodies — **a dugnad fine is unlawful and cannot be put in the vedtekter**
([NBBL, 2024](https://www.nbbl.no/aktuelt/10-04-2024-er-det-lov-a-droppe-dugnaden/);
[Huseierne, 2025](https://www.huseierne.no/hus-bolig/tema/juss/ikke-gi-dugnadsbot-gode-rad-for-en-vellykket-dugnad/)) —
so a dugnad is a date in a calendar and nothing else. It is already expressible as an
`EventKind.Activity` entry. No feature.

**The primary user's age is a statistical hole in Norway.** Ungdata junior covers grades 5–7 (ages
10–12), where 81% train weekly
([NOVA/OsloMet, 2024, n = 65,252](https://www.oslomet.no/forskning/forskningsnyheter/ungdata-flere-trener));
Ungdata proper starts at ungdomsskole; NIF publishes 6–17 in aggregate. **There is no clean national
participation statistic for a seven-year-old.** Worth knowing before anyone builds a case on one.

---

## What breaks when she is ten, and when there are two of them

Neither of these is an idea. They are the two futures the model has to survive, and both are cheaper
to think about now than later.

**At ten.** Three things break and one of them is structural.

| What | Why |
|---|---|
| Everything about her is authored by somebody else | Idea 5. `Chores/Define` and `Routines/Define` are parent-only; at ten a board she did not write is a board that is not hers |
| The unlock ladder runs out | `IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md` already measures this |
| She is not in the house | **Structural.** The boundary is the LAN and the tailnet ([D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)); at ten she has a phone, is at football and at friends' houses, and *"anyone who can reach the app is that member"* stops being a statement about a kitchen. `Household/Members/SetPin` is the answer and it exists — but the decision that reopens D4 is written as *"a second child who claims the first one's chores"*, and this is a second trigger nobody has written down |

**With two children.** The model is in better shape than I expected and the *drawings* are not.
`UniqueMemberNameConstraint`, `RequiresPin` and `SetPin` cover the credential question D4 named;
preferences and routines are already per member; `ChoreDefined.IsSharedWork` distinguishes *"once a
day by whoever gets to it"* from *"everybody owes this separately"*; and `Rewards/Catalog/Offer` even
takes an `AvailableTo` so a reward can be reserved for one member
(`Rewards/Catalog/Offer/Offer.cs:12-14`) — I had assumed the catalogue was household-wide and it is
not.

**What is not in shape is `UX.md:584-598`, which is idea 4 — and it may be the whole of the problem.**
I went looking for a second gap and did not find one. My hypothesis was that `IsSharedWork` had never
had two people to share work between; it is wrong, and the specs that prove it wrong are named for
exactly this case —
`Chores/Complete/when_completing_a_chore/and_a_sibling_already_did_this_shared_chore_today.cs`,
`…/and_a_sibling_already_did_this_ordinary_chore_today.cs`, and
`Chores/Board/for_BoardEntry/when_building_a_members_board/and_an_ordinary_chore_was_done_by_somebody_else.cs`.
Recorded because the retraction is worth more than the claim would have been: the sibling case was
modelled deliberately and specced before there was a sibling, and the one place it was *not* carried
through is a picture in a design document.

---

## Things to refuse, on the record

In the voice of `domain.md`, so the next pass does not re-derive them in good faith.

**Anything that reads a number off the internet and puts it on a household screen.** Strømpris is the
one that will be proposed — *«kjør oppvaskmaskinen etter 22»* is a real Norwegian household behaviour
with real kroner in it, and it is a network dependency, a number that moves in both directions, and a
price attached to a household act. `PERIODS.md` already refused the school calendar on the first
ground alone: *"a network dependency, a yearly maintenance burden and a source of wrong answers."*
`HOUSEHOLD.md` §4 refuses the third: an adult writing *"ring rørleggeren"* must not find themselves
inside an economy. Weather is the same refusal with a friendlier face — *"boots by the door tomorrow"*
is the app asserting something about the world that it got from somewhere else, on the one screen the
household is being taught to trust.

**Any view that lets two adults see how the housework divided.** It will be proposed as fairness
rather than as measurement, and it is already refused by name: *"a measurement of housework between
cohabiting adults gets used in an argument. Not maybe, not eventually — it is what such numbers are
for"* (`HOUSEHOLD.md:260-266`). `TaskCompleted` carries nothing and `ItemTicked` carries only the
line's id, and those two absences are the mechanism. The related move to watch is subtler: putting a
`MemberId` on `UpkeepPerformed` in idea 1 *"so we know who did it"* would reconstruct the whole thing
from a field that looks like provenance.

**Lekser as a tracked, completed, counted thing.** Homework arrives weekly in a Norwegian household
and is the single most reliable source of weekday friction, so the request will come. Homework as an
ordinary Plikt on the weekday mask is already expressible and is fine. A homework *module* — with
subjects, a per-week ukeplan, and a record of what was and was not finished — is a completion rate
about a child (§6.4) wearing a school uniform, and it puts the app between her and her teacher.

**A per-member period, absence or excuse note.** `PERIODS.md:117` already refuses it; it is repeated
here because it will arrive from a different direction than the one that record anticipated —
not *"Emily is at her grandparents"* but *"Emily was ill"*, offered as kindness, and producing a
per-member record of days not participated in.

**Undoing a completion.** Already decided, in the frontend, with the reasoning at
`Chores/Board/BoardPage.tsx:241-246`. It is listed here because idea 3 (a picture of finished) makes
it more tempting, not less: the moment there is a visible standard, somebody will want to take a tick
back.

**And the standing one, restated because it is the cheapest to violate:** a second child rendered as a
second tile with a level on it is a leaderboard, whatever the intent of the person who drew it. D3
does not only forbid a sort control; it forbids the row.

---

## The one to build first

**«I morgen» — idea 2.** Not because it is the most important; idea 1 probably is. Because it is one
composed view over five read models that already exist, it needs no event, no projection, no
infrastructure and no ruling, and it answers the need this corpus documents more heavily than any
other. If it is wrong, one file is deleted.

It is also the honest test of something the household has never checked: **whether anybody in this
house goes and looks at a screen without being asked to.** That is the load-bearing assumption
underneath [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md), underneath the parent home
now in flight, and underneath ideas 1, 4, 7 and 9 above. D15 accepted its tradeoff on the reasoning
that *"the failure mode of pull-only is a parent forgets to look, which a more visible badge fixes"* —
and nothing has ever tested the first half of that sentence. A cheap, genuinely useful screen with a
natural daily moment is the least expensive experiment available for it. If «I morgen» goes unopened,
that is worth more than the slice cost, because five other ideas in this report are resting on it.

---

## What this did not read, and did not check

**Not verified by anything:** the entire report. No `dotnet build`, no `dotnet test`, no `yarn`
command, no running stack, no browser. Nothing here was settled by mutation, which `general.md` names
as the only way to settle *"is this enforced?"* — so every *"X does not exist"* below the file:line
level is a grep that came back empty, and a grep that came back empty is the result `general.md`
specifically warns is the most dangerous one.

**Read only in part, and it matters:**
[`2026-08-11-the-tablet-when-nobody-is-touching-it.md`](2026-08-11-the-tablet-when-nobody-is-touching-it.md),
written by another agent while this one was running — I read its §0, its §9 and its heading list, and
that was enough to retire my fourth idea but not enough to be sure the rest of this report does not
collide with it somewhere else. Its §5 (the layout), §6 (the security decision behind the one line)
and §8 (where it says it contradicts the corpus) are unread here.

**Not read:** the ~35 hex-named agent reports; `research-feature-opportunities.md` and
`research-frontend-briefs.md` in full; `BACKLOG.md`; `SESSION_HANDOVER.md`; `NEURODIVERGENCE.md`
outside §6 and the passages quoted elsewhere in the corpus; `UX.md` outside §4; `NOTIFICATIONS.md` and
`NAMING.md` entirely; and the source beyond the inventory, targeted greps and roughly a dozen opened
files. The 43 `IDEA-*` backlog records were read as one-to-two-sentence summaries produced by a
subagent, not in full — so an idea above may collide with a record's detail in a way I could not see.

**Sizing is inferred**, from `slice.md` and from the shape of comparable slices in the tree. No slice
count here has been checked by trying to write one.

**On the Norwegian section:** the searching was delegated, and I have read the delegate's report
rather than most of the underlying pages. Two things follow. Where a claim is attributed to a
municipal forskrift, an SSB statbank table or a live API response, the delegate says it fetched and
read the thing, and I have taken that at its word. Where it is attributed to a vendor page or
secondary reporting — the EU-kontroll interval, the Gjensidige hytte rules, the YS barometer via NTB —
that is what it is, and the primary source has not been opened by anybody in this chain.
`idrettsforbundet.no`, `frivillighetnorge.no` and `roaf.no` all refused programmatic fetch, so
anything sourced to those bodies came second-hand.

Thirteen things were named as unsourceable and left as gaps rather than filled: cabin *access* rate,
frost-damage claim counts, matpakke time burden, dugnads per household per year, dekkhotell anything,
parental hours spent driving, weekend match load, a current skolestart cost survey, a current bunad
price, matlaging in the 2022 time-use data, children excluded by cost, a national machine-readable
skolerute, and participation in organised activities for ages 6–9. That last one is the primary
user's age.
