# Household planning — design brief

> **Status:** design contract — everything in §1–§4 is BUILT (`Source/Varde/Planning/`, 129 specs
> green), **and so is the React surface §5.1 was written to say was missing.** Written 2026-08-06;
> §5.1, §5.2 and §5.7 re-measured against the tree on 2026-08-10 and rewritten. The rest of §5 is
> still open, and each item names the decision that blocks it.

Varde began as a chore board for a seven-year-old. That is one household
member. The app is for the whole household — **"for organizing, keeping systems
for tasks and chores and planning and organizing"** — and for the first weeks the
adults had nothing in it that was theirs.

This is not a nice-to-have, it is the survival plan. The pattern in this category
is consistent and unkind: **gamified chore apps burn out in 2–12 weeks.** The
novelty is the mechanism, and novelty is a depreciating asset. What families are
still opening years later is the **shared list** and the **thing that carries the
mental load** — the parts that were never a game. So this module is not a sidebar
next to the board. It is the half of the app that is still running in March.

Two surfaces, both deliberately dull:

- **Lists** — groceries, the hardware run, packing, *ting å fikse*.
- **Household tasks** — "ring rørleggeren", "bestille dekkskift", "fikse
  lekkasjen under vasken".

Neither earns anybody anything. §4 is about why that is load-bearing rather than
an oversight.

---

## 1. Entities and identity

Two streams. Nothing else in the module owns state.

| Stream key | What its stream holds | What "the same one" means |
|---|---|---|
| `ListId` | The whole list — started, added to, ticked, unticked, cleared, archived | The list. Two people writing "melk" produce two *lines*, not two lists |
| `HouseholdTaskId` | The whole task — written down, completed, reopened, reassigned, dropped | The task. It keeps its identity when it changes hands, which is the point of reassignment |

**The list's stream holds everything that happens to it, including who ticked
what — except that it does not record who.** That is the first structural break
from `Chores/`. A completed chore is appended to *the member's* stream, because
progression and money belong to a person. A ticked list line is appended to *the
list*, because a ticked line belongs to nobody: there is no ledger for it to land
in. The same reasoning puts task completion on the task rather than on the doer.

`HouseholdTaskId` is deliberately not convertible to `ChoreId` and never will be.
Sharing an id type is the first step to sharing a projection, and the second is
somebody earning 40 experience points for ringing the plumber.

**Lines are not streams.** `ItemId` is a `ConceptAs<Guid>`, minted by the add
command, keying the children collection on the list's read model. It exists for
one reason: a household genuinely writes "melk" twice, and ticking one must not
tick the other. Letting the browser supply it would let two phones in the same
shop collide.

### Concepts

| Concept | Shape | Unset is | Why |
|---|---|---|---|
| `ListTitle`, `ItemTitle`, `TaskTitle` | `ConceptAs<string>` | `NotSet` (empty) | Separate per aggregate, as `ChoreTitle`/`RewardTitle` already are. Different max lengths reflect different reading distances — 60 for a list name, 80 for a shop line, 120 for a task |
| `Quantity` | `ConceptAs<string>` | `NotSet` (empty) | **Free text, not a number and a unit.** A household writes "2 l", "3 stk", "ei pakke", "nok til helga". A decimal-and-enum model rejects three of those four and the app never does arithmetic on any of them |
| `Note` | `ConceptAs<string>` | `None` (empty) | Shared by lines and tasks. "den med blå kork" and "spør etter Kjell, ikke sentralbordet" are the same kind of fact — the context that makes an instruction transferable |
| `DueDate` | `ConceptAs<DateOnly>` | `NotSet` (`DateOnly.MinValue`) | `DateOnly`, never `DateTime` — see §3 |
| `ListKind` | enum | `None` | Purely a label. **Nothing in the model branches on it and nothing ever will.** It picks an icon so "Rema" and "Byggern" do not read as the same errand at arm's length in a car park |

Every optional value is a **sentinel, never a null**, so no event field is ever
nullable.

---

## 2. Commands and state changes

Roles follow one rule: **everyone can use a shared surface; only a parent can
take one away.**

Everyone reads and ticks lists — a shopping list a child cannot help with is a
worse shopping list, and she is the one standing next to the shelf. Everyone adds
to them — the person who drank the last of the milk is the household's only
witness to the fact, and a model where she has to relay it through an adult has
lost the information between the fridge and the shop.

