---
name: write-specs
description: Writing BDD specifications for a Varde slice — picking the scenario tool, seeding correctly, asserting exhaustively, and avoiding the false greens. Use when adding or fixing anything under when_*/, for_*/ or given/.
---

# Write specs

The conventions are owned by `.ai/rules/specs.md`; this is the order of work and the checklist.

## Step 1 — Pick the tool

| The spec is about | Tool | Shape |
|---|---|---|
| a command being accepted or rejected | `CommandScenario<TCommand>` | `.Execute()` / `.Validate()` |
| what a projection produces | `ReadModelScenario<TReadModel>` | events in `Because()`, assert `Instance` |
| a constraint firing | `EventScenario` | `.Given…Events(…)` then `.EventSequence.Append(…)` |
| arithmetic with no store | `Specification` | call the static method |

## Step 2 — Name it so it reads

`<Slice>/when_<behaviour>/and_<the case>.cs`, or `for_<Subject>/when_<behaviour>/and_<the case>.cs`.
Class name equals file name, `snake_case`, one class per file.

Read the whole path aloud. `for_MemberCompletionLog / when_a_chore_is_completed / and_it_lands_in_the_members_history`
is one English sentence about a household. `and_the_readmodel_is_mapped_correctly` is not — it names
the mechanism, which is the thing you are trying to test, not describe.

## Step 3 — Write the shell

```csharp
#if DEBUG
using CompleteChore = Varde.Chores.Complete.Complete;

namespace Varde.Chores.Complete.when_completing_a_chore;

public class and_it_is_an_oppdrag_the_member_has_not_done_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<CompleteChore> _scenario = new();
    CommandResult _result;

    void Establish() { … }

    async Task Because() => _result = await _scenario.Execute(new CompleteChore(_emily, _choreId));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();
}
#endif
```

- `#if DEBUG` around the whole file — without it the Release compile fails before the strip applies.
- Alias the command type; the bare name resolves to the namespace segment.
- Three or more specs sharing a setup → lift it to `when_<behaviour>/given/<a_readable_phrase>.cs`.
  **Never a `[Fact]` on the base** — it will never run and will never be missed.

## Step 4 — Set the caller and the clock

```csharp
_scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);
// or, when the actor's identity does not matter:
_scenario.AsRole(MemberRole.Parent);
```

**Required on every command spec, rejections included.** Omitting it denies the call before the rule
under test runs, and the resulting half-pass looks exactly like a working spec — `.ai/rules/specs.md`
has the full mechanics.

## Step 5 — Seed honestly

| Path | Use for |
|---|---|
| `Given.ForEventSource(id).ReadModel(instance)` | backdrop the spec is *not* about |
| `Given.ForEventSource(id).Events(…)` | anything the spec *is* about |

⚠️ Hand-seeding a read model asserts the rule against a world you built by hand. It cannot tell you
the projection builds that world in production — and that gap already let a money-affecting defect
survive here. **Any rule that touches money or double-payment gets the `Events(…)` form.** Keep the
hand-seeded sibling too; they test different things.

## Step 6 — Assert exhaustively

Happy path:

```csharp
[Fact] async Task should_credit_the_member_with_what_the_chore_was_worth_that_day() =>
    await _scenario.EventSequence.ShouldHaveAppendedEvent<ChoreCompleted>(
        _emily,
        @event => @event.ChoreId == _washTheCar && @event.Kind == ChoreKind.Oppdrag && …);

[Fact] async Task should_append_nothing_besides_the_completion() =>
    await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
```

- `async Task`, and `await` it. An un-awaited event assertion is discarded silently and the compiler
  cannot see it.
- Every meaningful property AND-ed into the predicate. A predicate that returns `true` asserts
  nothing.
- Pin the tail. Zero-based: one event is `0`.

Rejection: `ShouldNotBeSuccessful()` **and the rule you meant, by name** —
`ShouldHaveValidationErrorFor(<Module>Messages.<Key>)` or `ShouldHaveValidationErrorBecauseOf(…)`.
Both assertions — the first alone passes for authorization failures too. ⚠️ **Never the blanket
`ShouldHaveValidationErrors()`**: it also passes when a different rule fires and when the validator
throws, which has already produced a green spec against a rule that never ran. See
[`.ai/rules/specs.md`](../../rules/specs.md) for the account and the census.

Projection: assert every property including `Id`, plus a spec that projects the **creating event
alone**, because that is the state a brand-new member hits on first load.

Constraint: assert `ShouldHaveConstraintViolationFor(TheConstraint.Name)`, never the message.

## Step 7 — Run and prove

```bash
dotnet test
```

Zero failures. Then, for any spec that guards something expensive: **plant the regression, watch it
go red, check it was the right one, and edit the code back by hand.** A spec that has never been
observed failing is a claim, not a gate — and the ones that cannot fail are exactly the ones that
look fine.

## Checklist

- [ ] `#if DEBUG` wrapper
- [ ] one class per file, class name == file name, path reads as English
- [ ] `.AsRole` / `.AsMember` on every command spec
- [ ] `.WithToday` wherever the date matters
- [ ] event assertions `async Task` and awaited
- [ ] every rejection names its rule — no bare `ShouldHaveValidationErrors()`
- [ ] tail sequence pinned
- [ ] rules about money or repetition driven from `Events(…)`, not `ReadModel(…)`
- [ ] no `[Fact]` on a `given/` base
