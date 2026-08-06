# Fredagstaco is typed in fifty-two times a year

🟡 **Kitchen can plan one dish onto one day, and nothing else. The Calendar solved exactly this
problem next door, with a model built not to be copied.**

## What it is

A meal plan can repeat. `Plan` states the repeat on the same command that creates it —
"fredagstaco, hver fredag, til skoleslutt" — and a later command changes the rule. Nothing is
generated ahead of time; the week view asks *does this plan land on this day* and gets a bit test,
exactly as the Calendar does.

## Why it earns its place

Sunday evening. The parent plans the week. Four of the seven dinners are the four that were there
last week — taco on Friday, fish on Wednesday, grøt on Saturday, something with pølse on the day
with training — and all four are typed in again from a dish picker.

The week that does not happen is the week the parent is too tired to do it, and that is the week
that produces the 17:00 problem this module's whole calendar half exists to prevent. A plan that
costs four taps a week gets made most weeks; a plan that costs sixteen gets made in January.

[`../design/CALENDAR.md`](../design/CALENDAR.md) already argues this, for the module next door, and
the argument transfers without modification: *"Making «svømming hver tirsdag» two round trips through
two screens is exactly the tax the research names as the reason family calendars get abandoned."* A
weekly dinner rhythm is the same fact about the same household, entered on a different screen.

## Reuse the model, do not copy it

`Source/Varde/Calendar/Recurrence.cs` and `Occurrence.cs` are pure arithmetic over three fields:
`RepeatDays` (an `int` concept, not a mask on an event — see
[`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md) for why that matters),
`WeekInterval`, `RecurrenceUntil`, plus `OccursOn(anchor, candidate)`. They have no dependencies and
are specced without a store.

Sharing across the two modules is already the established call here, and it runs in the *other*
direction today: `CalendarWeek` anchors its Monday on `Balance.StartOfWeek`, *"the **same function**
Kitchen uses rather than a copy of it. Sharing it is what guarantees the two views line up column for
column instead of merely agreeing today"* ([`../design/CALENDAR.md`](../design/CALENDAR.md) §3). The
same guarantee is wanted here: a standing Friday dinner and a standing Friday activity must agree
about which Fridays those are, forever, and two copies of the arithmetic will eventually not.

Where the shared types physically live — `Calendar/` as now, or promoted to `Source/Varde/Common/` —
is a naming question for whoever does the work, not a design one. `Common/` already holds the
concepts more than one module needs.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no plan-adherence score in Kitchen* | Yes **only if the boundary below is held.** This is the invariant most at risk from this feature |
| [`../design/KITCHEN.md`](../design/KITCHEN.md) §2, plan and making are two facts | Yes, and untouched. `DishMade` gains nothing and still carries no link back |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §4, *a test, not a generator* | Yes — inherited wholesale, including *"do not resolve this by pre-generating occurrences"* |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md) events, rule 6 | Yes, provided `RepeatDays` is carried as the `int` concept it already is |

⚠️ **The invariant this feature walks straight into.** Once the app holds *what the household plans
every week* alongside *what the household actually made*, the delta is one `Except` away and it looks
like an obvious dashboard. It is the plan-adherence score, and
[`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) refuses it by name: *"the only thing that
link supports is a number grading the household against its own intentions."*
[`../design/KITCHEN.md`](../design/KITCHEN.md) §6.4 records it as blocked on exactly that.

A standing plan must stay an **input to a calendar cell** and nothing else. If a query is ever
written that reads standing plans and makings together, this record produced it and this record was
wrong.

## Which module and which slices

**Kitchen.**

| Slice | Type | Change |
|---|---|---|
| `Kitchen/Plan` | state change | `Plan` and `MealPlanned` gain `RepeatsOn`, `RepeatsEvery`, `RepeatsUntil` |
| `Kitchen/Repeat` | **new** state change | `PlanRecurrenceSet` — replaces the whole rule at once, never a delta. The mirror of `Calendar/Events/Recur`, including the "pass no days with an interval of one to turn it off" shape |
| `Kitchen/Planner` | state view | `PlannedMeal` carries the three fields, so it is complete from one event and no reader branches on a missing rule |
| `Kitchen/Calendar` | composed view | `KitchenWeek` expands plans through `Occurrences` instead of testing date equality |
| `Calendar/Agenda` | composed view | `AgendaMeal` picks up recurring plans for free once `KitchenWeek`'s expansion is shared — verify it does, rather than assuming |

**Two things this inherits rather than solves, and they must be written down as inherited:**

1. **Moving one occurrence.** "Taco is Thursday this week." `Move` today moves a plan; on a standing
   plan there is nothing to move but the rule.
   [`../design/CALENDAR.md`](../design/CALENDAR.md) §5.4 is the same open question, argued at length
   and deliberately unresolved. Take the same answer Calendar took — move the whole rule, or live
   with it — and do not invent a second mechanism here.
2. **`Clear` on a standing plan** clears the rule, not one Friday. That is the honest reading of
   `PlanCleared` and it should be said in the command's `<remarks>` rather than discovered.

**Done when:** one `Plan` command produces a dinner on every Friday of the term in `KitchenWeek` and
on the household agenda, with one row in `PlannedMeal` and nothing pre-generated anywhere.

**Verify by:**
- `Source/Varde/Kitchen/for_StandingPlans/when_a_dinner_repeats/and_it_is_every_friday.cs` — pure,
  no store: the recurrence test over a bounded window returns the Fridays and nothing else.
- `…/and_it_is_every_other_friday.cs` — the interval is counted between Mondays, the detail
  [`../design/CALENDAR.md`](../design/CALENDAR.md) §4 calls out as a decision rather than an accident.
- `Source/Varde/Kitchen/Planner/for_PlannedMeal/when_a_plan_repeats/and_the_rule_is_replaced.cs` — a
  projection spec proving `PlanRecurrenceSet` replaces rather than merges.
- **Mutation:** change `WKST`/Monday anchoring in one of the two modules and the shared-arithmetic
  spec goes red. If it does not, the two modules are not sharing the function and the whole reason
  for reuse has quietly failed.

**Size by:** one changed state-change slice, one new state-change slice, one changed state view, two
changed composed views. No new stream type — a standing plan is still a `PlanId`.

## What would make this a bad idea

- **The household's week may not be that regular.** If it is not, a standing plan is a wrong dinner
  sitting on every Friday, and a wrong plan is worse than an empty one: it stops anyone from making a
  real one, and it makes the calendar something to be ignored rather than read.
- **It works against the registry.** [`../design/KITCHEN.md`](../design/KITCHEN.md) opens on the
  household forgetting the sourdough schedule and the smoothie the seven-year-old actually drank. A
  household that standardises seven dinners and repeats them stops discovering, and
  `AtThisTimeOfYear` and `NotForALongTime` — the queries that exist to widen the repertoire — get
  quieter every month. This feature makes the app better at the well-served half of the space and
  slightly worse at the half it claims is the point.
- **It is one step from the score.** See the warning above; it is the reason to build this
  deliberately or not at all.