### Lists

| Command | Who may | What changes |
|---|---|---|
| `Lists/Start` | Child, Parent, Admin | Opens a list stream. `ListStarted(Title, Kind)` |
| `Lists/AddItem` | Child, Parent, Admin | Mints an `ItemId`, appends `ItemAddedToList(ItemId, Title, Quantity, Note)`. Rejected on an archived list |
| `Lists/TickItem` | Child, Parent, Admin | `ItemTicked(ItemId)`. Rejected if the line is not on the list |
| `Lists/UntickItem` | Child, Parent, Admin | `ItemUnticked(ItemId)`. The reverse, and a first-class slice |
| `Lists/RemoveItem` | Child, Parent, Admin | `ItemRemovedFromList(ItemId)` — the line leaves the read model, the event stays in the log |
| `Lists/Clear` | **Parent, Admin** | One `ItemRemovedFromList` per **ticked** line, then `ListCleared(ItemsCleared)`. Rejected when nothing is ticked |
| `Lists/Archive` | **Parent, Admin** | `ListArchived`. Lines stay exactly as they were |

**Ticking is reversible, and that is not a courtesy.** A fat finger on a phone in
a shop is the most common thing that happens to a shopping list; an app that
cannot take it back sends somebody home without the milk. Nothing in this app is
punitive or one-way.

**Untick is its own slice, not a second command in `Lists/TickItem`.** Routes are
generated from the slice namespace with the command name omitted (`Program.cs`),
so two commands in one namespace would be two commands claiming one route.

**`Clear` clears the ticked lines and only the ticked lines.** A grocery list is
rarely finished — the coriander nobody found is still wanted next time — so
emptying it wholesale throws away the part that was still working. It fans out
into individual removals rather than emitting one event the projection
interprets: a projection can only be told to drop a child by an event naming that
child, so a single "cleared" event would need the read model to grow a *second*
way of losing lines, and two paths out of one collection is how a list ends up
showing something that is not there. `ListCleared` follows as the record of the
sweep itself, which the removals cannot express — seven lines leaving together
because the shopping came home is a different fact from seven people each
changing their mind. **The read model does not react to `ListCleared` at all.**

**`RemoveItem` is open to everyone; `Clear` and `Archive` are not.** Striking out
a line somebody else wrote is ordinary use of a shared list and is recoverable by
typing it again. Clearing takes an unbounded number of lines off in one tap, and
archiving removes a whole surface from everyone — a packing list that vanished
mid-holiday because somebody was tidying is a thing a household remembers.

### Household tasks

| Command | Who may | What changes |
|---|---|---|
| `Tasks/Add` | Child, Parent, Admin | Opens a task stream. `TaskAdded(Title, Note, Due, Owner)` |
| `Tasks/Complete` | Child, Parent, Admin | `TaskCompleted` — carries nothing. Rejected if already done or dropped |
| `Tasks/Reopen` | Child, Parent, Admin | `TaskReopened` — clears **both** the done and the dropped flag. Rejected if already open |
| `Tasks/Reassign` | **Parent, Admin** | `TaskReassigned(Owner)`. `MemberId.NotSet` hands it back to whoever gets to it |
| `Tasks/Drop` | **Parent, Admin** | `TaskDropped`. Rejected if already dropped |

**Owner and due date are both optional.** Most of what a household has to do is
not assigned to anybody when it is first noticed, and most of it has no date.
"Fikse lekkasjen under vasken" wants doing, not scheduling. An app that demands a
name and a date before it will write something down is an app that stops getting
told things — which is precisely the failure this module exists to prevent.

**`Reassign` is the one non-destructive command that is gated.** Putting work on
another named person is an act of authority, exactly as assigning a chore is. The
app should not be the mechanism by which one adult silently hands their washing-up
to another. Unassigning is the same command with the unset sentinel — handing
something to nobody in particular is a destination, not a different move.

**`Drop` is distinct from `Complete`, and that distinction is why it exists.**
Half of what a household writes down stops mattering on its own: the appointment
was made another way, the part was bought, the leak turned out to be the
neighbour's. Without a way to say "this no longer needs doing", the only exits are
lying that it was done or leaving it to rot — and a board full of things nobody
intends to do is a board people stop reading. `Reopen` reverses it, which is what
makes dropping an easy decision rather than a final one.

