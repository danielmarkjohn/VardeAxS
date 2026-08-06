# A routine step and the chore it completes are one thing shown twice

🟡 **The bridge works and is invisible from both ends, so ticking a step makes a card change on
another screen with nothing anywhere to explain it.**

## What it is

Make the wiring legible on both surfaces: a wired step says what the chore is worth before it is
ticked, a chore card says which routine also completes it, and a card ticked through a routine says
so instead of appearing silently done.

## Why it earns its place

«Etter frokost, så setter jeg tallerkenen i oppvaskmaskinen» is step 3 of Morgenrutine and is also
the chore *Oppvaskmaskinen* on Emily's board. She works the routine in the hallway, ticks step 3.
`CompleteStep` appends `RoutineStepCompleted` **and** `ChoreCompleted` on her stream, which is the
whole elegance of the bridge — `Chores/` needed no changes at all. Then she opens the board and the
chore is ticked.

She now has three questions and no help with any of them: *did I do that? did it count? is the board
telling the truth?* [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §4.15 makes exactly this
argument about complete-on-behalf — "an unexplained state change on a predictable surface is a real
stressor", and recommends the card say «Pappa krysset av denne». The routine bridge produces the same
unexplained tick from a different direction, and nobody has noticed because the bridge was built for
the board's convenience rather than for the child's reading of it.

The evidence underneath that is §1.9's, and it is the better-evidenced half of "insistence on
sameness": **intolerance of uncertainty statistically mediates the relationship between autism and
anxiety in children and adults** — Boulter, Freeston, South & Rodgers (2014), *Intolerance of
Uncertainty as a Framework for Understanding Anxiety in Children and Adults with Autism Spectrum
Disorders*, JADD 44, <https://doi.org/10.1007/s10803-013-2001-x>. The design consequence §1.9 draws
is the one that applies here: **change is fine, being surprised is not.**

**Two more things the bridge does not say out loud:**

- **The reward is invisible until after the tap.** A wired step carries `CompletesChore` and nothing
  about what it pays. So a child who does her whole morning through the routine watches experience
  appear in her header with no cause anywhere on screen. `UX.md` §6.3 is rightly proud of the
  level-up staging putting cause before effect; the routine surface has effect with no cause at all.
- **`AddStep` validates nothing about the chore it points at.** Not that it exists, not that it is
  open to the routine's owner, not that it runs on the same weekdays. The *runtime* behaviour is
  correct and must stay — [`ROUTINES.md`](../design/ROUTINES.md) §3 is explicit that a step wired to
  a retired or deleted chore still ticks, because "breaking a child's morning over household
  bookkeeping she cannot see is not an option". But at **definition** time a parent picking a chore
  should be shown which chores are actually on that member's board on those days, and told when the
  wiring is to one she will never see. That split — a courtesy when the parent is typing, an
  invariant when the child is tapping — is exactly the shape D2 already uses for Plikt and money.

## What it touches

- **D1 (the unlock ladder)** — a wired step must not become a second price. The composed step shows
  what `UnlockLadder.RewardFor(kind, reward)` would actually pay today, never the chore's raw
  definition, or a Plikt would appear to pay.
- **D2 (Plikt vs Oppdrag)** — a Plikt step shows experience and no kroner, because that is what it
  pays.
- **[`domain.md`](../../.ai/rules/domain.md)** — nothing decreases. `UndoStep` still claws nothing
  back, and this record changes none of that asymmetry.
- **[`ROUTINES.md`](../design/ROUTINES.md) §3's three deliberate consequences** all survive
  unchanged. The bridge still points one way.

Consistent throughout. Nothing here needs a ruling.

## Where it lands

| Where | What changes |
|---|---|
| `Routines/Today` | `RoutineStepToday` gains what the wired chore pays today and whether it was already done today — composed at the query edge in `StepRevelation`, nothing stored |
| `Chores/Board` | `BoardEntry` gains which routine, if any, completes this card, and whether today's tick came through one — composed, nothing stored |
| `Routines/AddStep` | a definition-time courtesy check on the chore reference |

Events: **none new.** `StepAddedToRoutine`, `RoutineStepCompleted` and `ChoreCompleted` are unchanged,
which is what keeps this cheap.

**Done when:** a wired step shows what it pays before it is ticked and shows nothing where a Plikt
pays nothing; a chore card that a routine completes names the routine; a card ticked through a
routine says so on the board rather than appearing silently ticked; and a parent wiring a step to a
chore the routine's owner cannot see is told at the point of typing.

**Verify by:**
`Source/Varde/Routines/for_StepRevelation/when_a_step_completes_a_chore/and_the_chore_is_a_plikt.cs`
asserting the composed step carries zero kroner, and `.../and_the_chore_was_already_done_today.cs`
asserting the step still ticks and still shows the reward as already taken.
`Source/Varde/Chores/Board/for_boardState/when_a_card_was_completed_by_a_routine_step.ts`.
Mutation: have the composition read `ChoreDefinition.Reward` directly instead of going through
`UnlockLadder.RewardFor`, and the Plikt spec goes red.

**Size by:** two changed composed views (`Routines/Today`, `Chores/Board`), one changed validator
(`Routines/AddStep`), no new stream, no new event.

## What would make this a bad idea

- **If the board grows a routine progress reading.** "Morgenrutine 3/6" on a chore card is a
  partial-completion surface, and [`ROUTINES.md`](../design/ROUTINES.md) §5 exists specifically so
  that nothing in the model can be read that way. The board says which routine, never how far.
- **If the wiring becomes bidirectional.** A chore that knows about routines is the seam through
  which the board's simplicity is lost, and "`Chores/` needed no changes at all" is the module's best
  property.
- **If the explanation becomes attribution history.** One present-tense line — «krysset av i
  Morgenrutine» — and nothing that accumulates. A per-card log of how each tick arrived is a record
  of how a child does her mornings, which is a thing nobody needs.
