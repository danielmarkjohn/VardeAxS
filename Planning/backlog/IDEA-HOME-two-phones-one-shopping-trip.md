# The one surface built for two people at once is the only one that is not live

🟠 **Every other read surface in Planning and Kitchen is a live observable. `HouseholdList` — the
screen two adults hold in the same shop — is a one-shot read.**

## What it is

`HouseholdList.ListById` and `HouseholdList.ActiveLists` return `Task<…>`: a snapshot taken when the
page loaded, and never again. Make them observable, so a tick on one phone reaches the other phone
and the kitchen tablet without anybody pulling to refresh.

Nothing else changes. No new event, no new command, no record of who did anything.

## Why it earns its place

Two adults walk into Rema and split the list at the door: one takes the cold end, one takes
everything else. On the phone in the freezer aisle, `melk` is still unticked, because that phone
fetched the list in the car park. The milk is bought twice, or — the failure that costs a second
trip — the coriander is bought by nobody, because each phone showed it unticked and each person
assumed the other had it in the trolley.

That is not a hypothetical use of this read model. It is the use
[`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §3 names for it, verbatim: *"the list screen, the
kitchen tablet, both phones in the shop."*

**The asymmetry is the finding.** Every neighbouring surface already made the opposite call:

| Query | Shape | File |
|---|---|---|
| `HouseholdTask.AllTasks` | `ISubject<IEnumerable<HouseholdTask>>` | `Source/Varde/Planning/Tasks/Register/Register.cs:75` |
| `Dish.AllDishes` | `ISubject<IEnumerable<Dish>>` | `Source/Varde/Kitchen/Registry/Registry.cs:59` |
| `Making.AllMakings` | `ISubject<IEnumerable<Making>>` | `Source/Varde/Kitchen/Make/Make.cs:115` |
| `PlannedMeal.AllPlans` | `ISubject<IEnumerable<PlannedMeal>>` | `Source/Varde/Kitchen/Planner/Planner.cs:46` |
| **`HouseholdList.ListById`** | **`Task<HouseholdList?>`** | `Source/Varde/Planning/Lists/Detail/Detail.cs:109` |
| **`HouseholdList.ActiveLists`** | **`Task<IEnumerable<HouseholdList>>`** | `Source/Varde/Planning/Lists/Detail/Detail.cs:130` |

`AllTasks` even carries the reason in its own `<remarks>`: *"Live rather than a one-shot read,
because two adults negotiating who is ringing the plumber are the whole audience for this screen and
they are usually looking at it at the same time."* Two adults in a shop are a stronger instance of
exactly that argument, and they got the weaker query.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) deliberate absences | Yes — nothing counted, nothing scored, nothing compared |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §4, *no record of who did what* | Yes, **and this is the constraint that shapes the fix.** See below |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) rule 11 | Directly: an injected `IMongoCollection<T>` is correct **only** for the live-observable form. A one-shot `Find` on an Arc-injected collection returns nothing at all |
| [D7](../Decisions/README.md) — the whole household, not a kids' chore app | Yes; this is the adults' half working |

**What must not be built with it.** The obvious next feature is *"Pappa is getting the milk"* — a
per-line claim so the two phones divide the work explicitly. Do not. `ItemTicked` deliberately
carries nothing but the line's id, and `../design/HOUSEHOLD.md` §4 argues why: attach a name to a
line and every tick becomes a small claim, every untick a small retraction, and the list stops
describing the household and starts describing its members. Live propagation gets the same
coordination for free and records nobody. If claiming is ever wanted, it is *ephemeral presence*
rather than a durable fact, which means it is not an event, which means it is a different design
question entirely.

## Which module and which slices

**Planning — state view.** One slice, `Planning/Lists/Detail`, gaining an observable query beside
the two it has. No events change; the projection is untouched.

⚠️ **One thing has to be determined first, and it is the whole cost of the item.**
`collection.Observe()` is the only live form proven in this tree, and every use of it observes a
*collection*. Whether Cratis can observe a **single instance by key** is not known here and is not
answerable by reading this repository. The two outcomes size differently:

- **It can.** `ListById` becomes `ISubject<HouseholdList>`, one line, done.
- **It cannot.** The shop screen observes every list and filters client-side. A household keeps tens
  of lists, so the wire cost is small — but it is a real cost paid on the one screen most likely to
  be open over a mobile connection, and it should be stated rather than absorbed.

**Done when:** two browsers showing the same list are open at once, one ticks a line, and the other
shows it ticked with no refresh and no polling.

**Verify by:** the compile-time half is the return type — `ISubject<…>` rather than `Task<…>` — and
`dotnet build -c Release` regenerating a proxy whose shape is an observable. The behavioural half
**cannot be gate-verified**: the spec harness substitutes the sink and the change stream, so a spec
asserting "live" would be asserting a property of `Cratis.Chronicle.Testing`. It is a two-browser
live step, and it therefore waits behind [`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md). Say *not
verified* until then.

**Size by:** one changed state-view slice (`Planning/Lists/Detail`), zero new events, zero commands.
Add one slice if a single-instance observable turns out to need a second read model keyed for it.

## What would make this a bad idea

- **Nobody shops with two phones.** If the household's real pattern is one person, one trip, one
  phone, this buys a change stream and nothing else. The tablet case still stands — a list ticked in
  the shop should be right on the kitchen wall when they get home — but it is a much weaker
  argument, and the honest version of this record admits the strong case is unobserved.
- **A change stream held open all day by an always-on kiosk.** The wall tablet never closes a page.
  An observable on a screen nobody is looking at is a subscription the home server keeps alive for
  free, and this app runs on one box in a cupboard.
- **It invites the claim feature.** Once two phones update each other, "who is getting this" is one
  small step away and reads as an obvious improvement. It is the step the module was built not to
  take.
