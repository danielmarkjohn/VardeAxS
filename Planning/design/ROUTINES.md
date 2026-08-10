# Routines — design brief

> **Status:** design contract — everything in §1–§5 is BUILT (`Source/Varde/Routines/`), **and so is
> the React surface §6.1 was written to say was missing.** Written 2026-08-06; §6.1 and §6.2
> re-measured against the tree on 2026-08-10 and rewritten. The rest of §6 is still open, and each
> item names the decision that blocks it.

A chore board answers *what is expected of you today*. It does not answer *what do I do
now*, and for a seven-year-old that is the question that actually blocks the morning. She
knows the bed needs making. She is standing in the hallway with one sock on.

This module is the answer, and it is worth building for one reason above all the others:
**it is the best-evidenced mechanic available for this age, and almost nobody ships it.**
Implementation intentions — if-then plans — were meta-analysed across 42 studies and
roughly 13 000 children (Breitwieser et al., *British Journal of Psychology*) at Hedges'
*g* = 0.31, and the effect was **larger in younger children** and in children with ADHD.
It helps most exactly where self-regulation is weakest. Every design decision below is
arranged around keeping the three conditions that produced that effect intact: a
contingent **if-then** phrasing, a child who **wants the goal**, and a plan that has been
**rehearsed at least once**.

---

## 1. Entities and identity

Two streams. Nothing else in the module owns state.

| Stream key | What its stream holds | What "the same one" means |
|---|---|---|
| `RoutineId` | What a routine **is** — defined, given steps, reordered, rehearsed, retired | One member's plan for one moment in the day. There is deliberately no household routine |
| `MemberId` | What a member **did** — every step ticked, every tick taken back | The person. Shared with `Chores` and `Progression`, which is what makes the chore bridge in §3 one append rather than a command calling a command |

Two ids that key nothing:

- **`StepId`** (`ConceptAs<Guid>`) — steps live on the routine's stream, so the stream key
  is the *routine* and every step on it shares that. The id is what lets exactly one of two
  similar steps be moved, removed or ticked. Minted by `AddStep`, never supplied by the caller.
- **`StepCompletionId`** (`ConceptAs<Guid>`) — the same member ticks the same step on many
  days, so neither the step nor the date alone identifies the entry. It exists mostly for
  `UndoStep`: a removal has to point at *one* entry, or a day in the past quietly loses its
  record.

The two concepts that carry the mechanic are `WhenClause` and `ThenAction` — see §2.
`Weekdays` is **reused from `Chores`**, not copied: it is the same question (which days does
this run) answered by the same bit test against today, and a second mask would be two things
to keep in step for no gain.

### Why the tick is on the member's stream and not the routine's

Same call `Chores/Complete` makes, for the same reason: doing something is a fact about a
person's day, not a property of the plan. Keying ticks on the routine would put every
member's mornings in one stream and leave "what did Emily do today" as a scan across every
plan the household has ever written.

It also buys the chore bridge for free — see §3.

---

## 2. Why if-then, and why anchors instead of clock times

### The unit is a sentence, not a verb

The thing the meta-analysis measured is a **contingent plan**: *"Når jeg er ferdig med
frokost, så setter jeg tallerkenen i oppvaskmaskinen."* Not "puss tenner". The contingency
is what carries the effect — the plan names a cue, and the cue does the remembering instead
of the child. A bare imperative is a *goal* intention, which is the control condition, not
the treatment.

So the two halves are modelled separately (`WhenClause`, `ThenAction`), stored separately,
and **joined for rendering in exactly one place** — `StepRevelation.PlanFor`. One place,
so no surface can drift into showing half of it. Both halves are required: `AddStep` refuses
a step with no *når*, which is the single cheapest thing this module does to stay on the
evidence.

The *når* is free text rather than generated from the anchor, because the sentence has to be
one the child recognises as hers. In practice a step's *når* is the previous step's *så*,
and the editor can suggest that — but it stays editable at the table, where the plan is
supposed to be written.

### An anchor is a named event, never a time

A seven-year-old can read *17:00* off a clock face and cannot use it as a duration budget.
Research on children's time cognition puts a reliable sense of **a day** in place around this
age, **a week** at the very edge of it, and **a month** well beyond it. "Kl. 08:00" is a
number she can recite and cannot act on; "etter frokost" is an event she has just lived
through.

`Anchor` therefore has six members and no clock field anywhere beside it:

| Anchor | The transition it names |
|---|---|
| `NårJegVåkner` | The first thing, before anything else has happened |
| `EtterFrokost` | The plate leaving the table |
| `EtterSkolen` | Coming through the door — bag, shoes, jacket |
| `FørMiddag` | Laying the table, washing hands, clearing homework off it |
| `EtterMiddag` | Clearing, the dishwasher, the kitchen back to how it was |
| `FørLeggetid` | Teeth, pyjamas, tomorrow's bag by the door |

