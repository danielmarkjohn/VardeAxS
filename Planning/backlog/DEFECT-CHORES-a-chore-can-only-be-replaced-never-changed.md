# A chore could only be replaced, never changed — and replacing it minted a second payable copy

✅ **Closed by `Chores/Amend`.** The slice amends a definition in place, so the `ChoreId` the
once-a-day guard keys on survives a reprice. `Amend.cs`, `AmendChoreDialog.tsx`, `amendChoreState.ts`,
`when_amending_a_chore/`, plus projection specs under `for_ChoreDefinition/` and `for_MemberStanding/`
— the last of which is where the load-bearing constraint lives: an amendment **must not reach a past
completion**, because `ChoreCompleted` copies title, kind, reward and level as they stood that day.

⚠️ **The record is kept and its opening was wrong in a way worth keeping.** *"`Chores/` holds
`Define`, `Complete`, `Decline` and `Retire`, and nothing else"* was an absence claim about a folder,
which is the shape most certain to expire — the folder now holds nine slices. The *money* reasoning
below is what earned the fix and is still the reason `Amend` must never be re-implemented as
retire-and-redefine behind a friendlier button.

The original filing follows unchanged.

## The filing, 2026-08-07

🟠 **There is no command that edits a chore.** `Chores/` holds `Define`, `Complete`, `Decline` and
`Retire`, and nothing else. To raise «Vaske bilen» from 15 kr to 20 kr a parent must retire it and
define it again — which produces a **new `ChoreId`**, and the once-a-day guard keys on `ChoreId`.

⚠️ The consequence is a money defect, reachable today, with one child, using only the buttons the app
already has.

## What is actually true

Traced by reading, not by running — see *Verify by* for the mutation that would settle it.

- `Source/Varde/Chores/Define/Define.cs` → `Handle()` returns `(ChoreId.New(), new ChoreDefined(...))`.
  **Every definition mints a fresh stream id.** There is no "define under the existing id" path.
- `Source/Varde/Chores/Retire/Retire.cs` → `ChoreRetired` sets `ChoreDefinition.IsRetired`, and
  `Chores/Board/Board.cs` filters on it. The chore stops appearing; nothing else happens.
- `Source/Varde/Chores/Complete/Complete.cs` → `CompleteValidator` refuses a second completion via
  `completionLog.HasCompleted(command.ChoreId, clock.Today())`. **The identity in that rule is the
  chore id.**
- So: Emily does «Vaske bilen» at 10:00 and is credited 15 kr. At 11:00 a parent decides the job is
  worth 20 kr, retires the chore and defines it again. The new definition has a new id, is scheduled
  today, is unlocked, and is **not** in her completion log. It appears on her board as undone. She
  taps it. She is credited a second 20 kr for one washed car, and the payout queue now shows two line
  items with the same title and the same date.

Nothing about that sequence is a mistake by the parent. Re-pricing a chore is the single most
ordinary catalogue-maintenance action there is, and the app's only way to do it is the one that
breaks the guard.

⚠️ This is adjacent to, and **not the same as**,
[`DUPLICATE-COMPLETION-LIVE.md`](DUPLICATE-COMPLETION-LIVE.md) — that record was a stale event store
and is closed. This one is a missing command, and the guard behaving exactly as written.

The second, slower failure is the one that kills the app. `ChoreId.cs` already documents the
intended shape in its own `<remarks>`: *"The chore's stream holds what the chore is — defined,
**re-priced**, retired."* The re-pricing event was anticipated and never written, so over six months
the catalogue screen fills with retired near-duplicates — «Vaske bilen» three times, two of them
crossed out — because `ChoreDefinition.AllChores` deliberately returns retired chores so the
management screen can explain why they stopped appearing. That screen is where a parent is supposed
to keep the board alive, and it degrades with every ordinary edit.

## Why it earns its place

