# Eating the leftovers is recorded as cooking it again

🟠 **One pot of fårikål eaten over three nights becomes three makings, so the registry's memory of
how often the household makes a dish is wrong — and the alternative, not recording it, tells the
balance engine the household ate nothing.**

## What it is

Let a making say whether it was a fresh cooking or the same pot again. One extra fact on
`DishMade`; two queries learn to filter on it. Nothing else moves.

## Why it earns its place

Sunday the household makes fårikål. Monday it eats fårikål. Tuesday it finishes the fårikål. Today
the parent has a choice between two wrong answers, and both of them corrupt something the module
exists to protect:

| What the parent does | What breaks |
|---|---|
| Records `Make` three times | `RememberedDish.MostOften` says the household makes fårikål three times as often as it does. `NotForALongTime` — the query built to surface the dish nobody has cooked in months — is answered by a pot that was cooked once |
| Records it once | `Balance` sees two evenings with no dinner on them. `PlentyOfLately` under-counts the meat that was genuinely eaten, and `NoneYetThisWeek` reports a gap in a week that had no gap |

The registry is the module's whole thesis — *"a registry that is institutional memory is the part
nobody builds"* ([`../design/KITCHEN.md`](../design/KITCHEN.md)) — and the memory it accumulates is
currently the memory of a household that cooks three times as much fårikål as it does.

### A cooking and a serving are two different units, and one event is doing both jobs

```csharp
public record DishMade(DishId Dish, DateOnly On);
public record Making(MakingId Id, DishId Dish, DateOnly On);
```
— `Source/Varde/Kitchen/Make/Make.cs:87,102`

Which unit is right depends entirely on who is asking:

- **The balance engine wants servings.** Tuesday's dinner really was meat. Whether the pot was new is
  irrelevant to the question *what has this household been eating*.
- **The registry wants cookings.** "How often do we make this" and "when did we last make this" are
  questions about the cook, not about the plate, and a household that eats one pot for three days has
  made it once.

`Balance.Observe` already takes `IEnumerable<EatenDinner>` built only from `Making` rows, and
[`../design/KITCHEN.md`](../design/KITCHEN.md) §2 is proud of that — the engine *cannot* see an
intention, by construction. Keeping servings as the engine's unit preserves that property exactly;
this change is invisible to it.

### Why a field, and not a fourth stream

The module's own precedent points the other way at first glance: a plan and a making are two facts on
two streams. But [`../design/KITCHEN.md`](../design/KITCHEN.md) §2 gives the reason, and it does not
generalise here — *"a plan **has a lifecycle** — it is moved, it is cleared — and a thing with a
lifecycle is what an event source is for."* A serving has no lifecycle. It is
[`../design/KITCHEN.md`](../design/KITCHEN.md) §5's *"a fact about a day that has happened"*, and it
already cannot be edited or undone.

And the two are the same fact — *dinner on Tuesday was fårikål* — differing in one attribute. A
fourth stream would mean a fourth read model, a union in the diary, a union in the balance engine's
input, and a second way for the calendar to learn what was eaten. A `bool` on `Making` costs two
`Where` clauses.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no plan-adherence score in Kitchen* | Yes. `DishMade` still carries no link to a plan, and this adds none. The flag says something about the *pot*, not about the intention |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no verdicts in the balance engine* | Yes, and it protects it: `ObservationKind` sees more accurate input and gains no new member |
| [`../design/KITCHEN.md`](../design/KITCHEN.md) §5, *a making is not editable* | Yes — the flag is stated at `Make`, and a making stays a fact that is never revised |
| [`../design/KITCHEN.md`](../design/KITCHEN.md) §2, *`DishMade` does not copy the dish's tags* | Yes. The test there is *"whether the copied value was a promise to somebody"*; this is a property of the event itself, not a copy of the dish's description |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) events, rule 6 | Yes — a `bool`, not a `[Flags]` enum. Do not "improve" it into a `ServingKind` mask ([`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md)) |

⚠️ Additive on the event, so a stored `DishMade` reads back with the sentinel — `false`, "a fresh
cooking", which is the correct reading of every making recorded before the flag existed.

**No empirical claim is made here.** The obvious one to reach for is food waste, and this record
deliberately does not reach for it: no traceable Norwegian household figure was located while writing
this, so none is quoted. The argument stands on the registry's arithmetic, which is checkable in this
repository, and needs no statistic.

## Which module and which slices

**Kitchen.**

| Slice | Type | Change |
|---|---|---|
| `Kitchen/Make` | state change | `Make` and `DishMade` gain `IsLeftovers`; `Making` carries it |
| `Kitchen/Usually` | composed view | `MostOften` and `NotForALongTime` filter to fresh cookings |
| `Kitchen/Calendar` | composed view | `KitchenDay.Made` shows both, distinguished — the diary is about the table, not the stove |
| `Kitchen/Balancing` | composed view | **Untouched.** A serving is a serving |

**Done when:** a dish cooked once and eaten three nights running appears three times in the diary,
once in `MostOften`, and three times in the balance engine's input.

**Verify by:**
- `Source/Varde/Kitchen/Usually/for_RememberedDish/when_a_pot_lasted_three_days/and_only_the_cooking_counts.cs`
  — one fresh making plus two leftover makings; assert `TimesMade == 1`. **Mutation to prove it:**
  drop the filter and it reports 3.
- `Source/Varde/Kitchen/for_Balance/when_a_pot_lasted_three_days/and_every_evening_still_counts.cs` —
  the same three days produce three `EatenDinner`s, so a meat week is counted as it was eaten.
  `Balance` is pure, so this one is specced with no store at all.
- `…/when_a_dish_was_last_made/and_the_leftovers_do_not_move_the_date.cs` for `NotForALongTime`.

**Size by:** one changed state-change slice, one changed state view (`Making`), two changed composed
queries, three specs. Zero new streams, zero new read models.

## What would make this a bad idea

- **It is one tick more at the moment of recording.** The registry is filled in by a tired adult
  after dinner, and every field added to `Make` makes it likelier that nothing is recorded at all —
  which costs the module more than an inflated count does. The mitigation is that the flag has an
  obvious default and the frontend should pre-select it when the same dish was made yesterday; if
  that is not built, do not build this.
- **The interesting version of it is banned.** "Did anyone actually eat it" and "how much was thrown
  out" are the questions a leftovers feature naturally grows towards. Both are a grade on the cook —
  quality scoring, which [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) refuses outright —
  and the second is a household waste score, which is a verdict about a week that is over. This
  record stops at *was it the same pot*, and that boundary is the load-bearing part of it.
- **A household that never eats leftovers pays a field for nothing.** Checkable by asking.
