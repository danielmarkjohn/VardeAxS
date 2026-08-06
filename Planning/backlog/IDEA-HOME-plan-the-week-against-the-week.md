# The meal planner cannot see the calendar

🟡 **The agenda folds meals and appointments onto one day *after* both are decided. Nothing folds
them together at the moment the dinner is chosen, which is the moment it would change the choice.**

## What it is

A planning surface that shows, per day of the week ahead, what else is already on that evening
beside what is planned to be cooked — the dish's `Effort` and `Attention` next to the hours the
household is not at home. A view for the person choosing, not for the person arriving.

## Why it earns its place

Sunday. The parent plans the week. Thursday has fotballtrening 17:30–19:00 in one place and a
foreldremøte at 20:00 in another, both entered a fortnight ago on a different screen. Fiskegrateng
goes onto Thursday, because the planner shows seven empty boxes and a dish picker.

Thursday at 17:00 the household eats bread, and the fish that was bought for Thursday is cooked on
Sunday or thrown away.

**Everything needed to prevent this already exists and is one screen apart.** `Effort` is ordered
`QuickFix → Ordinary → AheadOfTime → Project`. `Attention.MakesItself` marks the dinner that survives
an evening out. `CalendarEventDetail` holds the training. `Occurrences.Between` expands it. The two
week views were even deliberately shaped as siblings — *"They are meant to render side by side on the
tablet — what is happening, and what we are eating"* ([`../design/CALENDAR.md`](../design/CALENDAR.md)
§3). Side by side is the right instinct and it stops one step short: the planner needs the calendar
*in the same cell as the dish picker*, not in the next column.

### What `HouseholdAgenda` is, and why it is not this

`Agenda` is the payoff of the Calendar module and it answers a different question. Its four query
methods are `Today`, `ThisWeek`, `ForDays`, `ForMember`, and its argument is about *the mental load of
holding a Tuesday in one head* ([`../design/CALENDAR.md`](../design/CALENDAR.md) §3). It is a view of
what has been decided.

This is a view for deciding. Concretely, it needs one thing the agenda deliberately does not carry:
the dish's `Effort` and `Attention`. `AgendaMeal` carries the dish's name and kind, because a person
reading Tuesday wants to know what dinner is, not how hard it was.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no plan-adherence score* | Yes — it never reads `DishMade`. It is entirely about the future |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no verdicts* | **Only if it never judges the plan.** See below; this is the whole risk |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §3, *composed read-only, never coupled by event* | Yes, and the direction matters — see the note below |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §3, *meals are never filtered by member* | Yes. Dinner concerns the household; the evening's load is the household's too |

⚠️ **It must not tell the household its plan will not work.** A flag saying *"this dinner does not
fit Thursday"* is a verdict — and a verdict about the future, which is worse than one about the past,
because the household knows things the app does not (a grandparent is coming, the training was
cancelled in a group chat). Show the evening and show the dish's effort, side by side, and let a
person notice. The moment a boolean called `IsTooMuch` appears, this record produced it and this
record was wrong.

### Put it in `Calendar/`, not in `Kitchen/`

The tempting home is a new composed view under `Kitchen/`, beside the planner. Resist it. The
agenda's strongest property is stated as a one-way arrow: *"nothing writes back, and no module learns
that the agenda exists — deleting `Agenda/Agenda.cs` would leave Kitchen and Planning exactly as they
are."* A Kitchen→Calendar read makes that dependency mutual, and mutual read-time composition between
two modules is how two clean modules become one.

`Calendar/Agenda/` already reads `PlannedMeal` and `Dish`. Adding a second composed view there —
call it `PlanningWeek` — keeps the arrow pointing one way and costs nothing. The planner screen lives
in Kitchen and calls a Calendar query, which is what a frontend is allowed to do.

## Which module and which slices

**Calendar — one composed view.**

`Calendar/Agenda/` gains `PlanningWeek` / `PlanningDay`:

| Field | From |
|---|---|
| `Date` | the window |
| `Planned` | `PlannedMeal` + `Dish` — name, `Effort`, `Attention` |
| `Occurrences` | `CalendarEventDetail` through `Occurrences.Between`, ordered |
| `EveningIsSpokenFor` | derived: is there a timed occurrence overlapping the evening at all. A **fact**, not a judgement — it says the household is out, not that the plan is wrong |

Seven days, all of them present including empty ones — the same guarantee `KitchenWeek` and
`CalendarWeek` both make, and for the same reason: *"a week that omits the days nothing is on is a
list, and a list cannot show a household the free Thursday."*

⚠️ An entry with `TimeOfDay.NotSet` is midnight, and
[`../design/CALENDAR.md`](../design/CALENDAR.md) §1 states plainly that an all-day entry is
indistinguishable from one starting at 00:00. An all-day `Trip` or `Holiday` must not be read as
"the evening is spoken for" — exclude unset times from the evening test explicitly, and spec it.

Zero events. Zero commands. Zero projections.

**Done when:** planning a dish for Thursday shows, in the same view, the training that Thursday
already has, and the dish's effort and attention beside it.

**Verify by:** `Source/Varde/Calendar/Agenda/for_PlanningWeek/when_planning_a_busy_week/` —
`and_thursday_has_training.cs`, `and_the_evening_is_free.cs`,
`and_an_all_day_trip_does_not_take_the_evening.cs` (the midnight trap above),
`and_every_day_of_the_week_comes_back.cs`. The evening-overlap test is pure arithmetic and belongs
beside `Occurrences`, so at least three of those need no store.
**Mutation:** include unset times in the overlap test and `and_an_all_day_trip…` goes red.

**Size by:** one new composed-view slice in `Calendar/Agenda/`, one pure helper beside `Occurrences`,
four specs. Nothing in Kitchen changes.

## What would make this a bad idea

- **The calendar is not what actually constrains a Thursday.** What constrains it is *who is home*,
  and the model does not represent that. `Owner` says whose entry it is, not who is out of the house
  — a parent driving a child to training is not the owner of the training. So the view can say
  "something is on at 17:30" and be exactly as uninformative as the two screens it replaced. Whether
  it is worth building at all turns on this, and it is answerable only by looking at a real week of
  the household's entries.
- **Nobody plans on Sunday.** The whole record assumes a planning session exists. If dinner is
  decided at 16:40 every day, the useful feature is
  [`IDEA-HOME-what-can-we-eat-tonight.md`](IDEA-HOME-what-can-we-eat-tonight.md) and this one is
  furniture.
- **It grows into a scheduler.** "Move the fiskegrateng to Friday for me" is the obvious next step,
  and an app that rearranges a household's week on its own initiative is a much larger promise than
  anything else in this codebase makes.
