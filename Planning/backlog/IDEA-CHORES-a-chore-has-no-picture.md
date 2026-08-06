# A chore is a line of Norwegian text, and the primary user is still learning to read one

🟡 **The board asks a seven-year-old to decode six sentences before she can do anything.** A chore
carries a `ChoreTitle` and nothing else a person can recognise without reading it. Give the chore a
**glyph** from a closed set, drawn beside the word — never instead of it.

## What it is

`Source/Varde/Chores/Catalog/Catalog.cs` — `ChoreDefinition` is `Title`, `Kind`, `UnlocksAt`,
`Reward`, `Experience`, `Schedule`, `AssignedTo`. Every one of those is a number, an enum or a bit
mask except the title, and the title is the only thing on the card that says *which chore this is*.
So the kiosk board at 07:15 is six lines of Norwegian prose: «Tømme oppvaskmaskinen», «Re sengen»,
«Legge klær i kurven», «Vaske bilen».

The proposal is one field. `ChoreGlyph` — a **closed enum**, chosen in `DefineChoreDialog.tsx` from
a picker, carried on `ChoreDefined`, drawn on `ChoreCard` at the size the status disc already uses.
Not free text, not an emoji field, not an uploaded photo:

- **Free text** produces `bed`, `seng`, `Seng ` and `🛏️` in one household and no way to group them —
  the same argument `NEURODIVERGENCE.md` §5.5 makes for `RoutineAnchor` and `HOUSEHOLD.md` makes for
  `ListKind`.
- **An uploaded photo** means image storage, an upload path, thumbnailing and a moderation question,
  on a home-server box, for a benefit a hand-drawn glyph already delivers.
- **An emoji** renders differently on the tablet than on the phone, which is exactly the property a
  recognition cue must not have.

The design system already has the vocabulary and the mechanism: `Components/Icon.tsx` exports a
28-member `IconName` union with hand-authored paths, and `ChoreCard` already draws one of them per
status (`circle`, `check`, `lock`). What is missing is a glyph belonging to the *chore* rather than
to its state. The set wants perhaps twenty household objects — bed, plate, dishwasher, laundry
basket, bin, car, vacuum, plant, cat, bathroom, table, shoes — added to `IconName` the same way the
existing ones were.

## Why it earns its place

The specific moment: **07:15, before school, standing at the wall tablet.** Emily has three or four
minutes and a bag to find. The board's job in that window is to answer "what is mine today" in a
glance. Right now the answer is available only through reading, and reading is the part of her day
that is still effortful.

Udir's LK20 competence aims for **norsk after 2. trinn** are the traceable statement of where she
is: the aims to be reached *by the end of Year 2* include combining letter sounds into words and
reading with coherence and comprehension
(<https://www.udir.no/lk20/nor01-06/kompetansemaal-og-vurdering/kv116?lang=eng>). That is a
curriculum standard rather than a study — it says decoding is an *emerging* skill at exactly this
age, and it is the honest thing to design against. The further claim usually attached to it — that
effortful decoding consumes the working memory the task itself needs — is a reasonable reading of
the reading-automaticity literature but is **reasoning, not a citation I have traced**, and it is
not what this record rests on.

What it rests on is simpler and does not need a study: a picture is recognised without being
decoded, and the board is read forty times a week by someone for whom decoding is work.

**And it is worth something to the adults too.** A parent scanning the family view for "did the bins
go out" is doing shape-matching, not reading, and the kiosk is read from across a kitchen.

**One thing this must not become.** `NEURODIVERGENCE.md` §6.10 is explicit that removing the word is
the mistake — early and fluent reading is common in this population, pictograms carry their own
ambiguity that has to be learned, and a wordless board is a board that has decided something about
its reader. `UX.md` §5.3 already has the rule: *icon first, word second*. **The glyph is additive.
There is no configuration that hides the title.**

## What it touches

| Rule | Consistent? |
|---|---|
| [D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md) — a level gates availability, never price | Yes. A glyph is not a price and not a gate. |
| [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md) — only an Oppdrag carries money | Yes, untouched. **But:** do not let the glyph set encode the kind. A padlock-flavoured icon for Plikt would be the app editorialising about duties. |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) — nothing decreases, nothing compares | Yes. |
| `domain.md` — "no quality scoring" | Yes, provided the glyph set contains no faces, no stars and no ratings-shaped shapes. |
| `slice.md` invariant 6 — no `[Flags]` enum on an event | **Watch this.** `ChoreGlyph` is a plain enum, not a mask, so it may travel as an enum. Do not "improve" it into a set of tags. |
| `slice.md` invariant 5 — copy onto the event what the fact was worth | Judgement call, argued below. |

