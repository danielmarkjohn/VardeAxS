# Kitchen and Routines carried a `[Flags]` enum on an event

✅ **Closed.** All three modules now carry the mask as an `int` concept on events and read models —
`Chores.ChoreSchedule`, `Kitchen.DishProteins`, `Kitchen.DishOccasions`, `Routines.RoutineDays`.
`DishRegistered`, `DishTagged` and `RoutineDefined` name the concept, not the enum. Each has a
`…nobody_named` projection spec beside it whose header comment tells the next reader to watch it go
red before "simplifying" the concept back:
`Kitchen/Registry/for_Dish/when_a_dish_is_registered/and_it_is_built_on_two_proteins_nobody_named.cs`,
`…/and_it_suits_two_occasions_nobody_named.cs` and
`Routines/Catalog/for_Routine/when_a_routine_is_defined/and_it_runs_on_two_days_nobody_named.cs`.

**Kept under README rule 5**, because the closure is the least interesting half. What outlives it is
the mechanism — `Enum.IsDefined` is the wrong question to ask about a flags enum — and the
**event-shape cost**, which is what made this expensive rather than fiddly and which has moved on to
the *next* such change rather than away:
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md).

⚠️ The original filing follows unchanged, including its `Home.*` namespaces — this predates the
rename to Varde, and the verbatim exception text is quoted from the run that produced it.

## The filing, 2026-08-07

🟠 A chore scheduled "mandager og onsdager" could be written and never read again. **Chores is
fixed.** `Kitchen.MainIngredient`, `Kitchen.Occasion` and `Chores.Weekdays`-on-`Routines` still carry
the mask as a bare enum on their events and read models, so the same defect is live in those two
modules.

## What was reproduced

`Cratis.Json.EnumConverter` tests every value it reads with `Enum.IsDefined`. That is the wrong
question about a `[Flags]` enum: combinations are composed at runtime and only a handful were ever
given a name, so the ordinary case is undeclared. The value **writes** without complaint — `Write`
just emits a number — and then throws on the way back out, taking the projection with it.

Verbatim, from `ReadModelScenario` driving the real projection:

```
System.Text.Json.JsonException : Unable to convert "5" to Enum "Home.Chores.Weekdays". Value is not defined.
System.Text.Json.JsonException : Unable to convert "20" to Enum "Home.Kitchen.MainIngredient". Value is not defined.
```

| combination | value | declared? |
|---|---|---|
| `Weekdays.Monday \| Wednesday` | 5 | no — "ta ut søpla på mandager og onsdager" |
| `Weekdays.SchoolDays` | 31 | yes |
| `MainIngredient.Beef \| Shellfish` | 20 | no — surf and turf |
| `Occasion.Everyday \| Weekend` | 3 | no |
| `Occasion.Christmas \| Birthday` | 72 | no |

Only the named combinations ever round-tripped, which is exactly why every existing spec was green.

## What was fixed, and what was ruled out

**Chores** now carries `ChoreSchedule`, an `int` concept with a `.Mask` accessor, matching
`Calendar.RepeatDays` — which had already been given this shape for this reason.
`Chores/Catalog/for_ChoreDefinition/when_a_chore_is_defined/and_it_is_expected_on_mondays_and_wednesdays.cs`
is the regression guard and uses a combination with no name of its own, deliberately.

`Source/Varde/Serialization/FlagsEnums.cs` adds a flags-aware converter ahead of Cratis' in the Arc
and Chronicle option sets, which repairs the **command** side process-wide — an undeclared mask in a
request body used to fail deserialization before any validator saw it. It cannot repair the projection
side, and two alternatives were measured and rejected:

- **A module initializer installing into `Cratis.Json.Globals`.** Touching that static forces Cratis'
  type universe to be built from whichever assemblies have *executed* by then, which at module-init
  time is almost none. 290 unrelated specs failed with
  `KeyNotFoundException: The given key 'Chronicle.ReadModels' was not present in the dictionary`.
  Force-loading the assemblies does not help (a module initializer runs on first execution, not on
  load) and running them explicitly still misses this assembly's own generated provider, whose
  module initializer is a sibling of the one doing the running.
- **A `[JsonConverter]` attribute on the enum or on the property.** It does take precedence, and the
  exception goes away — but it changes the JSON schema Chronicle generates, and the projection then
  writes nothing at all. `Weekdays.Weekend`, which worked before, came back as `None`.

So the `int` concept is the only shape that is both correct and provable here.

## ⚠️ Landing this invalidates every event already stored in the old shape

Measured the hard way after the Chores fix: a store written while `ChoreDefined.Schedule` was still
`Weekdays` became unreadable under the build that replaced it with `ChoreSchedule`, because an enum
reaches an event as its **name** and an `int` concept's schema carries no `x-enumNames` to map that
name back. The read throws inside the Chronicle kernel, mid-cursor, and takes the whole query with it.

So doing Kitchen and Routines will make every stored `DishRegistered`, `DishTagged` and
`RoutineDefined` unreadable in exactly the same way. That is **not a reason to delay** — it is a
reason to do it before the first real deployment, while `docker compose down -v` is still the whole
migration. Full record:
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md).

## What is owed

**Done when:** `Kitchen.MainIngredient` and `Kitchen.Occasion` no longer appear on `DishRegistered`,
`DishTagged` or `Dish`, and `Chores.Weekdays` no longer appears on `RoutineDefined` or `Routine` —
each replaced by an `int` concept with a `.Mask` accessor, with a projection spec using an
**undeclared** combination beside it.

**Verify by:** a `ReadModelScenario` spec appending `MainIngredient.Beef | MainIngredient.Shellfish`
and `Occasion.Everyday | Occasion.Weekend`, driving the `Dish` projection, and asserting both come
back. It fails today with the error above; the spec written for it was removed rather than left red,
so it has to be rewritten with the fix.

**Size by:** two slices' worth of surface each. Kitchen is the larger one — the mask is read by
`Balance`, `TagSuggester`, `Suggestions`, `Usually` and `Balancing`, all of which want
`.Mask` at the point of decision and nothing else. Commands keep the enum.

**Worth reporting upstream:** `Cratis.Json.EnumConverter<T>` using `Enum.IsDefined` on a type
carrying `[Flags]` is a defect in Cratis, not in this app. A one-line `CanConvert` guard in
`EnumConverterFactory` would fix it for every consumer.
