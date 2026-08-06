# Nothing gets from the week's plan onto the handleliste

🟡 **The household decides on fiskegrateng for Thursday and writes the shopping list separately, from
memory. The plan and the list are two modules with nothing between them, which is correct — and it
does not have to mean nothing on the screen between them either.**

## What it is

Two small things, neither of which couples the modules:

1. **A composed view** — the week's planned dishes, in day order, each with the ingredient note the
   parent wrote when the dish was registered.
2. **A proposal** — that note split into candidate lines a parent ticks. Exactly the contract
   `TagSuggester` has: no command, no event, nothing that can write. A line reaches a list only
   through `Lists/AddItem`, carrying text a parent submitted.

## Why it earns its place

Saturday morning. Fårikål Sunday, fiskegrateng Thursday, taco Friday. Then somebody opens
`Handleliste` and types what they can remember of what those three dinners need, which is most of it.

Thursday, 17:00: no torskefilet. The plan was right, the list was nearly right, and the household
eats bread — the same outcome as having made no plan at all, which is the argument that the planning
half of this module currently earns less than it should.

The gap is not a missing feature so much as a missing *screen adjacency*. The information exists:
`Dish` carries an ingredient note, `PlannedMeal` says which dishes are coming, `HouseholdList` is
where lines go. Nothing puts them within reach of each other at the one moment a person is writing a
list.

## Deliberately modest, and why

Three larger versions of this suggest themselves. All three are refused, each for a reason already
written down somewhere in this repository:

| Bigger version | Why not |
|---|---|
| **Structured ingredients** — a dish holds a list of `(item, quantity)` rows | That is a recipe editor. [`../design/KITCHEN.md`](../design/KITCHEN.md) §5 refuses even an *edit* command for the free-text note, on the grounds that it is *"the exact seam a full recipe editor grows out of, which is out of scope by decision, not by accident"* |
| **A link from a list line back to the dish that wanted it** | [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §5.5 is the same seam for tasks, blocked on *"a real instance of the need"* — and it is *"the seam through which two clean aggregates become one tangled one"* |
| **"You have not bought Thursday's fish"** | A verdict, and about a plan. [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) forbids both halves |

What is left is a view and a splitter, and that turns out to be most of the value: the parent still
decides every line, and the app has saved them the recall.

### The precedent it copies exactly

[`../design/KITCHEN.md`](../design/KITCHEN.md) §3, on `TagSuggester`:

> It has **no command and no event** — there is no `SuggestionAccepted`, nothing to replay, nothing
> that can write a tag. […] The boundary is structural, not a convention someone has to remember.

The same sentence should be writable about the ingredient splitter, word for word. That is the test
for whether it has been built correctly.

### The dividend nobody plans for

An ingredient note is currently write-once, read-rarely — it feeds tag suggestion and then sits
there. Give it a second job on a screen the household uses weekly and the household starts writing
better ones. The registry filling itself in as a by-product of ordinary use is the module's whole
thesis, and this is one of the few places it can happen without asking anybody to curate anything.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *no plan-adherence score* | Yes — makings are never read |
| [`../design/KITCHEN.md`](../design/KITCHEN.md) §5, ingredient note not editable | Yes; unchanged. This reads it |
| [`../design/HOUSEHOLD.md`](../design/HOUSEHOLD.md) §5.5, nothing links a task to a list | Yes, and deliberately: no link is created here either. The connection is on the screen, not in the log |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §3, composed read-only | Yes, and the same one-way-arrow question applies as in [`IDEA-HOME-plan-the-week-against-the-week.md`](IDEA-HOME-plan-the-week-against-the-week.md): Kitchen reading Planning, or Planning reading Kitchen, sets a direction that is easier to choose now than to reverse later |
| [`../../.ai/rules/slice.md`](../../.ai/rules/slice.md), *there is no reactor in this tree* | Yes — nothing observes `MealPlanned`, nothing appends anything |

## Which module and which slices

**Kitchen — one composed view and one pure function. Zero events, zero commands.**

| Where | What |
|---|---|
| `Source/Varde/Kitchen/IngredientLines.cs` | Static class. Splits a note into candidate lines: trim, split on commas and newlines, drop empties, de-duplicate case-insensitively. Pure, so it is specced with no store |
| `Kitchen/Shopping/` | Composed view. `PlannedIngredients(DateOnly From, DateOnly To, IEnumerable<PlannedDish>)`, where `PlannedDish` is the day, the dish name, and its candidate lines. Open to everyone |

The write path is `Planning/Lists/AddItem`, unchanged, called once per line the parent ticked.

**Done when:** from the week's plan, a parent gets a set of candidate lines drawn from the planned
dishes' notes and can put the ones they want onto a list in one pass, with no line reaching the list
that a person did not tick.

**Verify by:**
- `Source/Varde/Kitchen/for_IngredientLines/when_splitting_a_note/` —
  `and_it_lists_three_things.cs` ("torskefilet, poteter, gulrot" → three), `and_it_is_empty.cs` →
  none, `and_the_same_thing_is_written_twice.cs` → one, `and_it_is_a_sentence_rather_than_a_list.cs`
  → one line, unchanged, which is the honest behaviour and the case that will actually occur.
- A structural guard, the one that keeps the boundary from eroding:
  `Source/Varde/Kitchen/Shopping/when_proposing_shopping_lines/and_nothing_in_the_module_can_write_one.cs`
  — assert by reflection that `Varde.Kitchen.Shopping` declares no `[Command]` and no `[EventType]`.
  `TagSuggester`'s boundary is currently held by prose; this is the version that goes red.

**Size by:** one new pure function at the module root, one new composed-view slice, five specs.
Nothing in `Planning/` changes at all.

## What would make this a bad idea

- **Comma-splitting free text will produce rubbish for half the registry.** Notes written for a human
  cook ("torsk, poteter og det grønne", "resten som sist") do not split into shopping lines. The
  mitigation is the `TagSuggester` one — a bad proposal costs one unticked checkbox — but there is a
  threshold past which the parent stops reading the checkboxes at all, and then the feature is worse
  than nothing because it looks like it did the job. If the household's existing notes are mostly
  prose, do not build this; fix the notes first, or do not.
- **It puts a Kitchen screen in the middle of a Planning workflow.** The shopping list is opened in a
  shop; this is used at a kitchen table. If the frontend ends up merging them, the shop screen
  acquires a meal planner, and the one surface that has to be fast and dumb stops being either.
- **The household may already do this on paper.** The list is written from the plan by a person
  looking at both, which is the same algorithm with better parsing. Worth asking before building.
