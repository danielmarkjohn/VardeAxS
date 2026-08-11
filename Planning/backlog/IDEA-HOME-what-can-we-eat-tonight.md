# The registry knows which dinners make themselves, and nothing asked it

✅ **Built as `Kitchen/Tonight`.** `Tonight.cs:56` — `WhatMakesItself(IReadModels, IHouseholdClock)`,
`[Roles(Child, Parent, Administrator)]` because *"what's for dinner"* has to be answerable by whoever
is standing at the tablet. The read is done through a separate `Shortlisting` class rather than a
private static on the read model, and the `<remarks>` say why: Arc discovers a static by its return
shape, so `private` hides it from C# and not from the wire. Reachable — `MealWeekPage.tsx:239` draws
`<TonightPanel onPlanned={reread} />` under the page header, so the answer sits above the week rather
than behind a navigation.

⚠️ **Kept because the *sizing* argument below is the part that survived and the absence claim is the
part that expired.** The record argued for one composed query and no new event, command or state —
which is exactly what shipped. The original filing follows unchanged.

## The filing, 2026-08-07

🟠 **`Attention.MakesItself` is documented as "the tag a tired parent filters by on a Tuesday". There
is no query that filters by it.**

## What it is

One composed query: *dinners this household could put on the table tonight.* Filtered by how much
work they are and whether anyone has to stand over them, ordered by how long since it was last made.
No new event, no new command, no new state — it is a question asked of tags the registry has already
collected.

## Why it earns its place

17:00, Thursday. Nothing is defrosted, nothing was planned, and a seven-year-old is asking. The
parent opens Varde and gets `Dish.AllDishes` — every dish the household has ever named, including the
julekake and the three-hour lammestek and the surdeigsmating procedure.

The tags that would answer this were already designed for it, and
[`../design/KITCHEN.md`](../design/KITCHEN.md) §4 says so in as many words when it explains why
`Attention` was split out of `Effort` at all:

> **`MakesItself`** — soups, fårikål, lapskaus. Split out of `Effort` because it is a genuinely
> different axis: fårikål is three hours long and ten minutes of work. Effort asks *how much of me
> does this take*; attention asks *do I have to stand here*. **It is the tag a tired parent filters
> by on a Tuesday**, and collapsing it into `Effort` would file the easiest dinner of the week under
> "long".

The brief names the moment, names the user, names the day, and defends a whole enum on the strength
of it. `RememberedDish` then ships four queries — `AtThisTimeOfYear`, `NotForALongTime`, `MostOften`,
`ForOccasion` — and not one of them is that filter. The module built the answer and never asked the
question.

## Why this is the *most* invariant-aligned feature in Kitchen

[`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) does not just permit this shape; it
describes it:

> a suggestion is only made where there is still time to act on it, because a suggestion about a week
> that is over is a report card.

A list of things that could be dinner tonight is a suggestion at the only moment where acting on it
is possible. It grades nothing, it counts nothing about the household, and it says nothing about what
anyone should have done. The same sentence that forbids the Sunday-evening fish nag is the sentence
that argues for this.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no verdicts in the balance engine* | Yes. It adds no `ObservationKind` member and produces no observation. It is a filter over a registry, not a comment on behaviour |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no plan-adherence score* | Yes — it never reads a plan |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no quality scoring* | Yes, **and this is the boundary to hold.** Ranking by "how well it went" is a grade on the cook. Rank by time since last made, which is a fact about the calendar |
| [`../design/KITCHEN.md`](../design/KITCHEN.md) §3, tag suggestion is proposed, never applied | Same family, same discipline: this proposes and never writes. No command, no event, nothing to replay |
| [`../../.ai/rules/csharp.md`](../../.ai/rules/csharp.md), pure functions | The ranking belongs at the module root beside `Balance` and `TagSuggester`, not inside the query |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) queries, rule 11 | `readModels.GetInstances<T>()`, never an injected collection, in a composed query |

### The extension worth arguing for, and the one worth refusing

**Worth building:** let it read `MealBalance`. If `NoneYetThisWeek` is currently firing for white
fish, the answer to *what can we eat tonight* should surface the quick white-fish dinners first. That
composition is safe precisely because the observation is already gated: `NoneYetThisWeek` only fires
Wednesday to Saturday, *"the whole difference between a suggestion and a nag"*. This feature answers
an observation the engine was already allowed to make, on a day the household can still act. It adds
no new nudge and no new day.

**Worth refusing:** "and here is what is in your freezer." Inventory is a different product with a
different failure mode — an inventory that is wrong is worse than no inventory, because a parent
plans around it and finds an empty freezer. The registry is a memory of what this household makes,
not a stock system, and the two should not be confused because they would sit on the same screen.

## Which module and which slices

**Kitchen — one composed view and one pure function.**

| Where | What |
|---|---|
| `Source/Varde/Kitchen/Tonight.cs` | Static class, no dependencies. Given the dishes, their tags, and the makings, returns the candidates in order. Specced with no store, the same treatment `Balance`, `Levelling` and `UnlockLadder` get |
| `Kitchen/Tonight/` | Composed view. `TonightOption(DishId, DishName, Effort, Attention, DaysSinceLastMade)`; one static query composing `Dish` and `Making` through `IReadModels`. Open to everyone — *"what's for dinner" is the most-asked question in the house and it must be answerable by whoever is standing at the tablet* ([`../design/KITCHEN.md`](../design/KITCHEN.md) §2) |

Zero events. Zero commands. Zero projections.

**Done when:** with the registry holding a mix of dishes, one query returns only `DishKind.Dinner`
entries at or below a given `Effort` or tagged `Attention.MakesItself`, longest-since-made first, and
never returns a `Baking`, a `Drink` or a `Procedure`.

**Verify by:** `Source/Varde/Kitchen/for_Tonight/when_nothing_is_defrosted/` —
`and_only_dinners_come_back.cs`, `and_a_three_hour_stew_that_makes_itself_is_offered.cs` (the case
that proves `Attention` is read independently of `Effort`, which is the entire reason the enum was
split), `and_the_one_made_last_night_is_last.cs`, and `and_an_untagged_dish_is_not_recommended.cs` —
an untagged dish must not be offered as easy, for the same reason
[`../design/KITCHEN.md`](../design/KITCHEN.md) §4 refuses to read `MainIngredient.None` as
vegetarian: *nobody has said* is not *yes*.
**Mutation:** collapse the attention test into the effort test and
`and_a_three_hour_stew_that_makes_itself_is_offered` goes red.

**Size by:** one new pure function at the module root, one new composed-view slice, four specs.

## What would make this a bad idea

- **It depends on tagging that has not happened.** The registry is explicitly *"a thing that gets
  filled in over time — a dish is typically made five times before anyone gets round to tagging
  it."* On a half-tagged registry this query returns three dishes and looks broken. It needs the same
  honesty `Balance` already has with `TaggedDinnersBeforeNoticing = 10`: below some floor, say
  plainly that there is not enough tagged yet, rather than returning a thin list that reads as *this
  is all we can make*.
- **It quietly narrows the repertoire.** Ordering by longest-since-made offsets this, but a query
  that only ever returns the easy dinners will be used every night it exists, and the household's
  Thursday becomes permanently `QuickFix`. That is a real product cost and the ordering is the only
  thing defending against it.
- **The seven-year-old's answer to "what can we eat tonight" is pasta.** If the frontend ever lets
  her pick from this list, it is a choice screen, not a suggestion — which may be a fine feature, but
  it is a different one and it runs into [`../design/KITCHEN.md`](../design/KITCHEN.md) §6.5, where
  who may record in the kitchen is still open.