The sorting test for adding a seventh is **would anybody in the house say it out loud**. A
member nobody names is not an anchor, it is a schedule with a Norwegian label on it.

**The enum's numbering is the order the day happens**, and that is load-bearing: anchor order
is the sort order in every surface. Never renumber to slot something in — append, or reorder
the values as a set, or a stored anchor changes meaning.

Norwegian, like `Plikt` and `Oppdrag`. These strings are what the family says to each other;
an English vocabulary in the code would sit between the model and the conversation it models.

**Do not add a clock-time member and do not add a time-of-day field.** The moment a routine
can say 08:00 it will, because that is how adults think about mornings, and the app stops
working for the person it is for.

### Rehearsal is the third condition, and it is where the effect lives

The literature does not say that *writing* an if-then plan works. It says *forming* one does,
and forming it means the child has said it. `Rehearse` records that the routine has been
walked through once, and `Routine.HasBeenRehearsed` surfaces it.

It is a **threshold, not a counter** — the evidence is about at-least-once, and a count
invites a screen that asks for more. An unrehearsed routine is not flagged as broken; it is
a plan that has not yet had the one thing done to it that makes plans work, and the setup
screen can offer to do it. The rehearsal is recorded against the routine's **owner**, not
whoever held the tablet: a parent tapping through it beside the child is exactly what
rehearsing means here.

An empty routine cannot be rehearsed. That is the one refusal in this module made for the
child's sake rather than the household's bookkeeping — setting the flag the whole design
leans on while nothing had happened would hollow it out.

---

## 3. Commands and state changes

| Command | Who may | What changes |
|---|---|---|
| `Define` | Parent, Administrator | Opens a `RoutineId` stream. `RoutineDefined` — title, anchor, the member it belongs to, the weekday mask. Carries **no steps** |
| `AddStep` | Parent, Administrator | `StepAddedToRoutine` on the routine's stream — the two halves, an optional `ChoreId`, and the position, which is always the end. Capped at `AddStepValidator.MaximumSteps` (7) |
| `ReorderSteps` | Parent, Administrator | One `RoutineStepMoved` per step, then `RoutineStepsReordered` as the record of the act. Refused unless the new order lists every step exactly once |
| `RemoveStep` | Parent, Administrator | `StepRemovedFromRoutine`. Removed outright, not struck through |
| `Retire` | Parent, Administrator | `RoutineRetired`. The plan stays in the log and drops out of the day |
| `Rehearse` | Child, Parent, Administrator | `RoutineRehearsed(RehearsedBy, RehearsedOn)` on the routine's stream. Refused on an empty or retired routine, or by someone else's child |
| `CompleteStep` | Child, Parent, Administrator | `RoutineStepCompleted` on **the member's** stream — plus `ChoreCompleted` when the step is wired to a chore. See below |
| `UndoStep` | Child, Parent, Administrator | `RoutineStepUndone` on the member's stream, naming the tick it takes back |

Editing the plan is parents-only, the same as chores, because the routine is a household
agreement and the role split in this app has always been about authority rather than age.
That is a statement about the permission model and nothing else — the plan is meant to be
written *with* the child, in her words, and the evidence is explicit that a child who does
not want the goal gets no effect. The app cannot enforce that conversation. It can refuse to
pretend the plan works without it, which is what §2's rehearsal flag is for.

`CompleteStep` and `UndoStep` name the member in the payload rather than taking her from the
session, because a parent legitimately taps for a young child who is not holding the tablet.
The validator is what makes that safe: `session.Is(memberId) || session.IsParent`. Both
implement `ICanProvideEventSourceId` and return the **member**; `AddStep` implements it and
returns the **routine**, because its `ChoreId` is a reference to another stream rather than
the stream the fact belongs on.

### The chore bridge points one way

A step may complete a chore. A chore knows nothing about routines, and **`Chores/` needed no
changes at all**. The mechanism is that `ChoreCompleted` is already a fact about a person's
day and already keyed on the member — the same stream `CompleteStep` writes to — so ticking
a wired step appends both events at once and the chore board learns about it through the
projection it already reads.

Three consequences, all deliberate:

- A step wired to a chore **already completed today** still ticks. She did the thing and the
  app says so; it simply does not pay for it twice.
- A step wired to a **retired or deleted** chore still ticks. A parent retiring a chore and
  forgetting the routine points at it is ordinary, and breaking a child's morning over
  household bookkeeping she cannot see is not an option.
- `UndoStep` **does not take back what the tick earned.** Experience and money already
  credited are never clawed back in this app. Undoing a tick corrects a plan's record; it is
  not a punishment. The asymmetry is intentional and should stay.