**Does `ChoreCompleted` carry the glyph?** No. The rule copies onto a completion *what the fact was
worth* — title, kind, reward, level — because re-pricing must not rewrite what a member was told she
earned. A glyph is decoration on a live board, not a term of the bargain; a member who reads her
history a year later is not owed the icon that was on the card. Copying it would grow the event for
a screen that does not exist.

⚠️ **Adding a property to `ChoreDefined` is an event-shape change.** A new non-nullable concept on a
stored event type is a smaller change than the enum-to-`int` conversion that broke the board, but it
is the same family, and the record for it is
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md). Do it
while `docker compose down -v` is still the whole migration.

## Which module and which slices

**Chores**, plus one design-system addition.

| Slice | Type | What changes |
|---|---|---|
| `Chores/Define` | state change | `Define` gains `ChoreGlyph Glyph`; `ChoreDefined` gains it; `DefineValidator` rejects `ChoreGlyph.None` |
| `Chores/Catalog` | state view | `ChoreDefinition` gains `Glyph`; the management screen shows it |
| `Chores/Board` | composed view | `BoardEntry` gains `Glyph`; no new logic |
| `Rewards/Showcase` | composed view | *out of scope here* — see the note below |
| `Components/Icon.tsx`, `Components/ChoreCard.tsx` | design system | ~20 new `IconName` members; `ChoreCard` gains an optional `glyph` prop drawn beside the title |

Events: `ChoreDefined` gains a property. **No new event.** Nothing is emitted here that was not
already emitted.

The reward catalogue wants the same treatment and should not get it in the same change — one field
on one event at a time, so the shape-change blast radius stays inspectable.

## What is owed

**Done when:** a parent can pick a glyph in the chore form; the board and the chore catalogue draw
it beside the title at both `phone` and `kiosk` sizes; a chore defined without one is rejected with
a localized message rather than rendering blank; and no surface anywhere renders the glyph *instead
of* the title.

**Verify by:**
- `Source/Varde/Chores/Define/when_defining_a_chore/and_no_glyph_is_chosen.cs` — refused, with
  `ChoresMessages.Define_GlyphMustBeChosen`.
- `Source/Varde/Chores/Catalog/for_ChoreDefinition/when_a_chore_is_defined/and_it_carries_a_glyph.cs`
  — the glyph survives the projection.
- `Source/Varde/Chores/Board/for_boardState/when_building_the_board/and_a_chore_carries_a_glyph.cs`
  — the entry carries both glyph and title.
- A frontend spec asserting `ChoreCard` renders the title text when a glyph is supplied. This is the
  one that matters: it is the assertion that goes red when somebody "cleans up" the card by dropping
  the label, and an eye will not catch that in review.
- `yarn lint` — `react/jsx-no-literals` already prevents the glyph picker's labels from being raw
  strings.

**Size by:** one changed state-change slice, two changed views, one concept, one design-system
component, one locale key per glyph in both trees. No new slice.

## What would make this a bad idea

- **Twenty glyphs is a design job, not a coding job**, and a badly drawn set is worse than none: if
  the dishwasher and the washing machine are not distinguishable at 32 px, the glyph is noise
  competing with the word it sits beside. If the icons cannot be drawn well, ship nothing.
- **It adds a required field to the one parent-facing form that currently works.**
  `NEURODIVERGENCE.md` §3.11.1 names the six-field one-screen chore form as *"the single best
  parent-side decision in the project"*. A seventh field, and a *picker*, is real cost on the
  surface where this app actually dies. Making it optional avoids that and costs the guarantee —
  choose deliberately, and if it is optional, say what a card with no glyph looks like.
- **The benefit is asserted, not measured.** Nobody has watched Emily use the board; see
  [`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md). If she reads the titles fluently by the time this ships,
  this is decoration that cost a parent a decision per chore.
- **It is the cheap half of the real fix.** If the goal is "the board is usable without reading",
  the honest version is the glyph *and* tap-to-hear — see
  [`IDEA-CHORES-the-board-cannot-be-heard.md`](IDEA-CHORES-the-board-cannot-be-heard.md). Shipping
  only the glyph and declaring the problem solved is the failure mode to watch for.
