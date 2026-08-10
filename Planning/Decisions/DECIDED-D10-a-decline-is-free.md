# D10 — «Ikke i dag» is free, and records nothing that can be counted

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** `Source/Varde/Chores/Decline/when_declining_a_chore/`
> (`and_it_is_the_members_own_board` asserts a single event on the stream and nothing else) and
> `Source/Varde/Chores/Decline/for_MemberSetAside/`
> **Raised by:** `Planning/design/NEURODIVERGENCE.md` §2.4 mechanism 4, §3.8, §5.3

## Decision needed
Every card on the board is a demand with no exit: a member can do it or leave it sitting there. Add
a way to say "not today", and if so, what does the app record about it?

## Why it's needed
Varde pays experience and kroner for prescribed tasks and gates better-paid work behind
accumulation. That is a token economy, and the thing that decides whether a token economy is a
**record** of what happened or a **price** on participation is a small number of mechanisms. Four of
the five are already structurally impossible here — nothing decreases, the reward is never offered
in advance, only work is rewarded, nothing ranks members. The fifth is refusability, and it was
missing entirely.

The second reason is sharper. Under a demand-avoidant profile the trigger is perceived loss of
autonomy rather than the content of the task, and the person frequently *wants* to do the thing and
cannot. A system that only distinguishes "did" from "did not" silently encodes **able** as
**willing**, so every consequence attached to non-completion lands on the wrong thing. The existence
of a refusal that costs nothing is often what makes action possible at all: the demand stops being a
demand once declining it is free, and people who could not act under obligation frequently do once
the obligation is gone.

## Decision
**Every chore can be set aside for the day, by the member or by a parent on their behalf, at zero
cost.** No experience, no money, no total moves. No penalty, no reason is asked for, no count is
kept, and it appears on nobody else's surface. It applies to today only; tomorrow's board is
computed fresh from the weekday mask and the chore is on it again, unchanged.

The chore **leaves** today's board rather than moving into a "skipped" section, which would be a
scoreboard for refusals.

> ⚠️ **2026-08-10 — this decision contradicts itself, and the contradiction is now reachable.**
> The sentence that follows says *"Completing it afterwards still works and still pays — declining
> and then doing it are both available."* Both halves are true of the **backend**: `Complete` still
> accepts, and `Board.SetAsideToday` deliberately lets a completion win. But the chore has left the
> board, so **no screen can reach it**, and the decline affordance built today makes that visible for
> the first time.
>
> Three ways out, and it is a ruling rather than a fix: accept that declining is final for the day
> and delete the second sentence; keep the card visible in a muted state so it can still be tapped,
> which softens "leaves the board"; or add a bring-it-back event, which is a slice rather than a
> button. **The ruling is not being re-litigated here** — only the fact that it cannot all be true at
> once. Completing it afterwards still works and still pays — declining and then
doing it are both available.

**And the counterpart:** when a chore is simply not done, the app does nothing. No overdue state, no
bell, no orange tint, no carry-over. A chore scheduled by a weekday mask is an offer that is open
today; nobody was promised it, so nothing was missed.

## Reason
It converts every card from a demand into an **offer**, which is the cheapest large improvement
available to the product. It is mechanism 4 of the five that decide whether the reward system is a
record or a price, and without it the reward system does not meet its own test. It also gives
inertia somewhere to go other than the card sitting there un-actioned all day, being a standing
accusation.

**The value is entirely in it being free**, which is why the storage shape is load-bearing rather
than an implementation detail. A stored history of declines is one `GROUP BY` away from "declined 4
times this week" — a compliance metric with a friendly name — and it would be written by somebody
with entirely good intentions inside a year. So `MemberSetAside` keys its children on `ChoreId` and
holds **one entry per chore carrying the latest date**, never a row per decline. The count is not
merely absent; it is unrepresentable without a new projection, which is a deliberate, visible act.
The read model has **no query method**, so it has no HTTP route and no generated proxy, and the
declines cannot reach a browser at all.

**The naming is part of the ruling.** The event is `ChoreSetAsideForToday`. "Skipped", "declined",
"missed" and "postponed" all describe a gap where something should have been; "set aside" is
something a person does. An event name outlives every screen that reads it.

**Tradeoff, stated honestly:** if it turns out nothing ever gets done, the answer is fewer chores,
not a removed decline.

## Scope
`Source/Varde/Chores/Decline/` — the `Decline` command, `ChoreSetAsideForToday`, and the
`MemberSetAside` read model. `Chores/Board/Board.cs` drops a set-aside chore from today's board
unless it was completed anyway. `ChoresMessages.Decline_MustBeOwnBoard` is the slice's only
validation message and must stay its only one: a decline that can be refused is not free.

These must never exist: a decline count, a decline history query, a "why not?" prompt, a reason
field, a skipped section on any surface, a parent-facing list of what anyone declined, or any rule
that rejects a decline for a chore that does not exist, is not scheduled today, or is already done.
