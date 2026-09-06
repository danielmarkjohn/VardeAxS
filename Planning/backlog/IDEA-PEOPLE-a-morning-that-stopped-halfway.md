# A routine underway can now be finished for the rest of today

✅ **Fixed 2026-09-06 with the same free-exit rule as D10.**

`Routines/SetAside` records `RoutineSetAsideForToday` on the member stream and a private
`MemberRoutinesSetAside` keeps one latest state per routine with no query or count. `StepRevelation`
leaves it off today's result. A later `CompleteStep` emits `RoutineResumedForToday` and brings it back.
The child control says «Ferdig for nå» and appears only after progress, never before start or after
completion. Focused backend specs passed 14/14, all Routines specs 156/156, and the live path passed
7/7 from start through exit and resume.

## Original proposal

## What it is

«Ferdig for nå» on a routine: the member (or a parent on their behalf) says the morning is over, the
plan closes for the day, nothing is recorded as missed, and tomorrow it is back unchanged. The
routine counterpart of [D10](../Decisions/DECIDED-D10-a-decline-is-free.md), built to the same shape
because D10 already solved the hard part.

## Why it earns its place

Six-step Morgenrutine. She does three. The car is leaving.

`RoutineToday.ForMember` now reports `StepsRemaining: 3` and `IsFinished: false`, and it will report
that until local midnight. The card sits on the hallway tablet all day saying three are left.

[`ROUTINES.md`](../design/ROUTINES.md) §5 is careful that `StepsRemaining` is "phrased as what is
left, never as what is behind", and that is right about the **wording**. It is not the whole problem.
A standing count of outstanding obligations on a shared display is the object
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §4.5 argues hardest against, and §1.4 adds the
part that makes it specific: an unavoidable standing reminder of an unmet obligation is the
highest-friction form of demand there is — it cannot be dismissed, cannot be closed, and re-asserts
itself every time you walk past. It is a demand with no off switch, in your hallway.

**The asymmetry is what makes this a gap rather than a preference.** D10 shipped `Chores/Decline`: a
chore Emily cannot face leaves her board at zero cost, and D10's reasoning for it — that a system
distinguishing only "did" from "did not" silently encodes _able_ as _willing_ — is not a fact about
chores. It is a fact about her. The routine has no equivalent, and a six-step chain is a larger
demand than any single card on the board.

## What it has to be, and D10 already decided most of it

| Constraint                                                                 | Because                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One entry per routine holding the **latest** day, never a row per stopping | A stored history is one `GROUP BY` from "stopped halfway 4 times this week". `MemberSetAside` is shaped this way on purpose and the shape is the safeguard                                                                                                     |
| **No query method on the read model**                                      | Arc builds the wire surface from query methods. No method means no route, no proxy, and no way for the browser to learn it — the same mechanism keeping the PIN verifier off the wire                                                                          |
| No reason is asked for                                                     | «Hvorfor ikke?» demands an account, and being unable to produce one is experienced as being caught in a lie                                                                                                                                                    |
| Reversible for the rest of the day                                         | Ticking any step on the routine brings it back. Nothing in this app is one-way                                                                                                                                                                                 |
| Invisible on everybody else's surface                                      | The parent finds out by living in the house                                                                                                                                                                                                                    |
| A parent may do it for a child                                             | The same rule `CompleteStep`, `UndoStep` and `Decline` all use: `session.Is(memberId) \|\| session.IsParent`. A parent closing a child's morning on a hard day _is_ the app doing its job — it removes the demand without the child having to pick up a tablet |

**What it is not:** a partial completion. Nothing records how far she got. `MemberRoutineLog` records
ticks and only ticks, and this adds a fact about _the plan for today_, not about the chain.

**On the name.** The slice is `SetAside` rather than `Decline` because the chore case is usually a
refusal before starting and this one is usually a stop partway — but the **events** match
(`ChoreSetAsideForToday` / `RoutineSetAsideForToday`), and that is the half that has to still read
right in ten years. D10's rule applies verbatim: named for the choice, not for the shortfall. Nothing
in this slice may be called skip, postpone, missed or abandoned.

