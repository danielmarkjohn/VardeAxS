# Kitchen — design brief

> **Status:** design contract — everything in §1–§5 is BUILT (`Source/Varde/Kitchen/`), and so is the
> React surface: `Calendar/MealWeekPage.tsx` at `/house/meals`, `Planner/MealPlannerPage.tsx` at
> `/parent/kitchen`, and `Usually/UsuallyPage.tsx` at `/house/usually`, with the registration and
> dish-picking sheets beside them. Written 2026-08-06; the tree re-measured and §6.6 rewritten
> 2026-08-10. §6 is what is still open, and each item names the decision that blocks it.

The household forgets what it makes. Not the weeknight staples — those it could not
forget if it tried — but the sourdough schedule that worked, the smoothie the
seven-year-old actually drank, and above all **what we usually have at Christmas**,
which is re-derived from scratch every December from three people's partial memories.

That is the feature. Meal *planning* is the well-served part of this space and the
least valuable; a **registry that is institutional memory** is the part nobody builds.
Everything below is arranged around that: the calendar exists so the registry
accumulates evidence, and the balance nudges exist because that evidence is worth
reading back.

---

## 1. Entities and identity

Three streams. Nothing else in the module owns state.

| Stream key | What its stream holds | What "the same one" means |
|---|---|---|
| `DishId` | What a dish **is** — registered, re-tagged | **The name.** `UniqueDishNameConstraint` enforces it at append time, case-insensitively. "Fårikål" is one entry no matter how many autumns it survives |
| `PlanId` | One entry on the calendar — planned, moved, cleared | An *intention*, not a dish. Planning fårikål twice makes two plans |
| `MakingId` | One thing actually made on one day | A single fact, appended once and never revised |

### Why the plan and the making are not on the dish's stream

The obvious alternative is to append `MealPlanned` / `DishMade` to the dish's own
stream and project `[ChildrenFrom<…>]` collections, the way `MemberStanding` holds
its completions. It was rejected for two reasons.

A plan **has a lifecycle** — it is moved, it is cleared — and a thing with a lifecycle
is what an event source is for. Modelled as a child it needs `[ChildrenFrom]` plus
`[RemovedWith]` plus a child-level `[SetFrom]` for the move, which is three pieces of
projection wiring where `[SetFrom<PlanMoved>]` and `[SetValue<PlanCleared>(true)]` on a
root read model is one — and that root-read-model shape is already proven twice in this
codebase (`ChoreDefinition.IsRetired`, `RewardOffering.IsWithdrawn`). It also steps
around the known Chronicle behaviour where a `[ChildrenFrom<TEvent>]` collection stays
silently empty when the same event feeds a root-level `[AddFrom<TEvent>]`.

And a serving is **a fact about a day, not a property of a dish**. There is
deliberately no `HouseholdId` in this model (see `Household/MemberId.cs`), so the
calendar has no aggregate to hang off; giving each entry its own identity is what
makes "what is on the calendar for this week" a filter over rows rather than a fold
across every dish the household has ever named.

**The cost, stated plainly:** every calendar and memory query reads *all* plans and
*all* makings and filters in memory. A household records on the order of 700 makings a
year. `BoardEntry.ForMember` and `PayoutQueueEntry.Outstanding` already compose at this
scale for the same reason, and the alternative — a stored per-dish counter — is a
second thing that can disagree with the first.

### Dish kinds

`DishKind` has four real members, and the sorting test for adding a fifth is
**does the app do something different with it**:

| Kind | Why it exists |
|---|---|
| `Dinner` | The only kind the balance engine reads. That is the whole distinction |
| `Baking` | Bread, boller, julekake. Made across days, eaten across days |
| `Drink` | Smoothies, saft, gløgg |
| `Procedure` | Surdeigsmating, brining, curing. **Steps, not a plate** — and the purest institutional-memory entry in the registry |

There is no `Lunch`, no `Dessert`, no `Side`. Each would be a member nothing branches
on, and a taxonomy whose members nothing branches on is a taxonomy that grows forever.
Christmas dinner is not a kind — it is `Dinner` tagged `Occasion.Christmas`.

---

## 2. Commands and state changes

