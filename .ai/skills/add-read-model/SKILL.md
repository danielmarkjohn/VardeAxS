---
name: add-read-model
description: Adding or changing a read model in HomeApp — choosing between a projected State View and a query-edge Composed View, wiring projection attributes, exposing a query, and the projection traps that fail silently. Use when a screen needs data the backend does not yet answer.
---

# Add a read model

Owned rules: `.ai/rules/slice.md` (invariants 6–12), `specs.md` (projection specs).

## Step 1 — Projected or composed?

```
Is the answer a durable fact about one thing, derived from its own stream?
├─ yes → State View. [ReadModel] + projection attributes + a query method.
│        → Chores/Catalog (ChoreDefinition), Progression/Standing (MemberStanding)
└─ no  → is it per-member, per-day, or otherwise true only of this request?
         └─ yes → Composed View. Shape-only [ReadModel], no projection wiring,
                  assembled inside the static query method from other read models.
                  → Chores/Board (BoardEntry), Progression/Profile (MemberProfile)
```

"Due today", "locked for you", "how far through this level" are **not** durable facts. Storing them
creates a second thing that can disagree with the first, and the disagreement stays invisible until
someone is shown the wrong number.

**A read model is per consumer.** Two focused models observing the same events is correct; one
shared model with conditional fields is not.

## Step 2 — Projected read models

```csharp
[ReadModel]
[FromEvent<ChoreDefined>]
public record ChoreDefinition(
    ChoreId Id,
    ChoreTitle Title,
    …
    [property: SetValue<ChoreRetired>(true)]
    bool IsRetired = false)
```

- `[FromEvent<T>]` on the record names the creating event; AutoMap matches properties by name.
- `[property: SetFrom<TEvent>(nameof(TEvent.Prop))]` when the names differ,
  `[property: SetValue<TEvent>(value)]` for a flag, `[property: AddFrom<TEvent>(nameof(…))]` for a
  running total, `[property: ChildrenFrom<TEvent>(key: nameof(…))]` for a collection.
- **No default parameter values** except a `bool` driven by `[SetValue<T>]`.

Three traps, all silent:

1. **`[ChildrenFrom<T>]` and a root-level `[AddFrom<T>]` of the same event cannot coexist.** The
   collection stays empty while the total projects fine. **Split into two read models on the same
   key** — `MemberStanding` and `MemberCompletionLog` are exactly that, and
   `Source/Home/Progression/Standing/CompletionLog.cs` documents the whole reproduction. Read it
   before merging any two read models "to save a lookup".
2. **An untouched property materializes as `null`, not zero.** A member who has joined and completed
   nothing has no totals in their document at all. If a reader would crash on that, declare the
   property nullable and normalise on the way out through `init`/`get`, as `MemberStanding` does — a
   parameter default cannot help, because materialization also assigns through `init`.
3. **A read model with no query method has no route and no proxy.** That is a feature — it is what
   keeps `MemberCredential` off the wire. Do not add a query method to a model holding a credential
   or anything else the browser has no business seeing.

## Step 3 — Composed read models

Shape-only record, no projection attributes, all the work in the static query method:

```csharp
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public static async Task<IEnumerable<BoardEntry>> ForMember(
    MemberId memberId, IReadModels readModels, IHouseholdClock clock)
{
    var standing = await readModels.GetInstanceById<MemberStanding>(memberId.Value.ToString());
    var chores = await readModels.GetInstances<ChoreDefinition>();
    …
}
```

- **`readModels.GetInstances<T>()`, never an injected `IMongoCollection<T>`** for a one-shot read.
  An Arc-injected collection resolves against the default namespace and a `Find` returns nothing —
  no error, an empty screen. Filtering in memory is fine here: a household has tens of rows.
- **`GetInstanceById<T>()` takes a `ReadModelKey`** — pass `id.Value.ToString()`.
- A projection that has not caught up must render as an empty/new state, not crash. Treat a null
  instance as a real branch.
- Do the derived arithmetic here, on the server, using the domain statics (`Levelling`,
  `UnlockLadder`) so there is exactly one implementation and the browser never reproduces it.

## Step 4 — Expose it

| Return type | Produces |
|---|---|
| `T` / `T?` / `IEnumerable<T>` / `Task<…>` | a one-shot query |
| `ISubject<IEnumerable<T>>` via `collection.Observe()` | a live query — the one place an injected `IMongoCollection<T>` is correct |

Every static query method carries an explicit `[Roles]` or `[AllowAnonymous]`. Making the method
non-public does not keep it off the wire — Arc routes by return shape.

## Step 5 — Spec it

`<Slice>/for_<ReadModel>/when_<something happens>/and_<what results>.cs` with
`ReadModelScenario<T>`: events in `Because()`, `Assert` every property of `_scenario.Instance`,
including `Id` and the `[SetValue]` flags. Add the creating-event-alone spec — that is the
brand-new-member path and the one where a null default is either right or a crash.

**Gate:** `dotnet build -c Debug` and `-c Release` (zero warnings), then `dotnet test`.

## Step 6 — Sweep the consumers

Changing a read model's shape changes its generated proxy. Check every composed view that reads it
(`Chores/Board`, `Progression/Profile`, `Rewards/Queue`, `Rewards/Showcase`, `Kitchen/Calendar`,
`Planning/Tasks/Board`) and every `.tsx` that imports it.