## What it touches

- **[D10](../Decisions/DECIDED-D10-a-decline-is-free.md)** — this is D10's reasoning applied to the
  second surface. The two must not diverge; if one grows a count the other will follow.
- **[`domain.md`](../../.ai/rules/domain.md)** — no penalties, no negative events, nothing that
  decreases. Consistent: setting a routine aside costs nothing and the read-model shape is what keeps
  a rate unrepresentable.
- **[`ROUTINES.md`](../design/ROUTINES.md) §5** — "nothing in this module counts what was not done,
  and there is nothing in the model to build one from". This adds exactly one fact, and it is a
  positive one: _a person decided the morning was over_. It is not the absence of a negative one.
- **D3.** No ruling needed.

## Where it lands

`Routines/SetAside/` — one new state-change slice, everything in one file.

| Artifact                                         | Shape                                                                                                                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SetAside(MemberId, RoutineId)`                  | `[Command]`, all three roles, `ICanProvideEventSourceId` returning the **member** — same choice `CompleteStep` and `Chores/Decline` make, same reason: what is on a person's day is a fact about that person |
| `RoutineSetAsideForToday(RoutineId, SetAsideOn)` | `[EventType]`, member's stream, `DateOnly` because the household's day is what is described                                                                                                                  |
| `MemberRoutinesSetAside`                         | `[ReadModel]`, `[FromEvent<MemberJoinedHousehold>]`, `[ChildrenFrom<RoutineSetAsideForToday>(key: RoutineId)]`, **no query method**, one `IsSetAside(routineId, on)` method and no overload that counts      |

`StepRevelation.ForDay` gains the set-aside record and leaves that routine off today's result. It is
already a pure static function taking everything it needs, so it stays specifiable without an event
store.

**Done when:** a member or a parent can close a routine for the day from the routine's own surface;
it leaves `RoutineToday.ForMember`; ticking a step on it brings it back; tomorrow's day is computed
fresh from the weekday mask and it is there unchanged; and nothing anywhere can answer "how many
times".

**Verify by:**
`Source/Varde/Routines/SetAside/when_setting_a_routine_aside/and_it_is_the_members_own_routine.cs`
asserting exactly one event on the member's stream and nothing else;
`.../and_a_sibling_tries_it.cs` (refused);
`Source/Varde/Routines/SetAside/for_MemberRoutinesSetAside/when_the_same_routine_is_set_aside_on_three_days.cs`
asserting **one** entry carrying the latest date — the same spec `Chores/Decline/for_MemberSetAside/`
already has, for the same reason;
`Source/Varde/Routines/for_StepRevelation/when_a_routine_was_set_aside_today/`.
Mutation: key the children collection on the date instead of the routine and the three-days spec goes
red with three entries.

**Size by:** one new state-change slice (command, event and read model in one file), one changed pure
function (`StepRevelation.ForDay`), two locale keys, one control on the routine surface.

## What would make this a bad idea

- **If the child ever reads it as giving up.** «Ferdig for nå», never «hopp over». If the string is
  wrong the slice is worse than nothing, because it hands her a button that says she failed.
- **If a parent surface grows "Emily set her morning aside 4 times this week."** The read-model shape
  is the only thing preventing it and relaxing it is the whole harm. A parent who wants to know how
  the mornings are going lives in the house.
- **If it becomes automatic.** A routine that closes itself at 09:00 is a deadline with a soft face,
  and a deadline the app imposes is a control the member did not choose and cannot decline
  ([`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.12).
- **If it is offered before she has started.** A "close this" control on an untouched routine at
  07:00 is the app suggesting she will not manage. It belongs on a plan that is already underway, or
  it belongs behind the same long-press that complete-on-behalf uses.
