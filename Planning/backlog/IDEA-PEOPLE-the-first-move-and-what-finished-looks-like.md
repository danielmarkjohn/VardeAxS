# Nothing in the model says where a job starts or what finished looks like

🟡 **A chore card is a title and a price. The two most consistently reported barriers — *I don't know
where to start* and *I didn't know what counted as finished* — have no field between them.**

## What it is

`Chores/Describe` — one command replacing three descriptions on a chore at once: a **first move**, up
to five **steps**, and what **finished looks like**. Specified in
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.2 and §5.2.

✅ **Built, and this line said "and not built" for a day after it shipped.** `Chores/Describe/Describe.cs`,
`DescribeChoreDialog.tsx`, `describeChoreState.ts` and `when_describing_a_chore/`, **plus the
rationale field**, whose `<remarks>` argue why it belongs on `Describe` rather than `Define`.
Reachable from `Chores/Catalog/ChoresPage.tsx:10`.

⚠️ And **the consequence this record drew from the absence has to be re-derived rather than assumed
closed**: it argued that Describe being unbuilt *"is also why two of D11's shipped preferences govern
nothing"*. `Steps` now has a consumer; `TickSteps` still does not, and
[`DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md)
records it as probably belonging in the removed column rather than as blocked on this. The premise
expired and the conclusion only half-survived, which is why it is written out rather than deleted.

## Why it earns its place

[`ROUTINES.md`](../design/ROUTINES.md) opens with the situation and then only solves it for routines:
*she knows the bed needs making; she is standing in the hallway with one sock on.* On the chore board
there is not even a plan. The card says «Senga» and that is the whole of what the app has to offer.

**The strongest single source in the brief is about exactly this.** Buckle, Leadbitter, Poliakoff &
Gowen (2021), *"No Way Out Except From External Intervention": First-Hand Accounts of Autistic
Inertia*, Frontiers in Psychology 12:631596 — a participatory, autistic co-produced qualitative study
— <https://doi.org/10.3389/fpsyg.2021.631596>. It is one of only three sources
[`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §7 records as having been read in full and
confirmed rather than characterised from memory. Two of its findings decide this design:

- **Alarms and reminders alone were ineffective for most participants.**
- **Breaking a task down to a minimal first step**, and the social presence of another person, were
  among the things that did help.

⚠️ §7 records the study's design and **not its participant count**; do not quote an N from this
repository, because none is recorded here.

That is why a `FirstMove` is a different artefact from a reminder, and the distinction is worth
putting in the design vocabulary (§3.3):

> A **reminder** addresses prospective memory: *this thing exists and you meant to do it.* An
> **initiation cue** addresses inertia: *here is the first physical action, and it is smaller than
> you think.* A person in inertia already knows about the task.

«Først: åpne luka.» «Først: ta fram støvsugeren.» One physical action, deliberately trivial, on the
card without being opened. It is not step 1 — it is smaller than step 1 and is frequently not part of
the job at all.

**And `DoneLooksLike` is safe here in a way it would not be in any other app of this kind.** "Ferdig
ser sånn ut: ingen tallerkener på benken" is a precise statement of a finished state, and it is the
field that prevents the anxious re-checking loop — *precisely because
[`domain.md`](../../.ai/rules/domain.md) has no quality scoring.* Nobody is ever marked against it.
The same field in an app with a parental approval step is a rubric.

**The hook that makes this overdue rather than speculative:** D11 already shipped
`MemberPreferences.Steps` (`Always` · `OnTap` · `Never`) and `MemberPreferences.TickSteps`, governing
when a chore's steps are on screen. **There are no chore steps.** The setting has no subject.

## The decisions, each with the harm named

| Decision | Answer | Because |
|---|---|---|
| How many steps | **At most 5** (`ChoreSteps.Most`), and 0 is the normal case | Beyond five the list is itself a working-memory load. Buckle et al. also reported *excessive segmentation* as a planning problem in its own right |
| Do steps gate completion | **Never.** The chore ticks with every step untouched | The moment steps gate completion they stop being help and become a procedure you can fail |
| Are ticks stored | **No event, no command, nothing to replay** | A durable per-step record is a partial-completion surface, it is a second thing that can disagree with `ChoreCompleted`, and nobody was ever promised anything about a step. Client state for the session, gone. That is the feature, not a limitation |
| Where they live | On the existing `ChoreId` stream | Steps *describe* a chore; they are not a thing with a lifecycle |
| One command or three | **One, replacing all three at once** | Same reasoning as `Kitchen/Tag` and `Household/Members/Preferences/Set`: a form is submitted as a set, and a delta event makes the current value a fold rather than a read |

**The anti-recommendation, and it is the opposite of ordinary productivity advice.** Do not split a
chore into sub-chores to make it easier. Five 4-xp cards where there was one 20-xp card is five
decisions, five demands and five opportunities to stop; the expensive part was never the size of the
job, it was entering it. Bigger, fewer, coherent cards are better here.

## What it touches

- **[`domain.md`](../../.ai/rules/domain.md) — no quality scoring.** This is what makes
  `DoneLooksLike` safe, and any check against it breaks the invariant the model protects hardest.
- **D1 (the unlock ladder).** Describing a chore changes no price and no availability.
- **D11.** `StepVisibility` and `TickSteps` acquire the thing they govern.
- Nothing decreases; nothing here can subtract.

Consistent throughout. No ruling needed.

## Where it lands

`Chores/Describe/` — new state-change slice on the `ChoreId` stream.

- Concepts: `StepText` (~80 characters, one line on a kiosk card), `ChoreSteps` with
  `Most = 5` and the reason in its doc comment, `DoneLooksLike`, `FirstMove` — each with its
  `NotSet` / `None` sentinel, because no event property is ever nullable.
- Event: `ChoreStepsDescribed(Steps, DoneLooksLike, FirstMove)`.
- `Chores/Catalog.ChoreDefinition` gains the three; `Chores/Board.BoardEntry` carries them through.
- `Routines/AddStep` should read the chore's `FirstMove` rather than a parent typing a second one —
  a wired step's «først» is the chore's.

⚠️ **Check this before writing it:** an *ordered collection of concepts on an event* is a shape this
tree has not used on an event yet. `Planning/Lists/Clear` fans out to one event per line instead, and
it does so because a projection can only be told about a child by an event naming that child. Steps
are description rather than identified children, so whole-record replacement should be right — but
verify it round-trips through a real projection before building the form on top of it. Getting this
wrong is silent, and this repository has the scars: see
[`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md).

**Done when:** a parent can give a chore a first move, up to five steps and a description of the
finished state on one screen with one save; a sixth step is refused; the child's card shows the first
move without being opened; the steps open on a tap; no step tick reaches the server; and
`MemberPreferences.Steps = Never` hides them.

**Verify by:** `Source/Varde/Chores/Describe/when_describing_a_chore/and_it_is_given_six_steps.cs`
(refused, citing `ChoreSteps.Most`); `.../and_the_description_is_replaced.cs` asserting one event
carrying all three fields and no delta;
`Source/Varde/Chores/Catalog/for_ChoreDefinition/when_a_chore_is_described/`.

⚠️ **One of these is not provable by mutation, and saying so is part of the record.** "Steps never
gate completion" cannot be settled by planting a defect, because the ticks never reach the backend —
there is nothing to gate on. The guard is structural rather than tested. The nearest real signal is
`Source/Varde/Chores/Complete/when_completing_a_chore/and_the_chore_has_steps.cs`, which asserts the
completion is accepted unchanged, and *that* one does go red if someone adds a rule to
`CompleteValidator`. Call it **not verified** for the client half.

**Size by:** one new state-change slice, one changed state view (`Chores/Catalog`), one changed
composed view (`Chores/Board`), four new concepts, plus the chore form field group and the card in
the frontend.

## What would make this a bad idea

- **If steps arrive without the cap.** A twelve-step chore card is the wall
  [`ROUTINES.md`](../design/ROUTINES.md) §5 exists to prevent, rebuilt in the other module.
- **If anything is ever allowed to say no against `DoneLooksLike`.** One approval checkbox beside it
  and the app has acquired quality scoring — a parent grading a seven-year-old's bed-making through
  software, which is worse than an unmade bed.
- **If `FirstMove` is generated from the title.** A generated first move is
  [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §6.11's plausible-sounding artefact: it will
  be subtly wrong, and a subtly wrong first move a child has been told to follow is worse than none.
- **If ticks become durable "so we can show progress".** §5.2 gives three reasons and the first is
  sufficient: it is the seam a "you only got 3 of 5 done" reading grows out of.