**`Reassign` is the module's only `ICanProvideEventSourceId`.** It carries two
candidate ids, so the choice is stated rather than inferred: it is the task's. Who
owns a job is a fact about the job, and it changes hands. Keying it on the member
would file "somebody else is doing this now" under the person who *stopped* doing
it, and scatter one task's history across everyone who ever held it.

---

## 3. Read surfaces and consumers

| Read model | Kind | Consumer |
|---|---|---|
| `Lists/Detail.HouseholdList` | Projected, `[FromEvent<ListStarted>]`, children | The list screen, the kitchen tablet, both phones in the shop |
| `Tasks/Register.HouseholdTask` | Projected, `[FromEvent<TaskAdded>]` | Task management — live via `IMongoCollection.Observe()`, because two adults negotiating who rings the plumber are usually looking at once |
| `Tasks/Board.TaskBoardEntry` | **Shape-only, composed at the query edge** | The task board: open / overdue / mine / unassigned |

| Query | Roles | Returns |
|---|---|---|
| `HouseholdList.ListById(ListId)` | everyone | One list with everything on it |
| `HouseholdList.ActiveLists()` | everyone | Non-archived lists, ones with something outstanding first |
| `HouseholdTask.AllTasks()` | everyone | Live observable over every task, done and dropped included |
| `TaskBoardEntry.ForMember(MemberId)` | everyone | Open tasks that are theirs **or unassigned** |
| `TaskBoardEntry.ForHousehold(MemberId)` | everyone | Every open task; the id only makes `IsMine` mean something |

Every read surface is open to the whole household. There is nothing private on
one: no balance, no credential, and — by design — no record of who did what.

**Unassigned tasks appear on everyone's board rather than nobody's.** The
mental-load failure is never the job somebody owns. It is the one everybody
assumed somebody else had.

### Overdue is computed, never projected

`IsOverdue` and `IsDueToday` are derived at query time from
`IHouseholdClock.Today()`. This is a project rule, not a preference.

A stored overdue flag is correct for **at most one day**. The clock moves at local
midnight, no event is appended when it does, and so the projection goes quietly
wrong overnight and stays wrong — with nothing in the log that could ever correct
it. The durable half of the fact is the date somebody typed; the perishable half
is derived every time somebody looks. `DueDate.IsOverdueOn(today)` is a pure
function with its own specs (`Planning/for_DueDate/`), including the boundary that
matters: **a task wanted by Friday is not late on Friday.** A task with no date is
never overdue — nothing was promised, so nothing was missed, and a board that
turns red because somebody recorded a thought is a board people stop recording
thoughts on.

`ListItem.IsTicked` *is* stored, and the contrast is the point: the milk either is
in the trolley or is not, and that stays true across midnight, across devices and
across who is looking.

### The `[ChildrenFrom<T>]` trap, and what was done about it

`HouseholdList.Items` is fed by three events and emptied by one, each naming the
line it acts on:

```csharp
[ChildrenFrom<ItemAddedToList>(key: ItemId, identifiedBy: ItemId)]
[ChildrenFrom<ItemTicked>    (key: ItemId, identifiedBy: ItemId)]
[ChildrenFrom<ItemUnticked>  (key: ItemId, identifiedBy: ItemId)]
[RemovedWith<ItemRemovedFromList>(key: ItemId)]
IEnumerable<ListItem> Items
```

Each `ChildrenFrom` is what gives its event the **item id** as key and the list id
as parent key; the child's `[SetValue<ItemTicked>(true)]` /
`[SetValue<ItemUnticked>(false)]` then supply the mapping. Without the
`ChildrenFrom`, a bare `SetValue` on a child falls back to `$eventSourceId` — the
*list* id — and matches no line at all.

**There is deliberately no projected item count on `HouseholdList`.** A root-level
`[AddFrom]` or `[Count]` fed by `ItemAddedToList` — the same event that feeds
`Items` — makes the children collection come back **silently empty**, with nothing
anywhere to explain it. This codebase has been bitten by that once already.
`Outstanding()` and `Ticked()` are therefore methods over the children. If a
genuinely projected count is ever needed it belongs on a *second* read model,
never on this one.

