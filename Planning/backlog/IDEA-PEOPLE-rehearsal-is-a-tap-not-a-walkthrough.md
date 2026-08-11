# Rehearsal is one tap, and the evidence is about saying the plan out loud

🟡 **The slice carrying most of the Routines module's effect size can be satisfied by a parent
tapping a button with the child upstairs.**

## What it is

A rehearsal *flow*: the app walks the plan one if-then sentence at a time, in the plan's own order,
and `Rehearse` is what happens at the end of the walk rather than a button sitting beside it.

## Why it earns its place

Sunday evening. A parent writes «Morgenrutine» — six steps, each a *når* and a *så*. The setup screen
offers "Rehearse". They tap it. `RoutineRehearsed(BelongsTo, RehearsedOn)` is appended,
`Routine.HasBeenRehearsed` goes true, and the screen stops offering it. Emily was upstairs.

From Monday the app believes the plan has been rehearsed. The flag is at-least-once and stays true
forever ([`ROUTINES.md`](../design/ROUTINES.md) §6.3), so nothing will ever ask again.

[`ROUTINES.md`](../design/ROUTINES.md) §2 states the reasoning better than this record can:

> The literature does not say that *writing* an if-then plan works. It says *forming* one does, and
> forming it means the child has said it.

The module is arranged around three conditions — a contingent if-then phrasing, a child who wants
the goal, and a plan rehearsed at least once. The first is enforced (`AddStep` refuses a step with no
*når*). The second the app cannot enforce and correctly does not try. The third has a command and no
flow, which means the one condition software *could* have scaffolded is the one currently satisfied
by a tap that proves nothing.

⚠️ **And the source under all of it is unresolved in this repository.**
[`ROUTINES.md`](../design/ROUTINES.md) cites the implementation-intention meta-analysis as
"42 studies and roughly 13 000 children (Breitwieser et al., *British Journal of Psychology*) at
Hedges' *g* = 0.31, larger in younger children and in children with ADHD" — with **no year, no DOI
and no URL**. Every empirical claim in [`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) carries a
resolvable identifier and an evidence tag; this one does not, and it is the single claim the whole
module was built on. This project has already deleted two load-bearing claims after tracing them to
nothing. **Resolve the citation or downgrade the claim** — that is part of this item, not a separate
one. The same applies to §2's unsourced "research on children's time cognition puts a reliable sense
of a day in place around this age".

## What it touches

Nothing settled. It is consistent with [`domain.md`](../../.ai/rules/domain.md)'s deliberate absences
and with [`ROUTINES.md`](../design/ROUTINES.md) §5's structural tone rule: a walkthrough counts
nothing, records the same single fact, and an unrehearsed routine is still not flagged as broken —
it is a plan that has not yet had the one thing done to it that makes plans work. `HasBeenRehearsed`
must stay a **threshold, not a counter**, which it already is; a count invites a screen that asks for
more, and that screen is a nag.

D3 (no punishments, scores or leaderboards) is the one to watch, and only if somebody later adds
"rehearsed 3 times".

## Where it lands

`Routines/Rehearsal/` — **no backend change for the walkthrough itself.** The command, the validator
(empty and retired routines already refused, and someone else's child already refused) and
`RoutineRehearsed` all stay exactly as they are. The work is the React surface and its state module.

⚠️ This paragraph said the work also included `Locales/{en,no}/routines.ts`, *"which does not exist
yet"*. **Both files exist** and are among the larger locale modules in either tree — the Routines
surface was built out around them. The walkthrough is still unbuilt: `Routines/Rehearsal/` holds
`Rehearsal.cs`, its proxy, `index.ts` and `when_rehearsing_a_routine/`, and **no `.tsx` and no state
module**. The item stands; only its shopping list shrank. ⚠️ There *is* now a control — the
reachability audit records *"Walk through it out loud"* inside *"The whole plan"* on `/house/routines`
— which is this record's whole complaint made reachable: the one-tap button now exists on the child's
own screen rather than only the parent's, which makes the walkthrough more worth building, not less.

**The open question this record does not answer, and should not:**
[`ROUTINES.md`](../design/ROUTINES.md) §6.3 asks whether a plan that has changed substantially since
it was rehearsed should quietly go back to unrehearsed, and is blocked on what "substantially" means
— *"the wrong rule turns a helpful prompt into nagging"*. The recommendation here is the narrower
fact rather than the broad one: **a step added since the last rehearsal is a step nobody has said out
loud**, shown only on the parent's setup screen and phrased about the step. That is not computable
today — `RoutineRehearsed` carries a member and a date, and nothing records which steps it covered —
so it needs the event to carry the step ids it walked. That is an event shape change; see
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md) for what
it costs and why it is cheap today and not later. **Blocked on the owner**, because the wrong answer
here is a prompt that reappears every time a parent edits a plan.

**Done when:** a rehearsal can be started from the routine's own surface; the flow shows one full
`RoutineToday.NextPlan` sentence at a time in the plan's order; the `Rehearse` command is dispatched
only after the last sentence has been shown; and no other control anywhere can set
`HasBeenRehearsed`.

**Verify by:** `Source/Varde/Routines/Rehearsal/for_rehearsalState/when_walking_a_six_step_plan/and_the_walk_is_abandoned_at_step_four.ts`
asserting no command was dispatched, and `.../and_the_last_sentence_has_been_shown.ts` asserting one
was. Mutation: remove the last-step guard and the first spec goes red. The backend specs that exist
(`Routines/Rehearsal/when_rehearsing_a_routine/`) already cover the refusals and need no change.

**Size by:** no new slice. One React surface and one state module in `Routines/Rehearsal/`, and keys
added to the `routines` locale module that now exists in both trees. Plus, *if* the owner rules on
staleness, one changed event and one changed read model in `Routines/Catalog`.

## What would make this a bad idea

- **If the walkthrough becomes a gate.** A routine you cannot use until you have rehearsed it is a
  demand attached to the thing that exists to remove demands. The plan is a guide, not a gate — the
  same sentence [`ROUTINES.md`](../design/ROUTINES.md) §5 already applies to step order.
- **If it asks the child to confirm each sentence.** «Klar?» / «Skal vi begynne?» are imperatives
  wearing a question mark, and under a demand-avoidant profile the question mark makes it worse
  because refusing is now also rude ([`NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.1,
  rule 4). The walk shows a sentence and advances; it does not interrogate.
- **If the household finds it tedious.** Then they will tap through it, and the flag will mean less
  than it does today — because the app will believe it harder. A six-sentence walk is roughly
  fifteen seconds; anything longer than that and this is worse than the button.
