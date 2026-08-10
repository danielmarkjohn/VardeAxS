# D14 — A savings-goal bar measures total ever earned, and never goes backwards

> **Status:** DECIDED 2026-08-07
> **Owner:** Owner   ·   **Enforced by:** **not verified** —
> `Source/Varde/Rewards/Showcase/` holds `Showcase.cs`, its generated `Showcase.ts`, `ShowcasePage.tsx`
> and `index.ts`, and **no spec folder at all**. So the mutation is free today: put `spendable` back
> into the numerator in `Showcase.From` and every gate stays green. A fix is in flight in a separate
> session; the spec that will pin this does not exist yet and is deliberately not named here.
> **Raised by:** `Source/Varde/Rewards/Showcase/Showcase.cs:182`, found while briefing the Rewards
> frontend — recorded in [`../SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) §5

## Decision needed

`ShowcaseEntry.ProgressTowards` is documented as *"How far the saving has come, from zero to one"*.
A fraction needs a numerator, and nobody had said which one it is.

## Why it's needed

Because the numerator in the code is a quantity that falls. `Showcase.ForMember` resolves the
member's balance:

```csharp
var spendable = standing?.Owed() ?? RewardAmount.Nothing;
```

and `Showcase.From` divides by the price:

```csharp
var progress = reward.Price.Value <= 0
    ? 1
    : Math.Clamp((double)spendable.Value / reward.Price.Value, 0, 1);
```

`Owed()` is defined next door in `Source/Varde/Progression/Standing/Standing.cs`:

```csharp
public RewardAmount Owed() =>
    new(Math.Max(0, TotalEarned.Value - TotalPaidOut.Value - TotalClaimed.Value));
```

So the numerator drops every time a parent settles (`RewardSettled` → `TotalPaidOut`) and every time
the member claims anything at all off the catalogue (`RewardClaimed` → `TotalClaimed`).

Emily saves 300 of the 500 kr LEGO set. Saturday is payday, Mamma counts 200 kr into her hand, and
the bar Emily has been watching for three weeks goes from 60 % to 20 %. Nothing was taken from her.
She was **paid**.

That is a visible decrease, in the app whose constitution is that nothing decreases.
[D3](DECIDED-D3-no-punishments-scores-or-leaderboards.md): *"Nothing in the system may decrease."*
[`domain.md`](../../.ai/rules/domain.md): *"Experience and
earnings only ever go up."* Both are true of the events, and the events are innocent — all four of
`MemberStanding`'s totals are monotonic `[AddFrom<…>]` accumulations and there is no event anywhere
in the tree that subtracts from any of them. **The decrease is manufactured at the query edge**,
which is exactly where nobody was looking, because a composed view has no projection to get wrong and
the arithmetic is not wrong.

[D8](DECIDED-D8-the-app-never-moves-money.md) sharpens the injury. The app never moves money;
`RewardSettled` is a parent asserting
that coins changed hands in the kitchen. So the bar falls at the precise moment the household does
the thing the whole reward loop exists to produce. Getting paid costs you your progress.

## Decision

**`ProgressTowards` is `TotalEarned / Price`, clamped to one.** Total ever earned, over the price of
the thing being saved for. It is monotonic by construction, because `MemberStanding.TotalEarned` only
ever grows.

**`StillNeeded` does not change.** It stays `Price − Owed()` and keeps answering affordability, which
is a different question and the one the claim button depends on. Neither do `CanAfford`, the
`Affordable` / `SavingUpFor` split, nor the ordering of either list.

**Nothing is stored.** The change is one expression in `Showcase.From`, per
[`csharp.md`](../../.ai/rules/csharp.md): *"A derived number is computed, never stored."* No new
event, no new read model, no new property on `MemberStanding`.

## Reason

### The bar and the number answer different questions

*"How far have I come"* and *"can I have it today"* are not the same question, and the defect is that
one value was being asked to answer both. Once they are separated, each is free to behave correctly
on its own terms: effort accumulates and never unwinds; affordability moves in both directions,
because money genuinely does.

Only one of them is drawn as a **bar**, and that is the asymmetry that matters. A number that changes
is a fact about today. A bar that shortens is a story about losing ground, told in the one visual
idiom a seven-year-old reads instantly and without help. The metaphor is the thing that has to be
monotonic, because the metaphor is what she believes.

### The tradeoff, stated honestly

**The bar can now read full on a reward she cannot claim.** A child who has earned 600 kr in her life
and spent 550 of it sees a complete bar on a 500 kr LEGO set that is still out of reach. That is a
real cost of this ruling and it should not be waved away — it is the exact confusion
`domain.md` warns about in a different form, *"a child being told she can afford something she
cannot."*

Three things keep it from becoming that. The reward stays in `SavingUpFor` and does not move to
`Affordable`, so the screen has already sorted it under "working towards" rather than "yours now".
`StillNeeded` is the number rendered beside the bar and it is exact. And the claim is refused by the
server if she tries it anyway. The bar's honest caption is *"this is how much work you have done"*,
never *"this is how close you are to the till"* — and the frontend must say the former, in words,
where a child can read it.

### What was rejected

**(a) Drop the progress-bar metaphor entirely.** Tempting, because it removes the failure by removing
the drawing. It loses the one element on the screen that makes a three-week save legible to a
seven-year-old — a long save with no visible shape is indistinguishable from nothing happening. And
it does not actually fix the problem: `StillNeeded` is still a function of `Owed()`, so after payday
she watches a *number* go the wrong way instead of a bar. Removing the picture does not remove the
decrease; it only makes it less obvious to us.

**(b) Ring-fence savings into their own pot** — a "saved towards this goal" balance that a payout
does not touch. This is forbidden by name. `domain.md`, under **Money**: *"**One balance, not two.**
`MemberStanding.Owed()` is `earned − paid out − claimed`. A treat claimed off the catalogue is
earnings consumed, not a parallel spending balance — two balances over one pot of money eventually
disagree, and the disagreement surfaces as a child being told she can afford something she cannot."*
It also needs a new event, a rule for allocating a completion between the pot and the balance, and
another rule for what happens to the pot when a goal is abandoned. It buys a monotonic bar at the
price of the one class of bug this app cannot tolerate.

**(c) Store the progress on the read model.** `csharp.md` again: a stored derived value is a second
thing that can disagree with the first, and *"the disagreement stays invisible until someone is paid
the wrong amount."*

### Why this survived a green build for as long as it did

`RewardShowcase` is a **Composed View** — no projection wiring, assembled at the query edge — so it
cannot fail a projection test. The arithmetic is correct arithmetic over correct inputs; every value
it reads is right. `Rewards/Showcase/` has no specs, and the handover records `Rewards` as the money
module and almost entirely unspecced. A green build says the code compiles and the specs that exist
pass; it says nothing about whether the right specs exist. This is what that costs, in the one module
where it costs the most.

## Scope

| Where | What changes |
|---|---|
| `Source/Varde/Rewards/Showcase/Showcase.cs` | `From` takes the member's `TotalEarned` and divides *that* by the price. `ForMember` passes it alongside `spendable`, which every other consumer keeps using unchanged |
| `ShowcaseEntry.ProgressTowards` | its `<summary>` must **name the quantity** — "how much of the price the member has earned in total, ever". The current wording is what let the defect read as correct, and the doc reaches the frontend through the proxy generator, so the `.tsx` author sees it too |
| `Source/Varde/Rewards/Showcase/for_RewardShowcase/` | **new** — the specs this slice has never had. At minimum: progress after a settlement is not lower than before it |
| `ShowcasePage.tsx` | the bar's caption says what the bar measures |

**Out of scope, unchanged:** `MemberStanding` and its four totals, `Owed()`, every event, `Claim`,
`PayOut`, `Queue`, and the cash-out special case (an unpriced reward still reads as a full bar,
because there is genuinely nothing left to save towards).

**What this does not fix, said plainly.** `StillNeeded` still rises when a parent settles, and
`SavingUpFor` is ordered by `Price − Spendable`, so the list can also reshuffle on payday. That is
affordability behaving correctly and it is not a defect — but it is still a number a child can watch
move the wrong way. Whether it needs its own answer (a caption, a different sort key, or nothing at
all) is **not ruled here**.

**These must never exist:** a `TotalSaved` or `Saved` property on any event or read model; a
`SavingsGoal` slice; any progress value computed from `Owed()`; a stored progress value; or a
progress bar anywhere else in the app that can shorten.