**Archived lists are filtered out of `ActiveLists`, which is the opposite of what
the chore catalogue does** — and the difference is deliberate. A retired chore has
to stay visible to explain why it stopped appearing, and history points at it. An
archived list explains itself and nothing points at it, so leaving it in the
household's list of lists is clutter on the one screen people open in a shop.

---

## 4. Why this module is not gamified

No XP. No levels. No rewards. No unlock ladder. No streak. Nothing here touches
`MemberStanding`, and no event in `Varde.Planning` is read by any projection in
`Varde.Progression` or `Varde.Rewards`. The separation is structural, not stylistic.

**The mechanism that works on a seven-year-old is actively wrong on an adult.**
Points, levels and unlocks work by making an extrinsic reward salient. Applied to
a child learning that a household is a thing you contribute to, that is a scaffold
you eventually remove. Applied to an adult ringing a plumber, it is an insult and
a distortion: it prices work that is not for sale, and it invites the question
this whole app is built to avoid — *hva får jeg for det?* An adult writing "ring
rørleggeren" onto a list must not find themselves inside a points economy.

**A shared list that scores you stops being a shared list.** The value of the
grocery list is that anybody adds to it the instant they notice something. Attach
a tally to ticking and every tick becomes a small claim, every untick a small
retraction, and the cheapest way to look good is to tick things you did not do.
The list stops being a description of the household and becomes a description of
the members. This is why `ItemTicked` **carries nothing but the line's id** — not
who, not when. If the household wants to know who bought the milk, they ask.

**A measurement of housework between cohabiting adults gets used in an argument.**
Not maybe, not eventually — it is what such numbers are *for*. `TaskCompleted`
carries nothing at all: not who, not when, not how long it took. The event says
the task is done, which is the entire question anyone was asking. The mental load
this module lifts is the *remembering*, not the scoring, and a task list that
quietly tallies who cleared the most lines has re-invented the thing the adults
were trying to get away from.

**And it is what makes the module outlive the game.** The gamified board depends
on the novelty holding. The list does not depend on anything: it is useful on week
one and identically useful in year three, because "what do we need from the shop"
does not get boring. Bolting a reward loop onto it would tie the durable half of
the app to the depreciating half — which is exactly the failure mode this module
was built to insure against.

Where the two worlds could have touched, they were kept apart on purpose:

| Temptation | What was done instead |
|---|---|
| Reuse `ChoreId` for tasks | Separate `HouseholdTaskId`, never convertible |
| Append task completion to the doer's stream, like a chore | Appended to the **task's** stream — there is no ledger for it to land in |
| Record who ticked / who completed | Recorded nowhere |
| Give an overdue task a penalty | Overdue is a *colour on a screen*, computed at read time, and nothing else |
| Let a child "earn" something for adding to the list | Adding is open to her because she is the witness, and it pays nothing |

---

## 5. Open — what this does NOT close

Each item names the decision that blocks it. None is a known defect; all are
scope.

**5.1 — ✅ Closed. The frontend is built.** This item used to read *"No frontend. No `.tsx` was
written … the React surfaces do not exist"*, and it was true when it was written. It is not any
more, and a backlog record has already argued from the stale version, so the correction is recorded
rather than deleted.

The blocker it named — where the two surfaces sit in the information architecture — was answered by
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md): the shared surfaces got
their own shell at `/house/*` rather than being folded behind `/parent/*`. What exists:

| Surface | Files | Route |
|---|---|---|
| The list of lists | `Source/Varde/Planning/Lists/Detail/ListsPage.tsx`, `ListsView.tsx` | `/house/lists` |
| One list | `Source/Varde/Planning/Lists/Detail/ListDetailPage.tsx`, `ListDetailView.tsx` | `/house/lists/:listId` |
| Starting a list | `Source/Varde/Planning/Lists/Start/StartListSheet.tsx` | — |
| The task board | `Source/Varde/Planning/Tasks/Board/TaskBoardPage.tsx`, `TaskBoardView.tsx` | `/parent/tasks` |
| Adding, reassigning | `Source/Varde/Planning/Tasks/Add/AddTaskSheet.tsx`, `Tasks/Reassign/ReassignTaskSheet.tsx` | — |