**The concrete family situation.** It is October. The board was written in August, when Emily was
six and «Rydde rommet» was worth 12 experience. She is faster now, the price is stale, the schedule
should move from every day to school days, and the chore that says «Legge klær i kurven» should
really say «Legge skittentøy i kurven» because that is what the household actually calls it. Four
edits. Today each one costs a retire, a re-open of the form, six fields retyped, and a new row of
clutter — and if any of them happens on a day the chore was already done, it silently pays twice.

The parent-effort budget is the thing that decides whether this app is alive in March.
[`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §1 names it failure
mode #3, *"the parent is the bottleneck and burns out first"*, as the most damning finding across
the whole survey; `NEURODIVERGENCE.md` §3.11 sharpens it to *"the app burns out when the adult's
executive function budget runs out, not when the child gets bored."* An edit that costs six fields
of retyping is not a feature gap, it is a tax on the maintenance behaviour the product depends on.

## What it touches

| Rule | Consistent? |
|---|---|
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) — *"Re-pricing or renaming a chore later must never rewrite what a member was told she had earned"* | **Yes, and this is the reason re-pricing is safe to add at all.** `ChoreCompleted` already copies title, kind, reward and level. History is immune by construction. The only thing an edit changes is tomorrow. |
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) — a Plikt may never carry money | **Requires care.** The edit command must re-apply `DefineValidator`'s Plikt rule. `domain.md` is explicit that the definition-time check is the courtesy and the payment-time check is the invariant — and `UnlockLadder.RewardFor` still holds the second. This is the same shape as [D12](../Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md)'s reasoning that `SetPinValidator` re-applying `AddValidator`'s floor is *"not redundant, because without it the first is one command away from being undone."* |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases | Yes. Lowering a chore's price changes what it pays **tomorrow** and never what was already credited. Worth stating in the event's `<remarks>`, because "we reduced her pay" is exactly what this will look like to somebody reading the event name in two years. |
| `slice.md` invariant 4 — name the business fact | `ChoreRepriced`, `ChoreRenamed`, `ChoreRescheduled`, `ChoreReassigned`. Not `ChoreUpdated`, not `ChoreEdited` — those name the mutation, and a household does not have an "update". |
| `slice.md` invariant 6 — no `[Flags]` enum on an event | `ChoreRescheduled` carries `ChoreSchedule`, the `int` concept, exactly as `ChoreDefined` does. The command takes `Weekdays` and converts at the boundary, as `Define.Handle` does. |

**What must not be editable: `Kind`.** Converting a Plikt into an Oppdrag mid-life is a different
household conversation from adjusting a price, and `domain.md` already contemplates a chore *"whose
kind was changed afterwards"* only as a hazard the payment-time guard defends against. Retire and
redefine is the right cost for that one — it is rare, and the new stream is honest about the fact
that this is now a different agreement.

## Which module and which slices

**Chores.** One new state-change slice.

| Slice | Type | Contents |
|---|---|---|
| `Chores/Adjust` *(new)* | state change | `Adjust(ChoreId, ChoreTitle, Level UnlocksAt, RewardAmount Reward, ExperiencePoints Experience, Weekdays Schedule, MemberId AssignedTo)`; `AdjustValidator` re-applying every `DefineValidator` rule that still applies; events `ChoreRenamed`, `ChoreRepriced`, `ChoreRescheduled`, `ChoreReassigned` |
| `Chores/Catalog` | state view | `ChoreDefinition` gains `[SetFrom<…>]` clauses for each event |
| `Chores/Define` | state change | unchanged |
| `Chores/Catalog/DefineChoreDialog.tsx` | React | opens pre-filled for an existing chore; the form is already one screen and stays one screen |

⚠️ **`NEURODIVERGENCE.md` §5.4 already specifies part of this and specifies it better.** It asks for
`Chores/Reschedule` emitting `ChoreRescheduled(Weekdays, EffectiveFrom)`, where `EffectiveFrom`
**defaults to tomorrow rather than today** — forewarning is the feature, and a schedule that changes
the instant it is saved is a surprise on a board somebody has already read this morning. Whoever
builds `Chores/Adjust` must either carry `EffectiveFrom` on the reschedule event or say why not.
It also asks for derived `IsNewToday` / `IsAwayToday` flags on `BoardEntry` and an «i dag er
annerledes» banner; those are board work, not catalogue work, and are out of scope here.

**Handler shape:** `IEnumerable<object>` — the shape `Planning/Lists/Clear` already uses — emitting
**only the facts that actually changed**. A parent edits a form, not a field, and appending
`ChoreRenamed` with an unchanged name writes a fact that did not happen. An adjustment that changes
nothing appends nothing and is not an error.

`Handle(ChoreDefinition definition)` — the read model injected directly, keyed by the command's own
event source id, which is the chore's. No `Provide` needed: this is the
`Handle(TReadModel)` shape `slice.md` lists, and `ChoreId` is the command's only candidate id, so
`ICanProvideEventSourceId` is not needed either.

## What is owed

**Done when:** a parent can change a chore's title, price, experience, unlock level, schedule and
assignee in place; the chore keeps its `ChoreId`; the completion history and the money already owed
are untouched; a chore already completed today stays completed after an edit; and a Plikt cannot be
given a price by editing it.

**Verify by:**
- `Source/Varde/Chores/Complete/when_completing_a_chore/and_the_chore_was_repriced_after_it_was_done_today.cs`
  — the second completion is refused. **This is the spec that closes the defect**, and it is the one
  that would have gone red today if the slice had existed.
- `Source/Varde/Chores/Adjust/when_adjusting_a_chore/and_a_plikt_is_given_a_price.cs` — refused with
  `ChoresMessages.Define_PliktCannotPay` (the existing key; the rule is the same rule).
- `…/and_nothing_actually_changed.cs` — no events appended.
- `…/and_only_the_price_changed.cs` — exactly one `ChoreRepriced`, nothing else.
- `Source/Varde/Chores/Catalog/for_ChoreDefinition/when_a_chore_is_repriced/` — the projection
  applies each event, including one over an already-retired chore, which must stay retired.
- **The mutation that settles the current claim,** before writing anything: remove the
  `ChoreId`-keyed check from `CompleteValidator` and confirm
  `and_the_same_chore_is_completed_twice_in_one_day` goes red. That proves the guard is keyed the way
  this record says it is. Then plant the retire-and-redefine sequence in a spec and confirm **nothing**
  goes red — which is the actual finding.

**Size by:** one new state-change slice with four events, one changed state view, one changed React
dialog. The board and the completion path need no change.

## What would make this a bad idea

- **Four events where one command exists is a lot of surface for a household of four.** A single
  `ChoreAdjusted` carrying the whole new shape would be one event, one projection clause and one
  spec — at the cost that every stored fact then says "something about this chore changed" instead of
  saying what. The four-event shape is the right one for a log that is read years later; it is not
  obviously the right one for a solo project with a zero-warning gate and finite hours. **Decide this
  explicitly rather than by momentum.**
- **The duplicate-payment path may be rarer than it reads.** It needs an edit on the same day as a
  completion, of a chore scheduled today. A parent doing catalogue maintenance on a Sunday evening
  never meets it. The clutter problem is certain; the money problem is conditional, and this record
  leads with the money problem because it is the one that is invisible when it happens.
- **It legitimises editing, and some edits should be conversations.** Quietly halving what «Rydde
  rommet» pays is a thing the app would now make frictionless, and the child finds out by noticing.
  Nothing here proposes telling her, and that absence deserves to be a decision rather than an
  oversight — the counter-argument being that the app *reports*, and a parent who changes the deal
  says so in the kitchen ([D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md)).
- **It is one more event-shape change** in a module that already owes two — see
  [`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md). New
  event *types* are additive and safe; this record adds no property to an existing event, which is
  the cheap direction. Keep it that way.