| Command | Who may | What changes |
|---|---|---|
| `Register` | Parent, Administrator | Opens a `DishId` stream. `DishRegistered` — name, kind, ingredient note, and the tags the parent confirmed |
| `Tag` | Parent, Administrator | `DishTagged` on the dish's stream. **Replaces all five tag dimensions at once**, never a delta |
| `Plan` | Parent, Administrator | Opens a `PlanId` stream. `MealPlanned` — the dish and the day. Rejected for a day already past |
| `Move` | Parent, Administrator | `PlanMoved` on the plan's stream. Rejected once the plan is cleared, or into the past |
| `Clear` | Parent, Administrator | `PlanCleared`. The plan stays in the log and drops off the calendar |
| `Make` | Parent, Administrator | Opens a `MakingId` stream. `DishMade` — the dish and the day. Rejected for a future day |

Every command is parents-only. The registry is what the household commits to shopping
for, and the role split in this app has always been about authority rather than age.
Every *query* is open to everyone, because "what's for dinner" is the most-asked
question in the house and it must be answerable by whoever is standing at the tablet.

### Plan versus actually eaten — two facts, not one state

**Decided: two facts.** A plan is not a meal in a pending state.

1. **We eat things we never planned.** Leftovers, an improvised omelette, a Friday
   taco that was decided at 16:40. If "eaten" is a state a plan transitions into, then
   recording an unplanned dinner means minting a plan retroactively — writing an
   intention into the log that nobody ever had, and making "did we follow the plan"
   permanently unanswerable.
2. **A plan that did not happen must not count.** This is a hard requirement of the
   nudge engine, and modelling it as two facts makes it hold *by construction*:
   `Balance.Observe` takes `IEnumerable<EatenDinner>`, which is built only from
   `Making` rows. The engine cannot see an intention, so no future maintainer can
   forget the filter that excludes them.
3. **They are revised differently.** Moving a plan must not disturb the record of what
   was on the table last Tuesday. Separate streams make that impossible rather than
   merely unlikely.

A making does **not** carry a link back to the plan it fulfilled. The link would only
support "how often do we cook what we said we would", which is a self-assessment
metric — a score, in a codebase whose first principle is that nothing scores the
family. Listed in §6 anyway, honestly.

### `DishMade` does not copy the dish's tags

This departs from `ChoreCompleted`, which copies title, kind and reward onto the event
so that re-pricing a chore cannot rewrite what a child was promised. The departure is
deliberate and the test is **whether the copied value was a promise to somebody**.

A chore's reward was. A dish's tags never were: they are a *description*, and the
registry is explicitly a thing that gets filled in over time — a dish is typically made
five times before anyone gets round to tagging it. If tags were stamped onto each
making, those five dinners would stay invisible to the balance engine forever, and
correcting a mis-tag would leave months of history stating the mistake. The engine
joins makings to the dish's tags *as they stand now*, so a correction corrects the
past, which is the only behaviour that makes sense for a description.

---

## 3. Read surfaces and consumers

| Surface | Shape | Consumer |
|---|---|---|
| `Registry/` → `Dish` | Projected from `DishRegistered` + `DishTagged` | The registry screen; every composed query below |
| `Planner/` → `PlannedMeal` | Projected from `MealPlanned` + `PlanMoved` + `PlanCleared` | The calendar |
| `Make/` → `Making` | Projected from `DishMade` | The diary; the balance engine's only input |
| `Calendar/` → `KitchenWeek` | **Shape-only**, composed | The week view: seven days of planned and made, plus this week's observations |
| `Usually/` → `RememberedDish` | **Shape-only**, composed | The institutional-memory payoff. Four queries: `AtThisTimeOfYear`, `NotForALongTime`, `MostOften`, `ForOccasion` |
| `Suggestions/` → `TagProposal` | **Shape-only**, computed | The registration form, pre-filling checkboxes a parent then confirms |

`RememberedDish.ForOccasion(Occasion.Christmas)` is the "what do we usually have at
Christmas" query, and it is one call. It unions two populations that the household
thinks of as one: dishes *tagged* for the occasion, and dishes actually *made* during
the window that occasion occupies in the calendar. The second is what catches the
tradition nobody ever labelled.

### Tag suggestion is proposed, never applied

`TagSuggester` is a pure keyword table. It has **no command and no event** — there is
no `SuggestionAccepted`, nothing to replay, nothing that can write a tag. The only
paths a tag can reach a dish by are `Register` and `Tag`, both of which carry tags a
parent submitted. The boundary is structural, not a convention someone has to remember.