State modules are `Lists/Detail/listsState.ts`, `Tasks/Board/taskBoardState.ts` and
`Tasks/Add/addTaskState.ts`, specified under `Tasks/Board/for_taskBoardState/`. Strings are in
`Source/Varde/Locales/en/planning.ts` and `Locales/no/planning.ts`.

⚠️ **The list surfaces are on `/house/*` and the task board is on `/parent/*`.** That split is
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)'s and not this document's
— §2 opens lists to everyone deliberately, and the task board's *authoring* is what sits behind the
parent gate.

**5.2 — ✅ Closed. Messages come from `.resx`.** This item used to read *"Validator messages are
English literals, not `.resx`"*, left undone to avoid writing into a directory another agent was
rewriting. `Source/Varde/Resources/PlanningMessages.resx` and `PlanningMessages.nb-NO.resx` now
exist, and every `.WithMessage` under `Source/Varde/Planning/` resolves through
`PlanningMessages.*` — there are no string literals left. `Resources/for_messageParity/` is what
keeps it that way, and its `<remarks>` cites this module by name as the reason it was written.

**5.3 — No recurring tasks.** "Bestille dekkskift" happens twice a year;
"betale barnehageregningen" every month. Today each is written down again by hand.
*Blocked on:* whether a recurrence is a *template that spawns tasks* or a *task
that reschedules itself*. The first needs a second stream and a scheduler the
household LAN has no obvious home for; the second is cheaper but makes
`Tasks/Reopen` ambiguous — did the household undo a completion, or start the next
cycle? Not decidable without knowing whether the history of past occurrences is
worth keeping.

**5.4 — No list templates.** The standing weekly shop is retyped; last summer's
packing list is archived rather than copied.
*Blocked on:* whether "copy this list" is a command on `Lists` (a `Lists/CopyFrom`
slice) or a client-side convenience that just replays `AddItem`. The former puts
provenance in the log, which may or may not be worth an event type. Waiting on
5.3 — a template is close enough to a recurrence that deciding them separately
will produce two mechanisms.

**5.5 — Nothing links a task to a list.** "Fikse lekkasjen" plausibly wants a
hardware list attached to it.
*Blocked on:* a real instance of the need. A `ListId` on a task is one field and
one migration; it is also the seam through which two clean aggregates become one
tangled one, and it should not be added speculatively.

**5.6 — No notifications, no "due today" push.** The board tells the truth when
somebody opens it, and not before.
*No longer blocked — it is ruled out.* This item used to be blocked on *"the household deciding it
wants to be interrupted"*, and the household has since decided it does not:
[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md), *"nothing in this application ever
arrives uninvited."* The downside this item already named — an app that pings about the washing-up
is an app that gets muted, and a muted app is a dead one — is one of the arguments that ruling
rests on. There is deliberately no half-measure in the model waiting to be switched on, and now
there is a decision saying so.

⚠️ A task assigned to a member is still not notification-worthy *here*, but for a separate and
mechanical reason: `TaskAdded` lands on the **task's** stream rather than the owner's, so a reducer
keyed on the event source cannot produce a per-member notice.
[`NOTIFICATIONS.md`](NOTIFICATIONS.md) §6 owns that gap.

**5.7 — Query-edge composition is specified only through its pure functions.**
`DueDate.IsOverdueOn` has four specs covering both sides of the boundary and the
undated case, but `TaskBoardEntry.ForMember`/`ForHousehold` themselves are
unspecified, as `Progression/Profile` also is.
*No longer blocked, and the blocker's own reason is gone.* This item used to say the codebase had no
established way to fake `IReadModels` in a `Specification`, and that `Chores/Board` was unspecified
for the same reason. Both have since been settled by
`Source/Varde/Chores/Board/for_BoardEntry/`, which substitutes `IReadModels` outright and says why
in `given/a_household_with_two_children.cs`: *"IReadModels is substituted rather than driven from
events because ForMember calls GetInstances, which needs a Chronicle silo the in-process harness
does not run."* Copying that shape is now the whole task for this module.

**5.8 — `ListKind` is a closed set.** A household wanting "Apotek" gets `Other`.
*Blocked on:* evidence that it matters. Free text was rejected on purpose — a
household that types its own categories ends up with "Mat", "mat" and "Matvarer"
and no way to group them — so the fix, if needed, is more enum members, which
costs one line and no migration.
