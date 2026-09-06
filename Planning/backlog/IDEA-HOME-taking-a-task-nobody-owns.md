# A member can volunteer for an unassigned task

✅ **Shipped 2026-08-28.** `Tasks/Take` lets any signed-in member take an open unassigned task for
themselves or hand their own task back to nobody. `Tasks/Reassign` remains parent-only because handing
work to somebody else is still an act of authority.

**Evidence:** six command specs cover the admitted and refused shapes, board-state specs pin the
control independently of date bands, the generated proxy is produced by the Release build, and all
backend and frontend gates pass.

## What it is

`Tasks/Take` — a member says a task is theirs, or hands their own task back to nobody in particular.
Open to everyone, and about themselves only.

## Why it earns its place

Two moments, and the second one is the expensive one.

**The ten-year-old.** "Vanne plantene" has been on the board unassigned for a week. She would do it,
and she would rather it said so. Today she cannot say so; a parent has to reassign it to her, which
turns volunteering into being given a job — the exact inversion of what she was offering.

**Two adults and one plumber.** "Ring rørleggeren" is unassigned. One adult starts on it Tuesday
morning; the other, looking at the same board Tuesday afternoon, sees an open unassigned task and
rings the plumber too. The board is live for precisely this reason —
`HouseholdTask.AllTasks` is an observable because *"two adults negotiating who is ringing the plumber
are the whole audience for this screen"* — and it renders the negotiation without offering any way to
conclude it.

### The rule that produced the gap, and why it does not reach this case

[`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §2:

> **`Reassign` is the one non-destructive command that is gated.** Putting work on another named
> person is an act of authority, exactly as assigning a chore is. The app should not be the mechanism
> by which one adult silently hands their washing-up to another.

Every word of that is right, and every word of it is about the *recipient being somebody else*. The
gate is on the wrong axis: it asks *who is doing the assigning* when the thing it is protecting is
*who is being assigned to*. Rotate it, and the whole of "take an unowned task for yourself" falls out
as obviously permitted — nobody's washing-up is being handed anywhere.

This is the pattern [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) rule 17 already names:
*"Authorization is `[Roles]`; ownership is a validator rule."* `Reassign` currently spends a `[Roles]`
gate on something that is an ownership question, and the Calendar module has already worked the same
problem out the other way — a child may schedule, move and cancel **her own** entries, and needs a
parent only for somebody else's
([`../design/CALENDAR.md`](../design/CALENDAR.md) §2, *"Roles: authority over a plan, not over a
screen"*). Planning should reach the same answer for the same reason.

## What it touches

| Contract | Consistent? |
| --- | --- |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §2, `Reassign` is gated | Yes — `Reassign` keeps its gate and its meaning entirely. This is a different command with a different rule, not a relaxation of that one |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4, the module is not gamified | Yes. Taking a task earns nothing, unlocks nothing, and is counted nowhere |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | Yes — no tally of who took what, no history of takings |
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) | Untouched, and must stay so: `HouseholdTaskId` is not convertible to `ChoreId`, a household task is neither a Plikt nor an Oppdrag, and a child taking one must not find herself inside the points economy |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) rule 17 | This is the rule, applied |

⚠️ **The honest tension.** [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4 says the module
records nobody, and an owner is a record of somebody. It already is: `TaskAdded.Owner` and
`TaskReassigned.Owner` exist today. The line the module actually draws — and this record does not
move it — is that **ownership is forward-looking** ("who is going to") while **completion records
nothing at all** (`TaskCompleted` carries no payload, deliberately). Taking a task states an
intention; finishing it still tells the household nothing about who.

## Which module and which slices

**Planning — one new state change. No new event type.**

```
Tasks/Take(HouseholdTaskId, MemberId)  →  TaskReassigned(Owner)
```

**Reuse `TaskReassigned`.** The fact is the same fact — *this task now belongs to this person* — and
`HouseholdTask` already projects it. A second event giving the read model a second way to change
owner is the "two paths out of one collection" failure [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md)
§2 already argues against for `ListCleared`. The usual counter-argument, that the two events have
different audit stories, does not apply in a module that deliberately records no audit story.

`[Roles(Child, Parent, Administrator)]`, and three validator rules — all in the whole-command `Must`
form, because an omitted concept arrives null
([`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) rule 15):

| Rule | Why |
| --- | --- |
| The task is open — not completed, not dropped | Taking a finished task is meaningless; `Reopen` is the command for that |
| The task is unassigned, **or** already the caller's | Idempotent, and it is what keeps `Take` from being `Reassign` with the gate filed off. Taking something off another named person is still an act of authority and still needs `Reassign` |
| `session.Is(command.MemberId)` | A member may only take a task **for themselves**. This is the rule doing all the work; without it the command is a hole straight through §2 |

**Handing it back** is the same command with `MemberId.NotSet`, guarded by the same ownership test
against the *current* owner — following the module's own precedent: *"Unassigning is the same command
with the unset sentinel — handing something to nobody in particular is a destination, not a different
move."*

`Tasks/Take` needs no `ICanProvideEventSourceId` reasoning of its own beyond `Reassign`'s: it carries
two candidate ids and the answer is the task's, for the same reason — *"Who owns a job is a fact about
the job, and it changes hands."* State it in the `<remarks>` rather than inheriting it silently.

**Done when:** any member can take an open unassigned task for themselves and hand their own back,
with no parent involved; taking a task that somebody else owns through this command is refused for
everyone, including a parent who must use `Reassign`, and taking one *on behalf of* somebody else is
refused for everyone.

**Verify by:** `Source/Varde/Planning/Tasks/Take/when_taking_a_task/` —
`and_nobody_owns_it.cs`, `and_a_child_takes_it_for_herself.cs`,
`and_she_tries_to_take_it_for_her_sister.cs`, `and_somebody_else_already_owns_it.cs`,
`and_the_owner_hands_it_back.cs`, `and_it_was_already_completed.cs`.
**Mutation:** delete the `session.Is` rule and `and_she_tries_to_take_it_for_her_sister` goes green —
which is the single assertion this whole slice rests on, and the reason it is written before the
code.

**Size by:** one new state-change slice, six specs, zero new event types, zero read-model changes.
`TaskBoardEntry.ForMember` already returns tasks that are the member's *or* unassigned, so the board
reflects a take with no query change at all.

## What would make this a bad idea

- **An owner column between two cohabiting adults is a ledger waiting to be read as one.**
  [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4 is blunt that *"a measurement of housework
  between cohabiting adults gets used in an argument. Not maybe, not eventually — it is what such
  numbers are for."* A board where taking is easy makes the owner column dense, and a dense owner
  column is one screenshot away from being evidence. The mitigation is structural and must hold: the
  board shows **open** work only, `TaskCompleted` stays empty, and there is never a query for "tasks
  taken by X".
- **It might make the unassigned pile worse.** If taking is easy, the tasks nobody takes become
  conspicuously untaken — and the mental-load failure this module names is *"the one everybody
  assumed somebody else had"*, which an owner column can make more visible or can simply relabel.
  Untested either way.
- **`Reassign` may just be miscategorised.** A one-line alternative is to open `Reassign` to everyone
  and put the whole rule in its validator. It is fewer moving parts, and it is rejected here only
  because a command whose permission depends on three payload conditions is harder to reason about at
  a glance than two commands with one job each — a judgement, not a fact, and worth revisiting by
  whoever implements it.