### Un-ticking is a first-class command

The person tapping is seven, the tablet is in a hallway, and the most common thing that
happens to a list of small taps is a wrong one. An app that cannot take a tap back teaches
that taps are dangerous, and a child who is careful about tapping stops using the plan.

`UndoStep` leaves **no trace**: no "was undone" mark, no correction row, nothing. The step
goes back to simply not being done, because a trace is a record of a mistake and this app
does not keep those about children.

---

## 4. Read surfaces and consumers

| Read model | Kind | Fed by | Read by |
|---|---|---|---|
| `Routine` (`Catalog/`) | State view | The routine's stream | The editing screens; `StepRevelation`; every command validator in the module |
| `MemberRoutineLog` (`Progress/`) | State view | The member's stream | `StepRevelation`; `CompleteStepValidator`; `UndoStep.Provide` |
| `RoutineToday` / `RoutineStepToday` (`Today/`) | Composed view | Nothing — assembled at the query edge | The surface a child actually meets |

Queries: `Routine.AllRoutines` (live observable, retired included, for the editing screen),
`Routine.RoutineById`, `Routine.RoutinesFor` (a member's live routines ignoring the weekday
mask, so Saturday's plan can be edited on a Tuesday), and `RoutineToday.ForMember` — the one
that matters. All are open to everyone in the household: a routine is a shared agreement, and
the point of the kitchen tablet is that everybody can see how the morning is meant to go.

### Two read models, and why they may not be merged

`MemberRoutineLog` keys on the member, exactly as `MemberStanding` and `MemberCompletionLog`
do — but it is a **third** read model rather than a field on either. Two reasons. The chore
log feeds money (`PayoutQueueEntry` walks it to work out what a parent owes), and a routine
tick is not payable, so merging would put un-priced entries in the middle of a ledger. And a
second `[ChildrenFrom]` collection on that read model is exactly the shape that has already
failed in this codebase once.

**Neither `Routine` nor `MemberRoutineLog` carries a root-level `[AddFrom<T>]` or `[Count<T>]`
fed by the same event as its children collection**, and neither ever may. That combination
leaves the collection silently empty while the root value projects correctly, with nothing
thrown and nothing logged — see `Progression/Standing/CompletionLog.cs` for the full
reproduction and what it cost. Counts in this module are methods over the children. The
root-level clauses that *are* present (`HasBeenRehearsed`, `IsRetired`) are each fed by their
own distinct event, which is why they are safe.

### Step order

Order arrives one step at a time, by an event naming the step it moves, because that is the
only way a projection can change a child. `ReorderSteps` therefore fans out into
`RoutineStepMoved` events and follows with `RoutineStepsReordered` as the record of the act —
the same shape `Planning/Lists/Clear` uses, for the same reason. The read model deliberately
does not react to the summary event at all, which keeps exactly one way for a step to change
place. `Routine.OrderedSteps()` sorts by position at read time, because a projected children
collection carries no promise about order.

### `StepRevelation` is a static class, not a method on the read model

The composition lives in `Routines/StepRevelation.cs`, beside `Levelling` and `UnlockLadder`
in spirit. Not by preference: Arc routes a static method on a `[ReadModel]` by its return
shape, so a composition helper living on `RoutineToday` would be published as an HTTP endpoint
taking read models as parameters. It is also the only backend code in the module that can be
specified without an event store, which is why nine of its specs are pure function calls.

---

## 5. Step revelation — why one at a time

A seven-year-old holds about two or three items in working memory. **A twelve-item list is a
demand, not a plan** — the usual result is that she reads none of it and asks an adult what to
do, which is precisely the dependency the routine was written to remove.

So `RoutineToday` is shaped so that rendering *one* step is the easy thing and rendering the
wall takes extra work:

- `NextStepId`, `NextWhen`, `NextThen` and **`NextPlan`** — the current step, pre-joined into
  the full if-then sentence, ready to put on screen with no logic at the edge.
- `Steps` still carries the whole chain, each entry knowing `IsDone`, `IsNext` and `Position`,
  so a progress dots row or a review screen is possible — but it is a second thing you reach
  for, not the default.
- `StepCount`, `StepsDone`, `StepsRemaining`, `IsFinished` — a count of the chain, so a UI can
  celebrate finishing the routine **once** rather than congratulating every tap. A screen that
  cheers each tap teaches that the tap is the achievement.

The next step is **the first one not ticked, in the plan's own order**. Ticking step three
before step two is allowed, changes nothing, and simply means the next step is two: the plan
is a guide, not a gate. An app that refused out-of-order taps would be correcting a child for
doing the right things in the wrong order.

An empty routine is **not** finished. `IsFinished` is `steps.Count > 0 && stepsDone ==
steps.Count`, because telling a child she completed a plan with nothing in it is the app
lying to her — and zero-of-zero is exactly where a naive `done == count` would.

### The tone constraint, stated as a structural one

**Nothing in this module counts what was not done.** There is no missed count, no skipped
day, no adherence rate, no streak, no "broken chain" flag — and, more importantly, **there is
nothing in the model to build one from.** A step left un-ticked produces no event, no row and
no field anywhere. `MemberRoutineLog` records ticks and only ticks.

That is the design, not an omission. A future change that wants a "missed" badge has to invent
the fact first, and inventing a fact is a decision someone has to make on purpose — which is
the friction this shape exists to create. `StepsRemaining` is phrased as what is left, never
as what is behind. `Step_RoutineMustBeLive` says a routine is retired, never that somebody let
it lapse. `CompleteStep_AlreadyDoneToday` states the fact and stops; it never says "you
already did that". `UndoStep_NotDoneToday` describes a state and never suggests a mistake.

This app reports. It does not nag. See the deliberate absences in
[`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) — this module is bound by all of them
and adds one of its own.

---

## 6. Open

Each item names the decision that blocks it, not just the missing code.

1. **✅ Closed. The frontend is built.** This item used to read *"No frontend. There is no `.tsx` and
   no `Locales/routines.ts` yet, so the module has no surface a household can touch"*, and it was
   true when it was written. The correction is recorded rather than deleted, because the claim was
   cited elsewhere while it was stale.
   - The child's surface: `Source/Varde/Routines/Today/RoutineTodayPage.tsx` and
     `RoutineTodayView.tsx`, at `/house/routines`, with `Today/routineTodayState.ts` behind them.
     §5 did its job — one step is what the page renders by default.
   - The editing surface: `Source/Varde/Routines/Catalog/RoutineCatalogPage.tsx`,
     `RoutineCatalogView.tsx` and `RoutineEditor.tsx`, at `/parent/routineplans`, with
     `Catalog/routineCatalogState.ts` and the module-level `Routines/anchorState.ts`.
   - Strings: `Source/Varde/Locales/en/routines.ts` and `Locales/no/routines.ts`.

   Where the two surfaces sit is
   [D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md)'s ruling, not this
   document's: the routine a household follows is shared, the catalogue that authors it is parent
   work.
2. **✅ Closed. The *når* is suggested, in the frontend.** This item used to say the model supported
   the suggestion and nothing offered it, and recorded the open question as *"whether a suggestion
   is a backend default … or a frontend affordance. Today's answer is frontend."* That is the answer
   that shipped: `RoutineEditor.tsx` calls `suggestedWhen(steps)` and offers the previous step's
   *så* as a one-tap fill, editable before it is submitted. No Norwegian copy entered C#, and the
   phrasing the child rehearsed is still the phrasing that is stored.
3. **Rehearsal is never asked for again.** The flag is at-least-once and stays true forever.
   Blocked on: whether a plan that has changed substantially since it was rehearsed should
   quietly go back to unrehearsed. That would need a rule about what "substantially" means, and
   the wrong rule turns a helpful prompt into nagging.
4. **A routine cannot be shared or copied between members.** Two children with the same
   after-school routine are two independent plans. Blocked on: whether a copy is a template
   (which needs its own entity) or a one-shot duplicate at define time. The duplicate is the
   reversible choice and nobody has asked yet.
5. **Nothing observes routines for `Progression`.** Ticking a step earns no experience of its
   own — only the chore it stands in for does. Blocked on: whether finishing a *chain* should be
   worth something, which is a real product question. It is the one place a reward could attach
   without violating §5, because finishing is a positive fact rather than the absence of a
   negative one.
6. **No notification, no reminder, no prompt at the anchor.** The app never tells a child it is
   time. This is the module's sharpest edge — a push at 08:00 is a clock time wearing a costume, and
   would undo §2. **It is now settled rather than open:**
   [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) rules that nothing in this
   application arrives uninvited, which forecloses the delivery half of the question outright. What
   the sentence above still specifies is the shape anything on-screen would have to take: triggered
   by something that actually happened, never by an hour.
7. **`AddStepValidator.MaximumSteps` is 7 on judgement, not evidence.** It is the longest
   morning a household plausibly runs end to end. Blocked on: seeing whether real routines press
   against it. Raising it is safe; lowering it later is not.
8. **A retired routine's ticks stay in `MemberRoutineLog` forever.** Nothing reads them, and
   they cost nothing. Blocked on: whether a "what did she do last spring" surface ever wants
   them, which would also decide whether a removed step's history should be resolvable back to
   its wording.
