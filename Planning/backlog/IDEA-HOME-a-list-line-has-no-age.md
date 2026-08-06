# A list can only grow, because no line knows how old it is

🟡 **`Clear` removes the ticked lines, deliberately. Nothing removes the ones nobody ever ticks, and
nothing tells the household which those are.**

## What it is

Record the day a line was written onto a list, and let a list be read oldest-first. That is the whole
feature: information, and a sort. No automatic removal, no expiry, and above all no banner telling
the household its list is a mess.

## Why it earns its place

It is March. `Handleliste` has thirty-four lines. Eight of them are this week's shop; the other
twenty-six are koriander that was out of stock in October, a specific soy sauce somebody wanted once,
and three things nobody can now identify. Everyone scrolls to line eight and stops.

Nobody prunes it, for two reasons that are both structural rather than lazy:

1. **`Clear` cannot reach them.** [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §2 is explicit
   and correct: *"A grocery list is rarely finished — the coriander nobody found is still wanted next
   time — so emptying it wholesale throws away the part that was still working."* Clearing the ticked
   lines is the right rule. It just means the untouched ones accumulate forever.
2. **Nobody can tell which ones are old.** `RemoveItem` is open to everyone, so striking a line is
   one tap — but every line looks the same age, so striking one is a guess about whether somebody
   still wants it. Striking a line somebody else wrote, on a guess, feels like a small rudeness, so
   nobody does it.

A list nobody reads to the bottom is a list people stop adding to, and *"anybody adds to it the
instant they notice something"* is the entire value the module claims for itself
([`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4). This is the honest, unglamorous failure mode
of shared lists, and the app currently has no answer to it at all.

### What `ListItem` carries today

```csharp
public record ListItem(ItemId ItemId, ItemTitle Title, Quantity Quantity, Note Note, bool IsTicked)
```
— `Source/Varde/Planning/Lists/Detail/Detail.cs:24`

No date anywhere. `ActiveLists` sorts lists by whether they have anything outstanding; nothing sorts
*within* a list, which comes back in write order.

## What it touches

**The one that matters: `../design/HOUSEHOLD.md` §4 — the module records nobody.** A date is not a
who, and the distinction has to be drawn precisely or this record is the thin end of a wedge:

| Where a date could go | Verdict |
|---|---|
| **On the add** — `ItemAddedToList` gains the day the line was written | **Yes.** It describes the *line*, which is a thing the household is trying to reason about |
| On the tick | **No.** A date on the tick plus a date on the add is *how long it took somebody to buy the milk* — a measurement of housework between cohabiting adults, which §4 argues at length gets used in an argument. `ItemTicked` carries the line's id and nothing else, and must keep carrying nothing else |

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *nothing decreases, nothing ranks* | Yes — the number is the age of a line, never a count of what the household neglected |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | Yes, **and it is the constraint on the rendering.** See *bad idea* |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) events, rule 2 | Needs care. Nobody *chose* this date. The precedent that settles it is `ChoreCompleted.CompletedOn`: a `DateOnly` from `IHouseholdClock`, on the event, resolved before the append. Use that shape — **never** a `DateTime`, and never `EventContext.Occurred` read back through a projection, which is the process time zone rather than the household's (`../design/NOTIFICATIONS.md` §6 records exactly that trap) |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) read models, rule 9 | Old `ItemAddedToList` events have no such property, so it materializes as `null`. Declare it accordingly and normalize on the way out, as `MemberStanding` does |

⚠️ This is an **additive** event change, not the type change that
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md) measured.
Lines written before it lands come back with the sentinel, and the honest rendering of the sentinel
is *nothing at all* rather than a fake date.

## Which module and which slices

**Planning.**

| Slice | Type | Change |
|---|---|---|
| `Planning/Lists/AddItem` | state change | `ItemAddedToList` gains `AddedOn` (`DateOnly`), resolved from `IHouseholdClock` |
| `Planning/Lists/Detail` | state view | `ListItem` gains `AddedOn`; `ListById` gains an ordering option, or the frontend sorts what it is given |

No new slice, no new command, no new read model. A "how many lines are over a month old" projection
would be a second thing that can disagree with the first, and it is also the count that turns this
into a verdict — do not add one.

**Done when:** every line on a list shows when it was written down, and a list can be read
oldest-first without changing what is on it.

**Verify by:**
`Source/Varde/Planning/Lists/Detail/for_HouseholdList/when_a_line_has_been_on_the_list_a_while/and_it_was_written_in_march.cs`
— append `ItemAddedToList` with the clock pinned to 2026-03-01, read with the clock at 2026-08-07,
assert `AddedOn` is 2026-03-01 and that nothing on the read model reports a duration (the durable
half is the date; the perishable half is derived by whoever renders it, per
[`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §3).
Plus a parity guard:
`Source/Varde/Planning/Lists/TickItem/when_ticking_an_item/and_the_event_still_says_nothing_but_the_line.cs`,
pinning `ItemTicked`'s whole property list so a date cannot be added to it quietly — the same
technique the member listing already uses to keep a hash-derived field off the wire.

**Size by:** one changed state-change slice, one changed state view, two specs. Zero new events.

## What would make this a bad idea

- **"On the list since October" reads as a reproach.** It is one rendering decision away from *"26
  lines have been here over a month"*, which is a score of the household against its own list — the
  same class of thing [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) bans from Kitchen's
  balance engine, applied to a shopping list. The mitigation is a hard one: the date belongs **on the
  line**, in the same weight as the quantity, and there is no aggregate anywhere. If a "tidy your
  list" prompt ever appears, this record produced it and this record was wrong.
- **The real answer might be more lists, not older lines.** A household that splits `Handleliste`
  from `Ting vi vil prøve` has solved this without a code change, and `Lists/Start` already costs one
  tap. Try that first; it is free and it is falsifiable within a month.
- **Auto-expiry is the version that must never ship.** A line that vanishes on its own is a line the
  household did not decide to remove, and the app silently dropping something somebody wrote down is
  the fastest way to make it untrustworthy for the thing it is actually for.