The matching rule is one line and is the whole reason it works on Norwegian:
**a keyword matches a token exactly, or as a prefix when the keyword is at least four
letters long.** Compounds mean `torsk` must find `torskefilet`; the length floor means
`sei` must not find `seig`. Short concepts spell their compounds out (`lam` exact,
`lamme` as a prefix, catching *lammelår* and *lammestek*).

---

## 4. Balance rules

`Source/Varde/Kitchen/Balance.cs`. Pure, no dependencies, specified directly —
the same treatment as `Progression/Levelling.cs`.

**Tone is a hard constraint, written into the doc comment so nobody escalates it
later.** The severities are `Observation` and `Suggestion`. There is no `Warning`,
no `Violation`, no score, no streak, no failure state. The app has never told a family
it did something wrong and this is not where it starts. The engine returns *structure*
— a kind, a tone, a subject, a count, a number of weeks — and never a sentence;
rendering and translation belong to the frontend and `KitchenMessages.resx`.

### The subjects

The engine reasons about five things (`BalanceSubject`), deliberately fewer than the
registry can tag. There is no useful nudge about lamb.

`WhiteFish` · `OilyFish` · `Meat` · `Vegetarian` — and `None` for unset.

### The rules and their numbers

| Rule | Subject | Threshold | Why that number |
|---|---|---|---|
| `PlentyOfLately` | `Meat` | **≥ 5** meat dinners in the last **7 days** → `Observation` | A balanced Norwegian week is roughly 2 fish, 1–2 meat-free, 3–4 meat. A threshold of 4 fires on an ordinary week, and an app that comments on an ordinary week is wallpaper inside a fortnight. Five of seven means fish and meat-free together got at most two |
| `NoneYetThisWeek` | `WhiteFish` | target **1** per calendar week, announced only on **Wednesday–Saturday** → `Suggestion` | The owner's ask, literally. The day window is the whole difference between a suggestion and a nag: on Monday "no white fish yet this week" is trivially true of every household alive, and on Sunday it is a report card on a week nobody can still act on |
| `NotForAWhile` | `WhiteFish` | **≥ 4** weeks → `Suggestion` | Three weeks without white fish is a run of busy weeks. Four is a month, and a month is the shortest span a family recognises as *we have stopped doing that* |
| `NotForAWhile` | `Vegetarian` | **≥ 3** weeks → `Suggestion` | Shorter than fish on purpose. Meat-free is the habit that decays quietly, and it is the one the owner wanted encouraged rather than policed |

Two silences are as load-bearing as the four rules:

- **`TaggedDinnersBeforeNoticing = 10`.** The engine returns nothing at all until ten
  *tagged* dinners are on record. Untagged dinners count toward nothing — a dish nobody
  described is evidence of nothing, and without this floor a household's first week
  would be greeted by three things it has not eaten.
- **`NotForAWhile` measures from the earliest tagged dinner** when a subject has never
  been seen. It reports "four weeks" only once four weeks of history exist to say it
  about.

### Why `MainIngredient.None` is not "vegetarian"

`MainIngredient.None` is ambiguous between *plant-based* and *nobody has said*. That
ambiguity is exactly why `DietStyle` exists as a second concept, and why
`DietStyle.Vegetarian` is a thing a parent confirms rather than a thing the model
infers. An untagged dish must never be counted as a meat-free dinner; it would make the
engine congratulate a household on a balance it has no evidence for.

### The tag decomposition — the module's central decision

The owner's list groups into three **independent** dimensions, and one flat `[Flags]`
enum over all of them would make "vegan *and* beef" a representable state. Five concepts:

| Concept | Form | Why |
|---|---|---|
| `MainIngredient` | `[Flags]` | A dish genuinely has several — pølser i lompe with bacon, a stew with both pork and beef, surf and turf. Composites `Fish`, `Seafood` and `Meat` are what the balance rules test against. **It lists animal proteins only** |
| `DietStyle` | plain enum | Vegetarian and vegan are claims about **absence**, and absence cannot be a flag beside the things it denies. Making it a separate ordered enum is what makes "vegan *and* beef" *unrepresentable* rather than merely discouraged — and the invariant is enforced: a dish with any `MainIngredient` set cannot carry a `DietStyle`, at `Register` and at `Tag` |
| `Effort` | plain enum | Ordered by hands-on work: `QuickFix` → `Ordinary` → `AheadOfTime` → `Project`. Ordered, so it is a scale rather than a bag |
| `Attention` | plain enum | **`MakesItself`** — soups, fårikål, lapskaus. Split out of `Effort` because it is a genuinely different axis: fårikål is three hours long and ten minutes of work. Effort asks *how much of me does this take*; attention asks *do I have to stand here*. It is the tag a tired parent filters by on a Tuesday, and collapsing it into `Effort` would file the easiest dinner of the week under "long" |
| `Occasion` | `[Flags]` | "We have this at Christmas **and** for birthdays" is an ordinary sentence. Flags is the only honest shape |

---

## 5. Which fields are editable

| Field | Editable | The call |
|---|---|---|
| All five tag dimensions | **Yes** — `Tag` | The registry is filled in as the household learns. A correction must correct the past, because the past is only ever read to notice patterns (see §2) |
| A plan's day | **Yes** — `Move` | A plan is an intention, and intentions move |
| A plan's existence | **Yes** — `Clear` | Cleared, not deleted: the plan stays in the log, as a retired chore and a withdrawn reward do |
| **Dish name** | **No** | It is the identity `UniqueDishNameConstraint` guards, and it is the word the household says out loud. A rename has to answer whether every past making follows the name or stays with the entry — a question worth deciding deliberately, not one to answer by adding a text field |
| **Dish kind** | **No** | The kind decides whether a dish reaches the balance engine at all. Changing `Baking` to `Dinner` silently rewrites months of what the engine has been saying, with no event recording that anything changed. Register a new entry instead |
| **Ingredient note** | **No** | It is only ever an input to tag suggestion and a note to the cook; anything it gets wrong, the tags already fix. An edit command for it is also the exact seam a full recipe editor grows out of, which is out of scope by decision, not by accident |
| **A making** | **No** — no edit, no undo | It is a fact about a day that has happened. Nothing in this app rewrites what happened |

---

## 6. Open

Each item names the decision that blocks it, not just the missing code.

1. **Renaming a dish.** Blocked on: does the household's memory follow the name or the
   entry? If the name, a rename is a new registration and the old entry is retired; if
   the entry, `UniqueDishNameConstraint` needs a `DishRenamed` event to guard as well.
2. **Retiring a dish.** Blocked on: what a retired dish does to `NotForALongTime`.
   Retiring is how you say "we do not make this any more", which is precisely the state
   that query is built to surface — so retirement must either exclude it or the query
   becomes a list of things the household already decided against.
3. **Structured steps for `Procedure` dishes.** The sourdough schedule is the entry
   whose *method* is the whole content, and the free-text ingredient note carries it
   badly today. Blocked on: whether steps are timed (which makes them notifications and
   drags the module into scheduling) or just ordered text.
4. **Linking a making to the plan it fulfilled.** Blocked on: whether the household
   ever wants a plan-adherence number. Today the answer is no, and the reason is §2 —
   it is a score.
5. **A child recording what was made.** Blocked on: whether the kitchen registry is
   authored (parents) or observed (anyone). Commands are parents-only for now, which is
   the reversible choice.
6. **Notifications — ruled out rather than blocked.** The observations are computed on read, and
   they stay that way. This item used to say pushing them — the owner's "pop-ups" — needed a
   delivery decision that had not been taken. It has been:
   [D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) rules that *"nothing in this
   application ever arrives uninvited"*, which is the same argument this item was already making.
   The remaining question is narrower and is a real one — whether a balance observation ever appears
   on the ambient kiosk board, which D15 does not address either way, and which
   [`UX.md`](UX.md) §4.1 rule 3 would hold to the "never a warning tone" standard.
7. **Seasonality beyond a fixed window.** `AtThisTimeOfYear` uses a ± day window around
   today's date across all years. It does not know that Easter moves. Blocked on:
   whether to take a dependency on a liturgical-calendar computation for one query.
8. **Oily fish has no weekly-target rule**, only an absence rule via its tag. Adding one
   doubles the fish traffic for a household already being told about white fish.
   Blocked on: seeing whether the white-fish nudge is welcome first.
